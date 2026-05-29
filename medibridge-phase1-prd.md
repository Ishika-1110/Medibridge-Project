# MediBridge – Phase 1 PRD
## Database Schema + Authentication + Entity Onboarding + Admin Approval

### Tech Stack
- **Frontend:** React (React Router v6, Axios, Tailwind CSS)
- **Backend:** Python (Flask, Flask-RESTful, Flask-JWT-Extended, Flask-CORS)
- **Database:** MySQL (via SQLAlchemy ORM)

---

## PHASE 1 GOAL

Build the complete foundation of MediBridge:
- Database fully set up
- Auth system working for all 3 roles
- Sellers and Buyers can register and submit onboarding details
- Admin can view, approve, or reject entities
- Role-based access enforced from day one
- Only approved entities can access their dashboards

---

## DATABASE SCHEMA (MySQL via SQLAlchemy)

### Table: users
- id (INT, PK, auto-increment)
- name (VARCHAR 100)
- email (VARCHAR 150, unique)
- password_hash (VARCHAR 255)
- role (ENUM: 'admin', 'seller', 'buyer')
- status (ENUM: 'pending', 'approved', 'rejected')
- created_at (DATETIME, default now)

### Table: entities
- id (INT, PK, auto-increment)
- user_id (INT, FK → users.id)
- entity_type (ENUM: 'pharmacy', 'hospital', 'ngo')
- license_number (VARCHAR 100, nullable — required for pharmacy/hospital)
- org_registration_number (VARCHAR 100, nullable — required for NGO)
- address (TEXT)
- city (VARCHAR 100)
- state (VARCHAR 100)
- pincode (VARCHAR 10)
- lat (DECIMAL 10,7 — for maps later)
- lng (DECIMAL 10,7 — for maps later)
- contact_number (VARCHAR 15)
- approval_status (ENUM: 'pending', 'approved', 'rejected', default 'pending')
- rejection_reason (TEXT, nullable)
- created_at (DATETIME, default now)

### Table: audit_logs
- id (INT, PK, auto-increment)
- actor_id (INT, FK → users.id)
- action (VARCHAR 100) — e.g. 'ENTITY_APPROVED', 'USER_REGISTERED'
- target_type (VARCHAR 50) — e.g. 'entity', 'user'
- target_id (INT)
- metadata_json (JSON, nullable)
- timestamp (DATETIME, default now)

---

## BACKEND – FLASK API

### AUTH ROUTES (/api/auth)

**POST /api/auth/register**
- Accepts: name, email, password, role (seller/buyer)
- Hashes password (bcrypt)
- Creates user with status = 'pending'
- Returns: success message
- Logs: USER_REGISTERED to audit_logs

**POST /api/auth/login**
- Accepts: email, password
- Validates credentials
- Returns: JWT access token + refresh token + user role + user status
- Blocked if user status = 'rejected'
- Seller/buyer with status = 'pending' can log in but sees onboarding page only

**POST /api/auth/refresh**
- Accepts: refresh token
- Returns: new access token

**POST /api/auth/logout**
- Invalidates refresh token (blocklist)

**GET /api/auth/me**
- Returns: logged-in user's info (name, email, role, status)
- Requires: valid JWT

### ONBOARDING ROUTES (/api/onboarding)

**POST /api/onboarding/submit**
- Requires: JWT (seller or buyer only)
- Accepts:
  - entity_type (pharmacy / hospital / ngo)
  - license_number (required if pharmacy or hospital)
  - org_registration_number (required if ngo)
  - address, city, state, pincode
  - lat, lng (optional at this stage)
  - contact_number
- Creates entity record linked to user
- Sets approval_status = 'pending'
- Logs: ONBOARDING_SUBMITTED to audit_logs
- Validation: one submission per user only

**GET /api/onboarding/status**
- Requires: JWT (seller or buyer)
- Returns: current entity approval_status + rejection_reason if rejected

### ADMIN ROUTES (/api/admin)

**GET /api/admin/entities/pending**
- Requires: JWT (admin only)
- Returns: list of all entities with approval_status = 'pending'
- Includes joined user info (name, email, role)

**GET /api/admin/entities/all**
- Requires: JWT (admin only)
- Returns: all entities with filters: status, entity_type, city

**POST /api/admin/entities/:id/approve**
- Requires: JWT (admin only)
- Sets entity approval_status = 'approved'
- Sets user status = 'approved'
- Logs: ENTITY_APPROVED to audit_logs

**POST /api/admin/entities/:id/reject**
- Requires: JWT (admin only)
- Accepts: rejection_reason (required)
- Sets entity approval_status = 'rejected'
- Sets user status = 'rejected'
- Logs: ENTITY_REJECTED to audit_logs

**GET /api/admin/audit-logs**
- Requires: JWT (admin only)
- Returns: audit logs with filters: actor_id, action, date range
- Paginated (20 per page)

---

## ROLE-BASED ACCESS RULES

