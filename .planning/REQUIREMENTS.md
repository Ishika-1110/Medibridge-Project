# MediBridge — v1 Requirements

## v1 Requirements

### Authentication (AUTH)

- [ ] **AUTH-01**: User can create an account with name, email, password, and role (seller or buyer) — admin role never exposed in API
- [ ] **AUTH-02**: User can log in with email and password and receive an access token (30 min) and refresh token (14 days)
- [ ] **AUTH-03**: User can refresh their access token using a valid refresh token
- [ ] **AUTH-04**: User can log out, which invalidates the refresh token via JTI blocklist
- [ ] **AUTH-05**: User can retrieve their own profile (name, email, role, status) via GET /api/auth/me
- [ ] **AUTH-06**: Rejected users receive a 403 on login with their rejection reason
- [ ] **AUTH-07**: Passwords are hashed with bcrypt (cost=12) and never returned in API responses

### Entity Onboarding (ONBOARD)

- [ ] **ONBOARD-01**: Seller can submit onboarding form with entity_type (pharmacy|hospital), license_number (required), address fields, and contact_number
- [ ] **ONBOARD-02**: Buyer can submit onboarding form with entity_type (ngo|hospital), org_registration_number (required for ngo), address fields, and contact_number
- [ ] **ONBOARD-03**: System enforces one entity submission per user — returns 409 if user tries to submit twice
- [ ] **ONBOARD-04**: Seller/buyer can query their entity's current approval_status and rejection_reason via GET /api/onboarding/status
- [ ] **ONBOARD-05**: Pincode validated as 6-digit Indian postal code (`^[1-9][0-9]{5}$`); contact validated as 10-digit Indian mobile (`^[6-9][0-9]{9}$`)
- [ ] **ONBOARD-06**: ONBOARDING_SUBMITTED action logged to audit_logs on successful submission

### Admin Approval (ADMIN)

- [ ] **ADMIN-01**: Admin can view all pending entities with joined user info (name, email, role), sorted oldest-first
- [ ] **ADMIN-02**: Admin can view all entities with optional filters: status, entity_type, city
- [ ] **ADMIN-03**: Admin can approve an entity — sets entity.approval_status='approved' AND user.status='approved' in one transaction; logs ENTITY_APPROVED
- [ ] **ADMIN-04**: Admin can reject an entity with a required rejection_reason (min 10 chars) — sets entity.approval_status='rejected', entity.rejection_reason, AND user.status='rejected'; logs ENTITY_REJECTED
- [ ] **ADMIN-05**: Admin can view paginated audit logs (20/page) with filters: actor_id, action, date range

### Role-Based Access Control (RBAC)

- [ ] **RBAC-01**: All protected routes return 401 if no valid JWT is provided
- [ ] **RBAC-02**: All protected routes return 403 if JWT is valid but user's role is insufficient
- [ ] **RBAC-03**: Sellers and buyers with status='pending' can only access /api/onboarding and /api/auth routes
- [ ] **RBAC-04**: Only admin can access /api/admin/* routes
- [ ] **RBAC-05**: Role + status checks use fresh DB lookups (not stale JWT claims)

### Database (DB)

- [ ] **DB-01**: MySQL schema created for users, entities, audit_logs tables with exact column types from PRD
- [ ] **DB-02**: FK constraints enforced: entities.user_id → users.id; audit_logs.actor_id → users.id
- [ ] **DB-03**: DB migrations managed via Flask-Migrate (Alembic)
- [ ] **DB-04**: First admin user can be created via a management command or seed script

### API Standards (API)

- [ ] **API-01**: All responses follow `{ "success": bool, "data": {}, "message": "", "error": "" }` format
- [ ] **API-02**: CORS restricted to frontend origin only (no wildcard)
- [ ] **API-03**: JWT secret and DB credentials stored in .env file only (never in source code)
- [ ] **API-04**: Input validation on all endpoints (backend) with meaningful error constants

### Frontend (FE)

- [ ] **FE-01**: Landing page (/) with platform description and CTAs to Register as Seller / Register as Buyer
- [ ] **FE-02**: Register page (/register) with name, email, password, confirm password, and role selector; validates form before submit
- [ ] **FE-03**: Login page (/login) — redirects based on role + status: admin→/admin/dashboard, pending→/onboarding, approved→/dashboard, rejected→/rejected
- [ ] **FE-04**: Onboarding page (/onboarding) — dynamic form based on role; shows submission status card if already submitted
- [ ] **FE-05**: Rejection page (/rejected) — shows rejection_reason + contact support mailto link
- [ ] **FE-06**: Admin dashboard (/admin/dashboard) — Pending tab (approve/reject), All Entities tab (with filter), Audit Logs tab (with date filter)
- [ ] **FE-07**: Reject modal — textarea for rejection reason (required), confirm button
- [ ] **FE-08**: Navbar on all pages — logo, context-aware links, logout button
- [ ] **FE-09**: ProtectedRoute component enforces role + status checks; redirects appropriately
- [ ] **FE-10**: AuthContext provides user, role, status across app; persisted to localStorage
- [ ] **FE-11**: Axios instance with auto-attach JWT + silent refresh interceptor; redirects to /login on refresh failure

---

## v2 Requirements (Deferred)

- Email verification on registration
- OAuth / social login
- Email notifications on approval/rejection
- Document upload (license scan image)
- Bulk approve/reject for admin
- Admin analytics dashboard
- Password reset flow
- Marketplace listings (Phase 2 scope)

---

## Out of Scope

- Geolocation/maps — lat/lng columns collected but unused until Phase 3+
- Payment / transaction processing — later milestone
- Inventory management — Phase 2+
- Multi-admin roles / permission levels — single admin role in Phase 1
- Rate limiting / DDoS protection — deferred infrastructure concern
- Mobile apps — web-only in Phase 1

---

## Traceability

| REQ-ID | Phase | Plan |
|--------|-------|------|
| AUTH-01 to AUTH-07 | Phase 1 | Plan 02, 06, 07 |
| ONBOARD-01 to ONBOARD-06 | Phase 1 | Plan 03, 07 |
| ADMIN-01 to ADMIN-05 | Phase 1 | Plan 04, 08 |
| RBAC-01 to RBAC-05 | Phase 1 | Plan 05 |
| DB-01 to DB-04 | Phase 1 | Plan 01 |
| API-01 to API-04 | Phase 1 | Plan 01-05 |
| FE-01 to FE-11 | Phase 1 | Plan 06-08 |
