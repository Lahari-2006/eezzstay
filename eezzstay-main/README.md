# EzeeStayy

Integrated Student Relocation Platform designed for university towns across India.

## Features
- **Hostel Finder & Booking Requests**: Database-backed listings, verified status, and owner confirmation.
- **Luggage Shipping**: Pickup requests, indicative estimates, and recorded shipment checkpoints.
- **Dorm Essentials Starter Packs**: Curated room packs (bedding, buckets, desk accessories) delivered before arrival.
- **Portals**:
  - Student Dashboard (`#/dashboard`)
  - Hostel Admin Portal (`#/hostel-dashboard`)
  - Platform Super Admin (`#/admin-dashboard`)

## Tech Stack
- **Frontend**: React, Vite, TailwindCSS, Lucide Icons, HashRouter
- **Backend**: FastAPI (Python), Motor (Async MongoDB), Pydantic
- **Database**: MongoDB Atlas

## Live data setup
- Copy `backend/.env.example` to `backend/.env`, then configure `MONGODB_URI` and a private, random `JWT_SECRET`; never commit the local env file.
- Keep `DEMO_MODE=false` for live accounts. The backend now stops if MongoDB is unavailable instead of silently saving registrations to temporary memory.
- Public registration is limited to student and parent accounts. Admin and hostel-owner accounts must be provisioned through a trusted process.
- Demo sample records are seeded only into an isolated in-memory database with `DEMO_MODE=true`. They are not live listings or real enrollments.
- Student registration is stored in MongoDB. Hostel search shows database listings only; hostels must be added by an owner/admin and verified before appearing.
- Add an accurate hostel postal address and, when available, latitude/longitude for precise Google Maps directions.
- Hostel booking requests are stored in MongoDB and remain pending until an owner/admin confirms them. No payment is processed by the current booking flow.
