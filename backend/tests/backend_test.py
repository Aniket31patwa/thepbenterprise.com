"""Iteration 3 backend tests for root health probes and targeted API/auth regressions."""
import asyncio
import inspect
import os
import re
import sys
import time
import uuid
from concurrent.futures import ThreadPoolExecutor, as_completed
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
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


@pytest.fixture(scope="session")
def admin_credentials():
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
    response = api_client.post(f"{BASE_URL}/api/auth/login", json=admin_credentials, timeout=10)
    if response.status_code != 200:
        pytest.fail(f"Admin authentication failed: {response.status_code} {response.text[:300]}")
    body = response.json()
    assert body["success"] is True
    assert body["data"]["user"]["email"] == admin_credentials["email"].lower()
    assert body["data"]["user"]["role"] == "ADMIN"
    assert isinstance(body["data"]["token"], str) and body["data"]["token"]
    assert "password_hash" not in body["data"]["user"]
    return response


class TestRootHealthProbes:
    """Root-path Kubernetes probe behavior, performance, and DB independence."""

    @pytest.mark.parametrize("path", ["/health", "/healthz"])
    def test_health_endpoint_returns_exact_ok_payload_without_auth(self, api_client, path):
        response = api_client.get(f"{BASE_URL}{path}", timeout=5)
        assert response.status_code == 200, response.text
        assert response.headers.get("content-type", "").startswith("application/json")
        assert response.json() == {"status": "ok"}
        assert response.elapsed.total_seconds() < 1.0, response.elapsed.total_seconds()

    def test_health_is_root_path_not_api_prefixed(self, api_client):
        root_health = api_client.get(f"{BASE_URL}/health", timeout=5)
        api_health = api_client.get(f"{BASE_URL}/api/health", timeout=5)
        assert root_health.status_code == 200
        assert root_health.headers.get("content-type", "").startswith("application/json")
        assert root_health.json() == {"status": "ok"}
        assert api_health.status_code == 404
        assert api_health.json()["detail"] == "Not Found"

    def test_root_service_info_regression(self, api_client):
        response = api_client.get(f"{BASE_URL}/", timeout=5)
        assert response.status_code == 200, response.text
        assert response.headers.get("content-type", "").startswith("application/json")
        body = response.json()
        assert body["service"] == "pb-enterprise-api"
        assert body["status"] == "ok"
        assert isinstance(body["domain"], str) and body["domain"]

    def test_health_sustains_multiple_concurrent_probes_under_one_second(self):
        def probe(_):
            started = time.perf_counter()
            response = requests.get(f"{BASE_URL}/health", timeout=5)
            elapsed = time.perf_counter() - started
            try:
                body = response.json()
            except requests.exceptions.JSONDecodeError:
                body = response.text[:200]
            return response.status_code, response.headers.get("content-type", ""), body, elapsed

        with ThreadPoolExecutor(max_workers=5) as pool:
            futures = [pool.submit(probe, index) for index in range(20)]
            results = [future.result() for future in as_completed(futures)]

        elapsed_values = [elapsed for _, _, _, elapsed in results]
        assert all(status == 200 for status, _, _, _ in results), results
        assert all(content_type.startswith("application/json") for _, content_type, _, _ in results), results
        assert all(body == {"status": "ok"} for _, _, body, _ in results), results
        assert max(elapsed_values) < 1.0, (
            f"Probe latency exceeded 1s: min={min(elapsed_values):.3f}s, "
            f"avg={sum(elapsed_values) / len(elapsed_values):.3f}s, max={max(elapsed_values):.3f}s"
        )

    def test_health_handlers_do_not_access_database(self, monkeypatch):
        sys.path.insert(0, "/app/backend")
        import server

        class FailOnDatabaseAccess:
            def __getattribute__(self, name):
                raise AssertionError(f"Health handler attempted DB access: {name}")

        monkeypatch.setattr(server, "db", FailOnDatabaseAccess())
        route_paths = {route.path for route in server.app.routes}
        assert "/health" in route_paths
        assert "/healthz" in route_paths
        assert asyncio.run(server.health()) == {"status": "ok"}
        assert asyncio.run(server.healthz()) == {"status": "ok"}
        root_body = asyncio.run(server.root())
        assert root_body["service"] == "pb-enterprise-api"
        assert root_body["status"] == "ok"


class TestApiRegression:
    """Existing public and authentication API regression checks."""

    def test_settings_contract(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/settings", timeout=10)
        assert response.status_code == 200, response.text
        body = response.json()
        assert body["success"] is True
        assert isinstance(body["data"]["settings"], dict)
        assert body["data"]["settings"]["id"] == "site"

    def test_services_contract(self, api_client):
        response = api_client.get(f"{BASE_URL}/api/services", timeout=10)
        assert response.status_code == 200, response.text
        body = response.json()
        assert body["success"] is True
        assert isinstance(body["data"]["services"], list)
        assert isinstance(body["data"]["total"], int)
        assert body["data"]["total"] >= len(body["data"]["services"])

    def test_admin_login_contract(self, admin_login):
        assert admin_login.status_code == 200


class TestAuthPlaybookSafeguards:
    """Optional authentication deployment safeguards requested by the playbook note."""

    def test_admin_password_hash_is_bcrypt_2b(self, admin_credentials):
        client = MongoClient(BACKEND_ENV["MONGO_URL"], serverSelectionTimeoutMS=3000)
        try:
            user = client[BACKEND_ENV["DB_NAME"]].users.find_one({"email": admin_credentials["email"].lower()})
        finally:
            client.close()
        assert user is not None
        assert user["password_hash"].startswith("$2b$")

    def test_login_sets_httponly_cookie(self, admin_login):
        app_cookies = [cookie for cookie in admin_login.cookies if not cookie.name.lower().startswith("__cf")]
        assert app_cookies, "Login did not set an application authentication cookie"
        assert any("HttpOnly" in cookie._rest for cookie in app_cookies)

    def test_cors_rejects_arbitrary_credentialed_origin(self, api_client):
        attacker_origin = "https://untrusted-qa-origin.invalid"
        response = api_client.options(
            f"{BASE_URL}/api/auth/login",
            headers={"Origin": attacker_origin, "Access-Control-Request-Method": "POST"},
            timeout=10,
        )
        assert response.status_code in (200, 204, 400)
        allowed_origin = response.headers.get("Access-Control-Allow-Origin")
        assert allowed_origin not in ("*", attacker_origin)

    def test_brute_force_lockout_after_five_failures(self, api_client):
        test_email = f"test-lockout-{uuid.uuid4().hex}@gmail.com"
        statuses = []
        for _ in range(6):
            response = api_client.post(
                f"{BASE_URL}/api/auth/login",
                json={"email": test_email, "password": "DefinitelyWrong@2026"},
                timeout=10,
            )
            statuses.append(response.status_code)
        assert statuses[:5] == [401, 401, 401, 401, 401]
        assert statuses[5] == 429, statuses

    def test_seed_admin_updates_changed_password_and_role_in_source(self):
        sys.path.insert(0, "/app/backend")
        import server

        startup_source = inspect.getsource(server.startup)
        assert "if not verify_pw(ADMIN_PASSWORD, existing[\"password_hash\"])" in startup_source
        assert '"password_hash": hash_pw(ADMIN_PASSWORD)' in startup_source
        assert '"role": "ADMIN"' in startup_source
