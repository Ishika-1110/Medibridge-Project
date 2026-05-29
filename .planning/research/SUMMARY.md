# Research Summary — MediBridge Phase 1

## Stack Recommendations

**Backend:**
- Flask 3.1.x + Flask-JWT-Extended 4.7.x + SQLAlchemy 2.0.x + mysqlclient 2.2.x
- App factory pattern with Blueprints (auth, onboarding, admin)
- bcrypt cost=12 for password hashing; JTI blocklist for JWT revocation

**Frontend:**
- Vite + React 18.x + React Router v6 + Axios 1.7.x + Tailwind CSS 3.4.x
- AuthContext with localStorage persistence; Axios interceptor for silent token refresh

**Database:**
- MySQL with SQLAlchemy 2.0 style queries; Flask-Migrate for schema migrations
- DECIMAL(10,7) for lat/lng; index all foreign key columns

## Key Features & Edge Cases

- **Registration:** email uniqueness + bcrypt(cost=12); role=admin never exposed in API
- **Login:** always load fresh user from DB (status can change); access=30min, refresh=14days
- **Onboarding:** 
  - Pharmacy/hospital → license_number required; NGO → org_reg_number required
  - Indian formats: pincode `^[1-9][0-9]{5}$`, phone `^[6-9][0-9]{9}$`
  - One entity per user — enforced at route level AND DB constraint
- **Admin approval:** users.status + entities.approval_status updated in same DB transaction
- **Audit logging:** USER_REGISTERED, ONBOARDING_SUBMITTED, ENTITY_APPROVED, ENTITY_REJECTED

## Critical Pitfalls to Avoid

1. **Token refresh loop** — use `_retry` flag in Axios interceptor
2. **Stale status in token** — always check user.status from DB, not JWT claims
3. **CORS wildcard** — restrict to frontend origin only
4. **ENUM migration gaps** — manually verify Alembic-generated migration files
5. **Status sync** — update both users.status AND entities.approval_status in one transaction
6. **No admin seed** — create flask management command to seed first admin user
7. **Duplicate onboarding** — check entity exists before insert (+ UNIQUE DB constraint on user_id)

## Architecture Decisions

1. **Unified `users` table** — role column differentiates; simplifies auth
2. **Dual status tracking** — users.status for auth gating; entities.approval_status for workflow
3. **Synchronous audit log** — write after commit; acceptable for Phase 1 volume
4. **Double-guarding** — ProtectedRoute for UX, backend decorators for security
5. **Standard response format** — `{ success, data, message, error }` on every endpoint

## Build Order

1. Flask app factory + Vite React + MySQL + .env
2. DB models + migrations
3. Auth routes (register, login, refresh, logout, me)
4. Onboarding routes (submit, status)
5. Admin routes (pending, all, approve, reject, audit logs)
6. Role guards + middleware
7. Axios + AuthContext + ProtectedRoute (frontend)
8. Login + Register pages
9. Onboarding page
10. Admin dashboard
11. Landing + Navbar + Rejected page