- Admin: full access to /api/admin routes only
- Seller/Buyer (pending): can access /api/onboarding and /api/auth/me only
- Seller/Buyer (approved): can access their own dashboard routes (built in Phase 2+)
- Seller/Buyer (rejected): can log in, sees rejection reason, cannot access any features
- All protected routes return 401 if no token, 403 if wrong role

---

## FRONTEND – REACT PAGES

### 1. Landing Page (/)
- Platform intro: what MediBridge does
- Two CTAs: "Register as Seller" and "Register as Buyer"
- Login link

### 2. Register Page (/register)
- Fields: name, email, password, confirm password
- Role selector: Seller / Buyer
- On success → redirect to /onboarding

### 3. Login Page (/login)
- Fields: email, password
- On success → redirect based on role + status:
  - Admin → /admin/dashboard
  - Seller/Buyer pending → /onboarding
  - Seller/Buyer approved → /dashboard (placeholder for Phase 2)
  - Seller/Buyer rejected → /rejected (show rejection reason)

### 4. Onboarding Page (/onboarding)
- Protected: logged in + status = pending only
- Dynamic form based on role:
  - Seller: entity_type (pharmacy/hospital), license number, address fields, contact
  - Buyer: entity_type (ngo/hospital), org registration number, address fields, contact
- On submit → show "Submitted! Awaiting admin approval" screen
- If already submitted → show current status card

### 5. Rejection Page (/rejected)
- Shows rejection reason from entity record
- Option to contact support (static mailto link)

### 6. Admin Dashboard (/admin/dashboard)
- Protected: admin role only
- Summary cards: Total Pending, Total Approved, Total Rejected
- Tabs:
  - Pending Entities: table with approve/reject buttons
  - All Entities: full list with status filter
  - Audit Logs: table with actor, action, target, timestamp + date filter

### 7. Reject Modal (reusable component)
- Opens when admin clicks "Reject"
- Text area for rejection reason (required)
- Confirm reject button

### 8. Navbar (all pages)
- Logo + platform name
- Links based on role and auth state
- Logout button

---

## STATE MANAGEMENT & FRONTEND SETUP

- Use React Context for auth state (user, role, status, token)
- Store JWT in localStorage
- Axios instance with base URL + auth interceptor (auto-attach token)
- React Router v6 with ProtectedRoute wrapper (checks role + status)
- Tailwind CSS for all styling — clean, minimal, professional

---

## NON-FUNCTIONAL REQUIREMENTS

- All API responses follow this format:
  `{ "success": true/false, "data": {}, "message": "", "error": "" }`
- Passwords hashed with bcrypt (never stored plain)
- JWT secret stored in .env file
- CORS configured for frontend origin only
- Input validation on both frontend (form) and backend (Flask)
- One entity submission per user — prevent duplicate onboarding
- Audit log written for every significant action in Phase 1

---

## FOLDER STRUCTURE

### Backend (Flask)
```
medibridge-backend/
├── app/
│   ├── __init__.py        (Flask app factory)
│   ├── config.py          (env config)
│   ├── models/            (users.py, entities.py, audit_logs.py)
│   ├── routes/            (auth.py, onboarding.py, admin.py)
│   ├── middleware/         (jwt_required, role_required decorators)
│   └── utils/             (audit_logger.py, response_helper.py)
├── migrations/
├── .env
└── run.py
```

### Frontend (React)
```
medibridge-frontend/
├── src/
│   ├── api/               (axios.js, auth.js, onboarding.js, admin.js)
│   ├── context/           (AuthContext.jsx)
│   ├── components/        (Navbar.jsx, ProtectedRoute.jsx, RejectModal.jsx)
│   ├── pages/             (Landing, Login, Register, Onboarding, Rejected, AdminDashboard)
│   └── App.jsx            (routes setup)
└── tailwind.config.js
```

---

## BUILD ORDER

1. Project setup (Flask app factory, React app, MySQL connection, .env)
2. Database models (users, entities, audit_logs) + run migrations
3. Auth routes (register, login, refresh, logout, me) + JWT setup
4. Onboarding routes (submit, status)
5. Admin routes (pending list, approve, reject, all entities, audit logs)
6. Role-based middleware/decorators (backend)
7. React: Axios instance + AuthContext + ProtectedRoute
8. React: Register page + Login page
9. React: Onboarding page (dynamic form)
10. React: Admin dashboard (with approve/reject + audit log tab)
11. React: Landing page + Navbar + Rejected page
12. End-to-end testing of full Phase 1 flow

---

## PROJECT DESCRIPTION

MediBridge is a B2B medical supply marketplace platform that connects:
- **Sellers** (pharmacies, hospitals) who supply medicines and medical equipment
- **Buyers** (NGOs, hospitals) who need to procure medical supplies
- **Admin** who verify and approve entities before they can transact

The platform ensures only verified, licensed entities can participate in the marketplace, creating trust and compliance in medical supply chains. This Phase 1 establishes the authentication, entity verification, and admin approval foundation that all future phases build upon.
