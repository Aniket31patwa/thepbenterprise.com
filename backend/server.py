"""PB Enterprise – FastAPI backend
- JWT auth (bcrypt) with Bearer tokens
- Public endpoints: services, products, employees, testimonials, contact, reviews
- Admin CRUD: /api/admin/*
- Booking / appointment endpoints
- Media library (server-disk uploads under /uploads)
Endpoint responses wrap in {success, data, message, error} to match frontend contract.
"""
from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import re
import html as _html
import uuid
import shutil
import logging
import bcrypt
import jwt as pyjwt
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Any, Dict

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, UploadFile, File, Form, Query, BackgroundTasks
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field

from emails import send_email, contact_email_html, booking_email_html, order_email_html

# ---------- config ----------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ.get("JWT_SECRET", "change-me")
JWT_ALG = "HS256"
ACCESS_TOKEN_TTL = timedelta(days=7)
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@thepbenterprise.com").lower()
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "Admin@123")
ADMIN_NAME = os.environ.get("ADMIN_NAME", "PB Admin")
SITE_DOMAIN = os.environ.get("SITE_DOMAIN", "thepbenterprise.com")
OWNER_EMAIL = os.environ.get("OWNER_EMAIL", "thepbenterprise.official@gmail.com")
WHATSAPP_NUMBER = os.environ.get("WHATSAPP_NUMBER", "919340464981")

UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("pb")

app = FastAPI(title="PB Enterprise API")
api = APIRouter(prefix="/api")

# ---------- helpers ----------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

# In-process brute-force tracker (per-email). 5 wrong attempts → 15-min lock.
_LOGIN_FAILS: Dict[str, Dict[str, Any]] = {}
_LOCK_WINDOW = timedelta(minutes=15)
_MAX_FAILS = 5

def _check_lock(email: str):
    rec = _LOGIN_FAILS.get(email)
    if rec and rec["count"] >= _MAX_FAILS and datetime.now(timezone.utc) < rec["until"]:
        err("Too many failed attempts. Try again in a few minutes.", 429)

def _record_fail(email: str):
    now = datetime.now(timezone.utc)
    rec = _LOGIN_FAILS.get(email) or {"count": 0, "until": now}
    if now >= rec.get("until", now) and rec.get("count", 0) >= _MAX_FAILS:
        rec = {"count": 0, "until": now}
    rec["count"] += 1
    if rec["count"] >= _MAX_FAILS:
        rec["until"] = now + _LOCK_WINDOW
    _LOGIN_FAILS[email] = rec

def _clear_fails(email: str):
    _LOGIN_FAILS.pop(email, None)

def new_id() -> str:
    return str(uuid.uuid4())

