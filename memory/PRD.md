# PB Enterprise – PRD

## Original request
Build a premium admin dashboard + professional backend for the user's existing Vite/React/TS site "PB Enterprise" (thepbenterprise.com) without changing the frontend UI/UX. Admin must control media, products, services, ads, employees, videos, images. Make service sliders smoother and mobile fully workable.

## Users
- **Owner/Admin** (rajaniket175@gmail.com) – full CRUD on all content
- **Manager / Stylist / Receptionist** – dashboard access (staff)
- **Customer / Public** – browse products, book appointments, contact form

## Delivered (2026-02)
- Vite + React + TS frontend copied intact from user's zip
- FastAPI + MongoDB backend at `/app/backend/server.py`
- JWT bcrypt auth, admin seeded from `.env`
- Public: /api/services, /api/products, /api/employees, /api/testimonials, /api/ads, /api/settings, /api/contact
- Admin CRUD: /api/admin/{products,services,employees,ads,testimonials,contacts,media,settings}
- Media upload to `/uploads` (server-disk), site settings, dashboard stats
- New contact enquiry form on site; saves to admin
- Silkier slider spring transition (stiffness 260, damping 32, mass 0.55)
- API status auto-refresh on load – clears stale "demo" banners
- Domain `thepbenterprise.com` stored in settings

## Backlog / P1
- Real DNS attachment of thepbenterprise.com to preview (needs deploy)
- Migrate localStorage-based admin dashboard to persist through backend endpoints
- Password reset flow, email notifications for contact form (Resend)
- Order management + Stripe/Razorpay checkout
- Object-storage migration for uploads (CDN) instead of server disk
- Blog/News module (endpoints stub-ready)
