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

## Iteration 2 (2026-02)
- Admin dashboard now syncs hero/products/team/journey through `/api/admin/cms/{name}` → survives across devices
- Cart drawer + floating cart + guest WhatsApp checkout (`POST /api/orders` returns wa.me link with pre-filled order)
- Email alerts (Emergent Resend) to `thepbenterprise.official@gmail.com` on contact form + booking + WhatsApp order
- Security: CORS allowlisted, login rate-limit (5 fails → 429 for 15 min), HTML-escaped email templates
- Admin orders endpoints + orders view ready

## Backlog / P1
- Deployment: user follows Emergent Deploy → Link domain (Entri) → CNAME/ALIAS at registrar
- Optional: paid Resend account for higher volume / branded from-address
- Optional: SMS/WhatsApp Business API for automated replies

## Iteration 3 (2026-02)
- **Orders kanban** in admin: 4 columns (NEW → PACKED → SHIPPED → DELIVERED), one-tap WhatsApp Reply per card with status-aware message templates, ‹ / → move buttons, auto-refresh every 20s
- **Publish to Live Site**: CMS edits stay as drafts (localStorage + "unpublished" badge). Publish button pushes hero/products/team/journey together; Discard pulls the currently-live version from the server
- Backend `/api/admin/orders` PATCH now validates status ∈ {NEW, PACKED, SHIPPED, DELIVERED, CANCELLED} and returns 404 for unknown orders