def hash_pw(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_pw(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + ACCESS_TOKEN_TTL,
        "iat": datetime.now(timezone.utc),
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)

def ok(data: Any = None, message: Optional[str] = None):
    return {"success": True, "data": data, **({"message": message} if message else {})}

def err(msg: str, status: int = 400):
    raise HTTPException(status_code=status, detail=msg)

def slugify(s: str) -> str:
    s = s.lower().strip()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or new_id()[:8]

def clean_doc(doc: Optional[Dict]) -> Optional[Dict]:
    if not doc:
        return doc
    doc.pop("_id", None)
    doc.pop("password_hash", None)
    return doc

# ---------- auth dependency ----------
async def get_current_user(request: Request) -> Dict:
    auth = request.headers.get("Authorization", "")
    token = auth[7:] if auth.startswith("Bearer ") else None
    if not token:
        err("Not authenticated", 401)
    try:
        payload = pyjwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except pyjwt.ExpiredSignatureError:
        err("Token expired", 401)
    except pyjwt.InvalidTokenError:
        err("Invalid token", 401)
    user = await db.users.find_one({"id": payload["sub"]})
    if not user:
        err("User not found", 401)
    return clean_doc(user)

async def require_admin(user: Dict = Depends(get_current_user)) -> Dict:
    if user.get("role") not in ("ADMIN", "MANAGER"):
        err("Admin access required", 403)
    return user

# ---------- models ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str
    fullName: str
    phone: Optional[str] = None

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class ChangePwIn(BaseModel):
    currentPassword: str
    newPassword: str

class ProfileUpdate(BaseModel):
    fullName: Optional[str] = None
    phone: Optional[str] = None
    avatar: Optional[str] = None

class ContactIn(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    subject: Optional[str] = None
    message: str

class ProductIn(BaseModel):
    name: str
    category: Optional[str] = "General"
    subtitle: Optional[str] = None
    description: Optional[str] = ""
    basePrice: float = 0
    discountedPrice: Optional[float] = None
    stock: int = 0
    imageUrl: Optional[str] = None
    featured: bool = False
    inStock: bool = True

class ServiceIn(BaseModel):
    name: str
    category: Optional[str] = "General"
    description: Optional[str] = ""
    price: float = 0
    durationMinutes: int = 60
    imageUrl: Optional[str] = None
    videoUrl: Optional[str] = None
    featured: bool = False

class EmployeeIn(BaseModel):
    name: str
    designation: str
    department: str
    profileImage: Optional[str] = ""
    email: Optional[str] = ""
    phone: Optional[str] = ""
    whatsapp: Optional[str] = ""
    joinDate: Optional[str] = ""
    employeeId: Optional[str] = ""
    managerId: Optional[str] = None
    branchOrder: int = 0
    active: bool = True

class AdIn(BaseModel):
    title: str
    subtitle: Optional[str] = ""
    imageUrl: Optional[str] = ""
    videoUrl: Optional[str] = ""
    ctaLabel: Optional[str] = "Learn More"
    ctaLink: Optional[str] = "#"
    placement: str = "hero"   # hero | banner | popup
    active: bool = True
    order: int = 0

class TestimonialIn(BaseModel):
    name: str
    role: Optional[str] = ""
    avatar: Optional[str] = ""
    rating: int = 5
    comment: str
    featured: bool = True

class AppointmentIn(BaseModel):
    branchId: Optional[str] = "main"
    serviceId: str
    stylistId: Optional[str] = None
    bookingDate: str
    timeSlot: str
    notes: Optional[str] = ""
    customerNotes: Optional[str] = ""

class ReviewIn(BaseModel):
    serviceId: Optional[str] = None
    productId: Optional[str] = None
    rating: int
    title: Optional[str] = ""
    comment: str
    images: Optional[List[str]] = []
    guestName: Optional[str] = None
    guestEmail: Optional[str] = None

class OrderIn(BaseModel):
    items: List[Dict[str, Any]]           # [{name, sku, quantity, price, variant}]
    customerName: str
    customerPhone: Optional[str] = ""
    customerEmail: Optional[str] = ""
    shippingAddress: Optional[str] = ""
    city: Optional[str] = ""
    state: Optional[str] = ""
    pincode: Optional[str] = ""
    notes: Optional[str] = ""

class SettingsIn(BaseModel):
    siteName: Optional[str] = None
    domain: Optional[str] = None
    tagline: Optional[str] = None
    logoUrl: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    whatsapp: Optional[str] = None
    address: Optional[str] = None
    openingHours: Optional[str] = None
    social: Optional[Dict[str, str]] = None
    seo: Optional[Dict[str, str]] = None
    ga4Id: Optional[str] = None            # Google Analytics 4 measurement ID (G-XXXXXXX)
    ogImage: Optional[str] = None          # Social share image URL

# ============================================================
# AUTH ROUTES
# ============================================================
@api.post("/auth/register")
async def register(body: RegisterIn):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        err("Email already registered", 409)
    user_id = new_id()
    doc = {
        "id": user_id,
        "email": email,
        "password_hash": hash_pw(body.password),
        "fullName": body.fullName,
        "phone": body.phone,
        "role": "CUSTOMER",
        "avatar": None,
        "createdAt": now_iso(),
    }
    await db.users.insert_one(doc)
    token = create_token(user_id, email, "CUSTOMER")
    return ok({"user": clean_doc(doc), "token": token})

@api.post("/auth/login")
async def login(body: LoginIn):
    email = body.email.lower()
    _check_lock(email)
    user = await db.users.find_one({"email": email})
    if not user or not verify_pw(body.password, user["password_hash"]):
        _record_fail(email)
        err("Invalid email or password", 401)
    _clear_fails(email)
    token = create_token(user["id"], user["email"], user["role"])
    return ok({"user": clean_doc(user), "token": token})

@api.get("/auth/me")
async def me(user: Dict = Depends(get_current_user)):
    return ok({"user": user})

@api.put("/auth/me")
async def update_me(body: ProfileUpdate, user: Dict = Depends(get_current_user)):
    patch = {k: v for k, v in body.model_dump().items() if v is not None}
    if patch:
        await db.users.update_one({"id": user["id"]}, {"$set": patch})
    fresh = await db.users.find_one({"id": user["id"]})
    return ok({"user": clean_doc(fresh)})

@api.put("/auth/change-password")
async def change_password(body: ChangePwIn, user: Dict = Depends(get_current_user)):
    full = await db.users.find_one({"id": user["id"]})
    if not verify_pw(body.currentPassword, full["password_hash"]):
        err("Current password incorrect", 400)
    await db.users.update_one({"id": user["id"]}, {"$set": {"password_hash": hash_pw(body.newPassword)}})
    return ok({"message": "Password updated"})

# ============================================================
# PUBLIC CONTENT
# ============================================================
@api.get("/services")
async def list_services(category: Optional[str] = None, featured: Optional[bool] = None,
                        search: Optional[str] = None, page: int = 1, limit: int = 50):
    q: Dict[str, Any] = {}
    if category: q["category"] = category
    if featured is not None: q["featured"] = featured
    if search: q["name"] = {"$regex": search, "$options": "i"}
    skip = max(0, (page - 1) * limit)
    items = await db.services.find(q, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    total = await db.services.count_documents(q)
    return ok({"services": items, "total": total, "page": page, "limit": limit})

@api.get("/services/{slug}")
async def get_service(slug: str):
    item = await db.services.find_one({"$or": [{"slug": slug}, {"id": slug}]}, {"_id": 0})
    if not item: err("Service not found", 404)
    return ok({"service": item})

@api.get("/products")
async def list_products(category: Optional[str] = None, featured: Optional[bool] = None,
                        inStock: Optional[bool] = None, search: Optional[str] = None,
                        page: int = 1, limit: int = 100):
    q: Dict[str, Any] = {}
    if category and category.lower() != "all": q["category"] = category
    if featured is not None: q["featured"] = featured
    if inStock is not None: q["inStock"] = inStock
    if search: q["name"] = {"$regex": search, "$options": "i"}
    skip = max(0, (page - 1) * limit)
    items = await db.products.find(q, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    total = await db.products.count_documents(q)
    return ok({"products": items, "total": total, "page": page, "limit": limit})

@api.get("/products/{slug}")
async def get_product(slug: str):
    item = await db.products.find_one({"$or": [{"slug": slug}, {"id": slug}]}, {"_id": 0})
    if not item: err("Product not found", 404)
    return ok({"product": item})

@api.get("/employees")
async def list_employees():
    items = await db.employees.find({"active": True}, {"_id": 0}).sort("branchOrder", 1).to_list(500)
    return ok({"employees": items})

@api.get("/testimonials")
async def list_testimonials():
    items = await db.testimonials.find({}, {"_id": 0}).sort("createdAt", -1).to_list(200)
    return ok({"testimonials": items})

@api.get("/ads")
async def list_ads(placement: Optional[str] = None):
    q: Dict[str, Any] = {"active": True}
    if placement: q["placement"] = placement
    items = await db.ads.find(q, {"_id": 0}).sort("order", 1).to_list(100)
    return ok({"ads": items})

@api.get("/settings")
async def get_settings():
    s = await db.settings.find_one({"id": "site"}, {"_id": 0}) or {}
    return ok({"settings": s})

@api.post("/contact")
async def submit_contact(body: ContactIn, background: BackgroundTasks):
    doc = {"id": new_id(), **body.model_dump(), "status": "NEW", "createdAt": now_iso()}
    await db.contact_submissions.insert_one(doc)
    doc.pop("_id", None)
    # Fire email notification in background so response is instant
    background.add_task(
        send_email,
        OWNER_EMAIL,
        f"New enquiry from {body.name}",
        contact_email_html(body.name, body.email, body.phone or "", body.subject or "", body.message),
        body.email,
    )
    return ok({"submission": doc}, "Thank you! We'll get back to you shortly.")

# ============================================================
# REVIEWS
# ============================================================
@api.get("/reviews")
async def list_reviews(serviceId: Optional[str] = None, productId: Optional[str] = None,
                       rating: Optional[int] = None, page: int = 1, limit: int = 50):
    q: Dict[str, Any] = {}
    if serviceId: q["serviceId"] = serviceId
    if productId: q["productId"] = productId
    if rating: q["rating"] = rating
    skip = max(0, (page - 1) * limit)
    items = await db.reviews.find(q, {"_id": 0}).sort("createdAt", -1).skip(skip).limit(limit).to_list(limit)
    total = await db.reviews.count_documents(q)
    return ok({"reviews": items, "total": total})

@api.post("/reviews")
async def create_review(body: ReviewIn, request: Request):
    doc = {"id": new_id(), **body.model_dump(), "createdAt": now_iso()}
    try:
        user = await get_current_user(request)
        doc["userId"] = user["id"]
        doc["userName"] = user.get("fullName")
    except Exception:
        pass
    await db.reviews.insert_one(doc)
    doc.pop("_id", None)
    return ok({"review": doc})

# ============================================================
# APPOINTMENTS
# ============================================================
@api.get("/appointments")
async def list_appointments(request: Request, page: int = 1, limit: int = 50,
                            status: Optional[str] = None, branchId: Optional[str] = None):
    user = await get_current_user(request)
    q: Dict[str, Any] = {}
    if status: q["status"] = status
    if branchId: q["branchId"] = branchId
    if user["role"] == "CUSTOMER":
        q["customerId"] = user["id"]
    skip = max(0, (page - 1) * limit)
    items = await db.appointments.find(q, {"_id": 0}).sort("bookingDate", -1).skip(skip).limit(limit).to_list(limit)
    total = await db.appointments.count_documents(q)
    return ok({"appointments": items, "total": total})

@api.post("/appointments")
async def create_appointment(body: AppointmentIn, request: Request, background: BackgroundTasks):
    user = await get_current_user(request)
    service = await db.services.find_one({"id": body.serviceId}, {"_id": 0}) or {"name": "Service", "price": 0}
    doc = {
        "id": new_id(),
        **body.model_dump(),
        "status": "PENDING",
        "total": service.get("price", 0),
        "customerId": user["id"],
        "customer": {"fullName": user.get("fullName"), "email": user["email"]},
        "service": {"name": service.get("name")},
        "stylist": {"fullName": "Unassigned"},
        "createdAt": now_iso(),
    }
    await db.appointments.insert_one(doc)
    doc.pop("_id", None)
    background.add_task(
        send_email,
        OWNER_EMAIL,
        f"New booking – {service.get('name')}",
        booking_email_html(user.get("fullName") or user["email"], service.get("name", ""), body.bookingDate, body.timeSlot, body.customerNotes or ""),
        user.get("email"),
    )
    return ok({"appointment": doc})

@api.patch("/appointments/{apt_id}/status")
async def update_apt_status(apt_id: str, request: Request):
    body = await request.json()
    await get_current_user(request)
    await db.appointments.update_one({"id": apt_id}, {"$set": {"status": body.get("status")}})
    apt = await db.appointments.find_one({"id": apt_id}, {"_id": 0})
    return ok({"appointment": apt})

@api.delete("/appointments/{apt_id}")
async def cancel_apt(apt_id: str, request: Request):
    await get_current_user(request)
    await db.appointments.update_one({"id": apt_id}, {"$set": {"status": "CANCELLED"}})
    return ok({"message": "Cancelled"})

@api.get("/appointments/available-slots")
async def available_slots(branchId: str, date: str, stylistId: Optional[str] = None):
    all_slots = ["10:00 AM","11:00 AM","12:00 PM","01:00 PM","02:00 PM","03:00 PM","04:00 PM","05:00 PM","06:00 PM"]
    taken = await db.appointments.find({"branchId": branchId, "bookingDate": {"$regex": f"^{date}"}}, {"_id": 0, "timeSlot": 1}).to_list(100)
    taken_set = {t["timeSlot"] for t in taken}
    slots = [{"time": s, "available": s not in taken_set} for s in all_slots]
    return ok({"slots": slots})

# ============================================================
# ORDERS
# ============================================================
@api.get("/orders")
async def list_orders(request: Request, page: int = 1, limit: int = 50, status: Optional[str] = None):
    user = await get_current_user(request)
    q: Dict[str, Any] = {}
    if status: q["status"] = status
    if user["role"] == "CUSTOMER": q["customerId"] = user["id"]
    skip = max(0, (page - 1) * limit)
    items = await db.orders.find(q, {"_id": 0}).sort("createdAt", -1).skip(skip).limit(limit).to_list(limit)
    total = await db.orders.count_documents(q)
    return ok({"orders": items, "total": total})

@api.post("/orders")
async def create_order(body: OrderIn, background: BackgroundTasks):
    """Guest-friendly order via WhatsApp – no payment, records the order and returns a wa.me link."""
    total = 0.0
    lines = []
    rows = ""
    for it in body.items:
        qty = max(0, int(it.get("quantity", 1) or 0))
        price = max(0.0, float(it.get("price", 0) or 0))
        name = _html.escape(str(it.get("name", "Item")))
        variant = _html.escape(str(it.get("variant") or ""))
        line_total = qty * price
        total += line_total
        lines.append(f"• {name}{f' ({variant})' if variant else ''} × {qty} = ₹{line_total:.0f}")
        rows += f"<tr><td style='padding:6px;border-bottom:1px solid #E8DCCF'>{name}{f' ({variant})' if variant else ''}</td><td style='padding:6px;text-align:right;border-bottom:1px solid #E8DCCF'>{qty}</td><td style='padding:6px;text-align:right;border-bottom:1px solid #E8DCCF'>₹{line_total:.0f}</td></tr>"

    order_id = new_id()
    doc = {
        "id": order_id,
        **body.model_dump(),
        "total": total,
        "status": "NEW",
        "paymentMethod": "WHATSAPP",
        "createdAt": now_iso(),
    }
    await db.orders.insert_one(doc)
    doc.pop("_id", None)

    # Build WhatsApp message
    parts = [
        f"*New Order — PB Enterprise*",
        f"Name: {body.customerName}",
        f"Phone: {body.customerPhone or '-'}",
        f"Address: {body.shippingAddress or '-'}",
        (f"City: {body.city}, {body.state} - {body.pincode}" if body.city or body.pincode else ""),
        "",
        "*Items*",
        *lines,
        "",
        f"*Total: ₹{total:.0f}*",
        (f"Notes: {body.notes}" if body.notes else ""),
        f"Order ID: {order_id[:8]}",
    ]
    msg = "\n".join(p for p in parts if p)
    from urllib.parse import quote
    whatsapp_url = f"https://wa.me/{WHATSAPP_NUMBER}?text={quote(msg)}"

    background.add_task(
        send_email,
        OWNER_EMAIL,
        f"New order via WhatsApp – ₹{total:.0f}",
        order_email_html(
            body.customerName,
            body.customerPhone or "",
            f"{body.shippingAddress or ''} {body.city or ''} {body.state or ''} {body.pincode or ''}".strip(),
            rows,
            total,
            whatsapp_url,
        ),
        body.customerEmail or None,
    )
    return ok({"order": doc, "whatsappUrl": whatsapp_url, "message": msg})

# ============================================================
# USERS (admin)
# ============================================================
@api.get("/users")
async def list_users(request: Request, role: Optional[str] = None, page: int = 1, limit: int = 100, search: Optional[str] = None):
    await require_admin(await get_current_user(request))
    q: Dict[str, Any] = {}
    if role: q["role"] = role
    if search: q["$or"] = [{"fullName": {"$regex": search, "$options": "i"}}, {"email": {"$regex": search, "$options": "i"}}]
    skip = max(0, (page - 1) * limit)
    items = await db.users.find(q, {"_id": 0, "password_hash": 0}).skip(skip).limit(limit).to_list(limit)
    total = await db.users.count_documents(q)
    return ok({"users": items, "total": total})

@api.get("/users/notifications")
async def user_notifications(request: Request, page: int = 1, limit: int = 30, unreadOnly: bool = False):
    user = await get_current_user(request)
    q: Dict[str, Any] = {"userId": user["id"]}
    if unreadOnly: q["read"] = False
    items = await db.notifications.find(q, {"_id": 0}).sort("createdAt", -1).limit(limit).to_list(limit)
    return ok({"notifications": items})

@api.patch("/users/notifications/{nid}/read")
async def mark_notification_read(nid: str, request: Request):
    user = await get_current_user(request)
    await db.notifications.update_one({"id": nid, "userId": user["id"]}, {"$set": {"read": True}})
    return ok({"message": "Marked read"})

@api.get("/users/{uid}")
async def get_user(uid: str, request: Request):
    await require_admin(await get_current_user(request))
    u = await db.users.find_one({"id": uid}, {"_id": 0, "password_hash": 0})
    if not u: err("Not found", 404)
    return ok({"user": u})

# ============================================================
# DASHBOARD
# ============================================================
@api.get("/dashboard/stats")
async def dashboard_stats(request: Request, period: Optional[str] = "month"):
    await require_admin(await get_current_user(request))
    total_customers = await db.users.count_documents({"role": "CUSTOMER"})
    total_staff = await db.users.count_documents({"role": {"$in": ["STYLIST", "RECEPTIONIST", "MANAGER"]}})
    total_appointments = await db.appointments.count_documents({})
    pipeline = [{"$match": {"status": {"$in": ["CONFIRMED", "COMPLETED"]}}},
                {"$group": {"_id": None, "sum": {"$sum": "$total"}}}]
    agg = await db.appointments.aggregate(pipeline).to_list(1)
    revenue = (agg[0]["sum"] if agg else 0)
    return ok({"overview": {
        "totalRevenue": revenue, "totalAppointments": total_appointments,
        "totalCustomers": total_customers, "totalStaff": total_staff,
        "totalProducts": await db.products.count_documents({}),
        "totalServices": await db.services.count_documents({}),
        "pendingContacts": await db.contact_submissions.count_documents({"status": "NEW"}),
    }})

@api.get("/dashboard/staff-performance")
async def staff_performance(request: Request):
    await require_admin(await get_current_user(request))
    employees = await db.employees.find({"active": True}, {"_id": 0}).limit(20).to_list(20)
    staff = []
    for e in employees:
        staff.append({"id": e.get("id"), "fullName": e.get("name"),
                      "specialization": e.get("department"),
                      "rating": 4.7, "_count": {"assignedTasks": 0}})
    return ok({"staff": staff})

@api.get("/dashboard/revenue-trends")
async def revenue_trends(request: Request, days: int = 6):
    await require_admin(await get_current_user(request))
    return ok({"data": [12000, 18500, 16200, 19800, 24100, 22600][:days]})

# ============================================================
# ADMIN CRUD (generic factory)
# ============================================================
def crud_routes(collection: str, prefix: str, model_cls, id_field: str = "id"):
    @api.get(f"/admin/{prefix}", dependencies=[Depends(require_admin)])
    async def _list(page: int = 1, limit: int = 100):
        limit = max(1, min(limit, 200))
        skip = max(0, (page - 1) * limit)
        items = await db[collection].find({}, {"_id": 0}).sort("createdAt", -1).skip(skip).limit(limit).to_list(limit)
        total = await db[collection].count_documents({})
        return ok({prefix: items, "total": total, "page": page, "limit": limit})

    @api.post(f"/admin/{prefix}", dependencies=[Depends(require_admin)])
    async def _create(body: model_cls):
        data = body.model_dump()
        data["id"] = new_id()
        if "name" in data:
            data["slug"] = slugify(data["name"])
        data["createdAt"] = now_iso()
        data["updatedAt"] = now_iso()
        await db[collection].insert_one(data)
        data.pop("_id", None)
        return ok({prefix[:-1] if prefix.endswith("s") else prefix: data})

    @api.put(f"/admin/{prefix}/{{item_id}}", dependencies=[Depends(require_admin)])
    async def _update(item_id: str, body: model_cls):
        data = {k: v for k, v in body.model_dump().items() if v is not None}
        data["updatedAt"] = now_iso()
        if "name" in data:
            data["slug"] = slugify(data["name"])
        await db[collection].update_one({id_field: item_id}, {"$set": data})
        doc = await db[collection].find_one({id_field: item_id}, {"_id": 0})
        return ok({"item": doc})

    @api.delete(f"/admin/{prefix}/{{item_id}}", dependencies=[Depends(require_admin)])
    async def _delete(item_id: str):
        await db[collection].delete_one({id_field: item_id})
        return ok({"deleted": item_id})

    return _list

crud_routes("products", "products", ProductIn)
crud_routes("services", "services", ServiceIn)
crud_routes("employees", "employees", EmployeeIn)
crud_routes("ads", "ads", AdIn)
crud_routes("testimonials", "testimonials", TestimonialIn)

# Contact submissions (admin only – read/delete)
@api.get("/admin/contacts", dependencies=[Depends(require_admin)])
async def admin_contacts(page: int = 1, limit: int = 100):
    limit = max(1, min(limit, 200))
    skip = max(0, (page - 1) * limit)
    items = await db.contact_submissions.find({}, {"_id": 0}).sort("createdAt", -1).skip(skip).limit(limit).to_list(limit)
    total = await db.contact_submissions.count_documents({})
    return ok({"contacts": items, "total": total, "page": page, "limit": limit})

@api.patch("/admin/contacts/{cid}", dependencies=[Depends(require_admin)])
async def admin_contact_update(cid: str, request: Request):
    body = await request.json()
    await db.contact_submissions.update_one({"id": cid}, {"$set": {"status": body.get("status", "READ"), "updatedAt": now_iso()}})
    return ok({"updated": cid})

@api.delete("/admin/contacts/{cid}", dependencies=[Depends(require_admin)])
async def admin_contact_delete(cid: str):
    await db.contact_submissions.delete_one({"id": cid})
    return ok({"deleted": cid})

# Site settings
@api.put("/admin/settings", dependencies=[Depends(require_admin)])
async def update_settings(body: SettingsIn):
    patch = {k: v for k, v in body.model_dump().items() if v is not None}
    patch["updatedAt"] = now_iso()
    await db.settings.update_one({"id": "site"}, {"$set": patch}, upsert=True)
    s = await db.settings.find_one({"id": "site"}, {"_id": 0})
    return ok({"settings": s})

# Media library (server-disk uploads)
@api.get("/admin/media", dependencies=[Depends(require_admin)])
async def list_media(page: int = 1, limit: int = 100):
    limit = max(1, min(limit, 200))
    skip = max(0, (page - 1) * limit)
    items = await db.media.find({}, {"_id": 0}).sort("createdAt", -1).skip(skip).limit(limit).to_list(limit)
    total = await db.media.count_documents({})
    return ok({"media": items, "total": total, "page": page, "limit": limit})

@api.post("/admin/media/upload", dependencies=[Depends(require_admin)])
async def upload_media(file: UploadFile = File(...), category: str = Form("general")):
    ext = os.path.splitext(file.filename or "")[1].lower() or ".bin"
    filename = f"{new_id()}{ext}"
    dest = UPLOAD_DIR / filename
    with open(dest, "wb") as f:
        shutil.copyfileobj(file.file, f)
    kind = "video" if ext in {".mp4", ".webm", ".mov", ".mkv"} else "image"
    doc = {
        "id": new_id(),
        "filename": filename,
        "originalName": file.filename,
        "url": f"/uploads/{filename}",
        "kind": kind,
        "category": category,
        "size": dest.stat().st_size,
        "createdAt": now_iso(),
    }
    await db.media.insert_one(doc)
    doc.pop("_id", None)
    return ok({"media": doc})

@api.delete("/admin/media/{mid}", dependencies=[Depends(require_admin)])
async def delete_media(mid: str):
    doc = await db.media.find_one({"id": mid})
    if doc:
        try:
            (UPLOAD_DIR / doc["filename"]).unlink(missing_ok=True)
        except Exception:
            pass
        await db.media.delete_one({"id": mid})
    return ok({"deleted": mid})

# ---- CMS blocks: hero, journey, team-tree, homepage-products ----
# Each block is stored as one document keyed by "id": <block_name> in the cms collection.

class CmsBlockIn(BaseModel):
    data: Any

async def _get_block(name: str):
    doc = await db.cms.find_one({"id": name}, {"_id": 0})
    return (doc or {}).get("data")

async def _set_block(name: str, data: Any):
    await db.cms.update_one({"id": name}, {"$set": {"id": name, "data": data, "updatedAt": now_iso()}}, upsert=True)

@api.get("/cms/{name}")
async def get_cms_block(name: str):
    """Public read of a CMS block (hero, journey, team, homepage-products)."""
    return ok({"block": name, "data": await _get_block(name)})

@api.put("/admin/cms/{name}", dependencies=[Depends(require_admin)])
async def set_cms_block(name: str, body: CmsBlockIn):
    await _set_block(name, body.data)
    return ok({"block": name, "data": body.data})

# Admin orders view
@api.get("/admin/orders", dependencies=[Depends(require_admin)])
async def admin_orders(status: Optional[str] = None, page: int = 1, limit: int = 100):
    limit = max(1, min(limit, 200))
    skip = max(0, (page - 1) * limit)
    q: Dict[str, Any] = {}
    if status: q["status"] = status
    items = await db.orders.find(q, {"_id": 0}).sort("createdAt", -1).skip(skip).limit(limit).to_list(limit)
    total = await db.orders.count_documents(q)
    return ok({"orders": items, "total": total, "page": page, "limit": limit})

@api.patch("/admin/orders/{oid}", dependencies=[Depends(require_admin)])
async def admin_order_update(oid: str, request: Request):
    body = await request.json()
    status = body.get("status", "NEW")
    if status not in {"NEW", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"}:
        err("Invalid status", 400)
    res = await db.orders.update_one({"id": oid}, {"$set": {"status": status, "updatedAt": now_iso()}})
    if res.matched_count == 0:
        err("Order not found", 404)
    return ok({"updated": oid, "status": status})

# ============================================================
# STARTUP
# ============================================================
@app.on_event("startup")
async def startup():
    try:
        await db.users.create_index("email", unique=True)
        await db.products.create_index("slug")
        await db.services.create_index("slug")
    except Exception as e:
        log.warning("index creation: %s", e)

    # Seed admin
    existing = await db.users.find_one({"email": ADMIN_EMAIL})
    if not existing:
        await db.users.insert_one({
            "id": new_id(),
            "email": ADMIN_EMAIL,
            "password_hash": hash_pw(ADMIN_PASSWORD),
            "fullName": ADMIN_NAME,
            "role": "ADMIN",
            "avatar": None,
            "createdAt": now_iso(),
        })
        log.info("Seeded admin %s", ADMIN_EMAIL)
    else:
        if not verify_pw(ADMIN_PASSWORD, existing["password_hash"]):
            await db.users.update_one({"email": ADMIN_EMAIL}, {"$set": {"password_hash": hash_pw(ADMIN_PASSWORD), "role": "ADMIN"}})

    # Seed settings
    existing_settings = await db.settings.find_one({"id": "site"})
    if not existing_settings:
        await db.settings.insert_one({
            "id": "site",
            "siteName": "PB Enterprise",
            "domain": SITE_DOMAIN,
            "tagline": "Luxury Beauty & Professional Care",
            "phone": "+91 93404 64981",
            "email": "thepbenterprise.official@gmail.com",
            "whatsapp": "+919340464981",
            "address": "BA - 8/1, Jyangra Rabindrapally, Kolkata - 700059",
            "openingHours": "Mon–Sat: 11 AM – 7 PM",
            "social": {"instagram": "", "facebook": "", "youtube": ""},
            "seo": {
                "title": "PB Enterprise – Luxury Beauty & Professional Care",
                "description": "Premium salon treatments, curated K-Beauty inspired products and expert care at our Kolkata studio. Book Bioplastia, Botox hair treatments and signature facials.",
                "keywords": "PB Enterprise, salon Kolkata, Bioplastia, Botox hair, K-Beauty India"
            },
            "ga4Id": "",
            "ogImage": f"https://{SITE_DOMAIN}/og-cover.jpg",
            "createdAt": now_iso(),
        })

    # Seed a few services if empty
    if await db.services.count_documents({}) == 0:
        base_services = [
            {"name": "Bioplastia Hair Protein Treatment", "category": "Best Seller", "price": 22500, "durationMinutes": 180, "featured": True, "description": "Deep protein restoration for damaged hair."},
            {"name": "Botox Hair Treatment", "category": "Salon Professional", "price": 15000, "durationMinutes": 150, "featured": True, "description": "Anti-frizz smoothening treatment."},
            {"name": "Hair Cut & Styling", "category": "Spa Rituals", "price": 1800, "durationMinutes": 60, "featured": False, "description": "Signature cut and blow-dry."},
            {"name": "Facial Treatment", "category": "Spa Rituals", "price": 2500, "durationMinutes": 75, "featured": True, "description": "Radiance-boosting facial ritual."},
        ]
        for s in base_services:
            await db.services.insert_one({"id": new_id(), "slug": slugify(s["name"]), **s, "createdAt": now_iso()})

    if await db.testimonials.count_documents({}) == 0:
        base_t = [
            {"name": "Asha Nair", "role": "Salon Owner, Kolkata", "rating": 5, "comment": "PB Enterprise's products transformed my salon's results.", "featured": True},
            {"name": "Meera Rao", "role": "Regular Client", "rating": 5, "comment": "Best facial in the city — every single time.", "featured": True},
        ]
        for t in base_t:
            await db.testimonials.insert_one({"id": new_id(), **t, "createdAt": now_iso()})

# ---------- static uploads & routes registration ----------
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")
app.include_router(api)

_cors_env = os.environ.get("CORS_ORIGINS", "*").strip()
_allow_all = _cors_env == "*" or not _cors_env
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if _allow_all else [o.strip() for o in _cors_env.split(",") if o.strip()],
    allow_origin_regex=None if _allow_all else r"https://.*\.(emergent\.host|preview\.emergentagent\.com)",
    # Bearer-token auth (no cookies), so credentials aren't required and we can
    # safely use a wildcard origin in production.
    allow_credentials=not _allow_all,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"service": "pb-enterprise-api", "status": "ok", "domain": SITE_DOMAIN}

# Kubernetes probes hit /health (not /api/health) — must respond 200 quickly
# without touching the database, otherwise the pod is marked unhealthy and
# the deploy fails.
@app.get("/health")
async def health():
    return {"status": "ok"}

@app.get("/healthz")
async def healthz():
    return {"status": "ok"}


# --- SEO: robots.txt & sitemap.xml -------------------------------------------
from fastapi.responses import PlainTextResponse, Response

def _site_base() -> str:
    return f"https://{SITE_DOMAIN}".rstrip("/")

@app.get("/robots.txt", response_class=PlainTextResponse)
async def robots_txt():
    return f"User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /uploads/\nSitemap: {_site_base()}/sitemap.xml\n"

@app.get("/sitemap.xml")
async def sitemap_xml():
    """Auto-generated sitemap listing home, section anchors, services and products.
    Google discovers new items automatically as soon as the admin publishes them."""
    base = _site_base()
    urls = [
        (base + "/",                 "1.0", "daily"),
        (base + "/#services",        "0.9", "weekly"),
        (base + "/#products",        "0.9", "daily"),
        (base + "/#about",           "0.6", "monthly"),
        (base + "/#contact",         "0.6", "monthly"),
    ]
    services = await db.services.find({}, {"_id": 0, "slug": 1, "updatedAt": 1}).to_list(500)
    for s in services:
        if s.get("slug"):
            urls.append((f"{base}/services/{s['slug']}", "0.8", "weekly"))
    products = await db.products.find({}, {"_id": 0, "slug": 1, "updatedAt": 1}).to_list(500)
    for p in products:
        if p.get("slug"):
            urls.append((f"{base}/products/{p['slug']}", "0.8", "weekly"))
    lastmod = datetime.now(timezone.utc).date().isoformat()
    body = ['<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, priority, changefreq in urls:
        body.append(
            f"  <url><loc>{loc}</loc><lastmod>{lastmod}</lastmod>"
            f"<changefreq>{changefreq}</changefreq><priority>{priority}</priority></url>"
        )
    body.append("</urlset>")
    return Response("\n".join(body), media_type="application/xml")

@app.on_event("shutdown")
async def shutdown():
    client.close()
