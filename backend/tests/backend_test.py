"""Iteration 2 backend API tests for email alerts, guest WhatsApp orders, CMS, and auth safeguards."""
import os
import re
import time
import uuid
from pathlib import Path
from urllib.parse import quote, unquote, urlparse, parse_qs

import pytest
import requests
from dotenv import dotenv_values
from pymongo import MongoClient

FRONTEND_ENV = dotenv_values("/app/frontend/.env")
BACKEND_ENV = dotenv_values("/app/backend/.env")
BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL") or FRONTEND_ENV.get("REACT_APP_BACKEND_URL", "")).rstrip("/")
if not BASE_URL:
    raise RuntimeError("REACT_APP_BACKEND_URL is missing")

RUN_ID = f"TEST_I2_{int(time.time())}_{uuid.uuid4().hex[:6]}"
CREATED = {"contacts": [], "orders": [], "appointments": [], "users": []}
CMS_NAMES = ("hero", "homepage-products", "team-tree", "journey")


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
    response = api_client.post(f"{BASE_URL}/api/auth/login", json=admin_credentials, timeout=30)
    if response.status_code != 200:
        pytest.fail(f"Admin authentication failed: {response.status_code} {response.text[:300]}")
    payload = response.json()
    assert payload["success"] is True
    assert payload["data"]["user"]["role"] == "ADMIN"
    token = payload["data"].get("token")
    if not token:
        pytest.fail("Admin login response did not include a Bearer token")
    return {"token": token, "response": response}


@pytest.fixture(scope="session")
def admin_headers(admin_login):
    return {"Authorization": f"Bearer {admin_login['token']}", "Content-Type": "application/json"}


@pytest.fixture(scope="session")
def customer(api_client):
    email = f"pbenterprise.qa+{RUN_ID.lower()}@gmail.com"
    password = "TestCustomer@2026"
    response = api_client.post(
        f"{BASE_URL}/api/auth/register",
        json={"email": email, "password": password, "fullName": RUN_ID, "phone": "9000000000"},
        timeout=30,
    )
    if response.status_code != 200:
        pytest.fail(f"Could not create customer prerequisite: {response.status_code} {response.text[:300]}")
    user = response.json()["data"]["user"]
    CREATED["users"].append(user["id"])
    return {
        "id": user["id"],
        "email": email,
        "password": password,
        "token": response.json()["data"]["token"],
    }


@pytest.fixture(scope="session", autouse=True)
def cleanup_test_data():
    yield
    mongo_url = BACKEND_ENV.get("MONGO_URL")
    db_name = BACKEND_ENV.get("DB_NAME")
    if not mongo_url or not db_name:
        return
    client = MongoClient(mongo_url, serverSelectionTimeoutMS=3000)
    db = client[db_name]
    if CREATED["contacts"]:
        db.contact_submissions.delete_many({"id": {"$in": CREATED["contacts"]}})
    if CREATED["orders"]:
        db.orders.delete_many({"id": {"$in": CREATED["orders"]}})
    if CREATED["appointments"]:
        db.appointments.delete_many({"id": {"$in": CREATED["appointments"]}})
    if CREATED["users"]:
        db.users.delete_many({"id": {"$in": CREATED["users"]}})
    client.close()


@pytest.fixture(scope="class")
def preserve_cms(api_client, admin_headers):
    """Restore pre-test CMS documents after the feature class completes."""
    client = MongoClient(BACKEND_ENV["MONGO_URL"], serverSelectionTimeoutMS=3000)
    db = client[BACKEND_ENV["DB_NAME"]]
    backups = {}
    for name in CMS_NAMES:
        document = db.cms.find_one({"id": name}, {"_id": 0})
        backups[name] = document
    yield
    for name, document in backups.items():
        if document is None:
            db.cms.delete_one({"id": name})
            continue
        response = api_client.put(
            f"{BASE_URL}/api/admin/cms/{name}",
            headers=admin_headers,
            json={"data": document.get("data")},
            timeout=30,
        )
        assert response.status_code == 200
    client.close()


