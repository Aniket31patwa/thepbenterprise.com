"""Iteration 5 authentication regression tests for login, profile, lockout, bypass prevention, and playbook safeguards."""
import inspect
import os
import re
import sys
import uuid
from pathlib import Path

import pytest
import requests
from dotenv import dotenv_values
from pymongo import MongoClient

FRONTEND_ENV = dotenv_values("/app/frontend/.env")
BACKEND_ENV = dotenv_values("/app/backend/.env")
BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL") or FRONTEND_ENV.get("REACT_APP_BACKEND_URL", "")).rstrip("/")
if not BASE_URL:
    raise RuntimeError("REACT_APP_BACKEND_URL is missing")


@pytest.fixture(scope="session")
def api_client():
    """Shared client for public preview API requests."""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


@pytest.fixture(scope="session")
def admin_credentials():
    """Read, rather than hardcode, the supplied admin credentials."""
    credentials_path = Path("/app/memory/test_credentials.md")
    if not credentials_path.exists():
        pytest.skip("Missing /app/memory/test_credentials.md")
    content = credentials_path.read_text(encoding="utf-8")
    email_match = re.search(r"(?im)^\s*[-*]\s*\*\*Email\*\*\s*:\s*([^\s]+)", content)
    password_match = re.search(r"(?im)^\s*[-*]\s*\*\*Password\*\*\s*:\s*([^\s]+)", content)
    if not email_match or not password_match:
        pytest.skip("Admin email/password missing from test_credentials.md")
    return {"email": email_match.group(1), "password": password_match.group(1)}


@pytest.fixture(scope="session")
def admin_login(api_client, admin_credentials):
    """Authenticate the supplied admin and validate the complete login contract."""
    response = api_client.post(f"{BASE_URL}/api/auth/login", json=admin_credentials, timeout=15)
    if response.status_code != 200:
        pytest.fail(f"Admin authentication failed: {response.status_code} {response.text[:300]}")
    body = response.json()
    assert body["success"] is True
    assert body["data"]["user"]["email"] == admin_credentials["email"].lower()
    assert body["data"]["user"]["role"] == "ADMIN"
    assert isinstance(body["data"]["token"], str)
    assert len(body["data"]["token"].split(".")) == 3
    assert "password_hash" not in body["data"]["user"]
    return response


class TestLoginAndProfile:
    """Core admin login, invalid-password response, and Bearer profile checks."""

    def test_valid_admin_login_returns_jwt_and_admin_user(self, admin_login):
        assert admin_login.status_code == 200

    def test_auth_me_returns_same_profile(self, api_client, admin_login):
        login_data = admin_login.json()["data"]
        response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {login_data['token']}"},
            timeout=15,
        )
        assert response.status_code == 200, response.text
        body = response.json()
        assert body["success"] is True
        assert body["data"]["user"] == login_data["user"]

    def test_wrong_password_returns_clear_401_detail(self, api_client, admin_credentials):
        response = api_client.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": admin_credentials["email"], "password": "TEST_WrongPassword@2026"},
            timeout=15,
        )
        assert response.status_code == 401, response.text
        body = response.json()
        assert body["detail"] == "Invalid email or password"

        # A correct login clears this single failed attempt and protects later UI testing.
        recovery = api_client.post(f"{BASE_URL}/api/auth/login", json=admin_credentials, timeout=15)
        assert recovery.status_code == 200, recovery.text
        assert recovery.json()["data"]["user"]["role"] == "ADMIN"

    def test_old_demo_admin_credentials_are_rejected(self, api_client):
        """Former client-side demo credentials must never authenticate against the real API."""
        response = api_client.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": "admin@pbenterprises.com", "password": "admin123"},
            timeout=15,
        )
        assert response.status_code == 401, response.text
        assert response.json()["detail"] == "Invalid email or password"

    def test_invalid_bearer_token_returns_real_401(self, api_client):
        """An invalid token must produce the backend's real 401 contract, never demo profile data."""
        response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": "Bearer TEST_INVALID_TOKEN"},
            timeout=15,
        )
        assert response.status_code == 401, response.text
        body = response.json()
        assert body["detail"] == "Invalid token"
        assert "data" not in body

    def test_sixth_consecutive_failure_is_rate_limited(self, api_client):
        email = f"test-lockout-{uuid.uuid4().hex}@example.com"
        responses = [
            api_client.post(
                f"{BASE_URL}/api/auth/login",
                json={"email": email, "password": "TEST_WrongPassword@2026"},
                timeout=15,
            )
            for _ in range(6)
        ]
        assert [response.status_code for response in responses[:5]] == [401] * 5
        for response in responses[:5]:
            assert response.json()["detail"] == "Invalid email or password"
        assert responses[5].status_code == 429, responses[5].text
        assert responses[5].json()["detail"] == "Too many failed attempts. Try again in a few minutes."


class TestAuthPlaybookSafeguards:
    """Explicit bcrypt, cookie, CORS, and seed-update checks from the review playbook note."""

    def test_admin_password_hash_is_bcrypt_2b(self, admin_credentials):
        client = MongoClient(BACKEND_ENV["MONGO_URL"], serverSelectionTimeoutMS=3000)
        try:
            user = client[BACKEND_ENV["DB_NAME"]].users.find_one({"email": admin_credentials["email"].lower()})
        finally:
            client.close()
        assert user is not None
        assert user["password_hash"].startswith("$2b$")

    def test_login_sets_httponly_application_cookie(self, admin_login):
        app_cookies = [cookie for cookie in admin_login.cookies if not cookie.name.lower().startswith("__cf")]
        assert app_cookies, "Login did not set an application authentication cookie"
        assert any(cookie.has_nonstandard_attr("HttpOnly") for cookie in app_cookies)

    @pytest.mark.parametrize(
        ("origin", "should_be_allowed"),
        [
            ("https://thepb-professional.preview.emergentagent.com", True),
            ("https://untrusted-qa-origin.invalid", False),
        ],
    )
    def test_cors_uses_explicit_trusted_origins(self, api_client, origin, should_be_allowed):
        response = api_client.options(
            f"{BASE_URL}/api/auth/login",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type,authorization",
            },
            timeout=15,
        )
        assert response.status_code in (200, 204, 400)
        allowed_origin = response.headers.get("Access-Control-Allow-Origin")
        if should_be_allowed:
            assert allowed_origin == origin
            assert response.headers.get("Access-Control-Allow-Credentials") == "true"
        else:
            assert allowed_origin not in ("*", origin)

    def test_seed_admin_updates_changed_password_and_role_in_source(self):
        sys.path.insert(0, "/app/backend")
        import server

        startup_source = inspect.getsource(server.startup)
        assert "if not verify_pw(ADMIN_PASSWORD, existing[\"password_hash\"])" in startup_source
        assert '"password_hash": hash_pw(ADMIN_PASSWORD)' in startup_source
        assert '"role": "ADMIN"' in startup_source