@pytest.mark.usefixtures("preserve_cms")
class TestIterationTwoFeatures:
    """New enquiry, WhatsApp order, CMS, and booking feature coverage."""

    def test_contact_returns_success_while_email_runs_in_background(self, api_client):
        payload = {
            "name": RUN_ID,
            "email": f"pbenterprise.qa+{RUN_ID.lower()}@gmail.com",
            "phone": "9000000001",
            "subject": "Iteration 2 email alert",
            "message": "Backend QA enquiry",
        }
        response = api_client.post(f"{BASE_URL}/api/contact", json=payload, timeout=30)
        assert response.status_code == 200, response.text
        body = response.json()
        assert body["success"] is True
        submission = body["data"]["submission"]
        CREATED["contacts"].append(submission["id"])
        assert submission["name"] == payload["name"]
        assert submission["status"] == "NEW"
        assert "get back" in body["message"].lower()

    def test_admin_cms_rejects_missing_token(self, api_client):
        response = api_client.put(
            f"{BASE_URL}/api/admin/cms/hero",
            json={"data": [{"type": "image", "url": "x"}]},
            timeout=30,
        )
        assert response.status_code in (401, 403), response.text
        assert response.json()["detail"] in ("Not authenticated", "Admin access required")

    def test_guest_order_whatsapp_admin_list_and_status_update(self, api_client, admin_headers):
        items = [
            {"name": "TEST Rose & Gold Serum", "quantity": 2, "price": 199.5, "variant": "50 ml"},
            {"name": "TEST Hair Spa", "quantity": 3, "price": 50, "variant": "Deluxe"},
        ]
        payload = {
            "items": items,
            "customerName": RUN_ID,
            "customerPhone": "9000000002",
            "shippingAddress": "TEST 10 QA Street",
        }
        response = api_client.post(f"{BASE_URL}/api/orders", json=payload, timeout=30)
        assert response.status_code == 200, response.text
        body = response.json()
        assert body["success"] is True
        order = body["data"]["order"]
        CREATED["orders"].append(order["id"])
        assert order["total"] == pytest.approx(549.0)
        assert order["status"] == "NEW"
        assert order["paymentMethod"] == "WHATSAPP"

        whatsapp_url = body["data"]["whatsappUrl"]
        assert whatsapp_url.startswith("https://wa.me/919340464981")
        for item in items:
            assert quote(item["name"], safe="") in whatsapp_url
        decoded_message = unquote(parse_qs(urlparse(whatsapp_url).query)["text"][0])
        assert items[0]["name"] in decoded_message
        assert items[1]["name"] in decoded_message

        list_response = api_client.get(f"{BASE_URL}/api/admin/orders", headers=admin_headers, timeout=30)
        assert list_response.status_code == 200, list_response.text
        listed = list_response.json()["data"]["orders"]
        persisted = next((candidate for candidate in listed if candidate["id"] == order["id"]), None)
        assert persisted is not None
        assert persisted["paymentMethod"] == "WHATSAPP"
        assert persisted["total"] == pytest.approx(549.0)

        patch_response = api_client.patch(
            f"{BASE_URL}/api/admin/orders/{order['id']}",
            headers=admin_headers,
            json={"status": "PROCESSING"},
            timeout=30,
        )
        assert patch_response.status_code == 200, patch_response.text
        assert patch_response.json()["success"] is True
        assert patch_response.json()["data"]["updated"] == order["id"]

        verify_response = api_client.get(
            f"{BASE_URL}/api/admin/orders?status=PROCESSING", headers=admin_headers, timeout=30
        )
        assert verify_response.status_code == 200
        updated = next(
            (candidate for candidate in verify_response.json()["data"]["orders"] if candidate["id"] == order["id"]),
            None,
        )
        assert updated is not None
        assert updated["status"] == "PROCESSING"

    def test_hero_cms_admin_to_public_round_trip(self, api_client, admin_headers):
        data = [{"type": "image", "url": "x"}]
        put_response = api_client.put(
            f"{BASE_URL}/api/admin/cms/hero", headers=admin_headers, json={"data": data}, timeout=30
        )
        assert put_response.status_code == 200, put_response.text
        assert put_response.json() == {"success": True, "data": {"block": "hero", "data": data}}

        get_response = api_client.get(f"{BASE_URL}/api/cms/hero", timeout=30)
        assert get_response.status_code == 200, get_response.text
        assert get_response.json()["data"] == {"block": "hero", "data": data}

    @pytest.mark.parametrize(
        ("name", "data"),
        [
            ("homepage-products", [{"id": "TEST_product", "featured": True}]),
            ("team-tree", {"root": RUN_ID, "children": [{"name": "TEST Member"}]}),
            ("journey", [{"year": "2026", "title": RUN_ID}]),
        ],
    )
    def test_named_cms_admin_to_public_round_trip(self, api_client, admin_headers, name, data):
        put_response = api_client.put(
            f"{BASE_URL}/api/admin/cms/{name}", headers=admin_headers, json={"data": data}, timeout=30
        )
        assert put_response.status_code == 200, put_response.text
        assert put_response.json()["data"] == {"block": name, "data": data}

        get_response = api_client.get(f"{BASE_URL}/api/cms/{name}", timeout=30)
        assert get_response.status_code == 200, get_response.text
        assert get_response.json()["data"] == {"block": name, "data": data}

    def test_customer_appointment_returns_success_while_email_runs_in_background(self, api_client, customer):
        services_response = api_client.get(f"{BASE_URL}/api/services?limit=1", timeout=30)
        service = services_response.json()["data"]["services"][0]
        payload = {
            "branchId": "main",
            "serviceId": service["id"],
            "bookingDate": "2099-12-31",
            "timeSlot": "10:00 AM",
            "customerNotes": RUN_ID,
        }
        response = api_client.post(
            f"{BASE_URL}/api/appointments",
            headers={"Authorization": f"Bearer {customer['token']}", "Content-Type": "application/json"},
            json=payload,
            timeout=30,
        )
        assert response.status_code == 200, response.text
        body = response.json()
        assert body["success"] is True
        appointment = body["data"]["appointment"]
        CREATED["appointments"].append(appointment["id"])
        assert appointment["customerId"] == customer["id"]
        assert appointment["service"]["name"] == service["name"]
        assert appointment["status"] == "PENDING"
        assert appointment["bookingDate"] == payload["bookingDate"]


class TestAuthPlaybookSafeguards:
    """Focused verification of the requested authentication hardening controls."""

    def test_admin_password_hash_is_bcrypt_2b(self, admin_credentials):
        client = MongoClient(BACKEND_ENV["MONGO_URL"], serverSelectionTimeoutMS=3000)
        user = client[BACKEND_ENV["DB_NAME"]].users.find_one({"email": admin_credentials["email"].lower()})
        client.close()
        assert user is not None
        assert user["password_hash"].startswith("$2b$")

    def test_login_sets_httponly_cookie(self, admin_login):
        response = admin_login["response"]
        cookie_header = response.headers.get("Set-Cookie", "")
        assert cookie_header, "Login did not set any cookie"
        assert "httponly" in cookie_header.lower()

    def test_cors_does_not_allow_arbitrary_origin_with_credentials(self, api_client):
        attacker_origin = "https://untrusted-qa-origin.invalid"
        response = api_client.options(
            f"{BASE_URL}/api/auth/login",
            headers={"Origin": attacker_origin, "Access-Control-Request-Method": "POST"},
            timeout=30,
        )
        assert response.status_code in (200, 204)
        allowed_origin = response.headers.get("Access-Control-Allow-Origin")
        assert allowed_origin not in ("*", attacker_origin)

    def test_brute_force_lockout_after_five_failures(self, api_client, customer):
        statuses = []
        for _ in range(6):
            response = api_client.post(
                f"{BASE_URL}/api/auth/login",
                json={"email": customer["email"], "password": "DefinitelyWrong@2026"},
                timeout=30,
            )
            statuses.append(response.status_code)
        assert any(status == 429 for status in statuses[4:]), f"No lockout response after five failures: {statuses}"
