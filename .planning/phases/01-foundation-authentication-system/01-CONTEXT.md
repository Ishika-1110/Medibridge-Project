# Phase 1: Foundation & Authentication System - Context

**Gathered:** 2026-03-28
**Status:** Ready for planning
**Source:** Auto Mode (--auto)

<domain>
## Phase Boundary

### In-Scope
- Database schema setup (MySQL via SQLAlchemy)
- Full Auth System (Register, Login, Refresh, Logout, /me)
- Entity Onboarding flow for Sellers and Buyers
- Admin Approval Workflow (Approve/Reject with reasons)
- Role-Based Access Control (RBAC) middleware and route protection
- React frontend implementation (Vite, Axios, Tailwind)
- Audit logging for all significant actions

### Out-of-Scope (Phase 1)
- Marketplace listings and item catalog
- Geolocation/maps UI
- Payments and transactions
- Email verification
- Document upload (scans)
</domain>

<decisions>
## Implementation Decisions

### the agent's Discretion
- **Backend structure:** Flask App Factory with Blueprints (auth, onboarding, admin).
- **Frontend structure:** React with AuthContext, Axios interceptors, and ProtectedRoute wrapper.
- **Form validation:** Backend-first validation with `{ success, data, message, error }` unified response.
- **Auth state:** Stored in localStorage; status checked on every private route load via `/api/auth/me`.
- **Database constraints:** UNIQUE constraint on `entities.user_id` to enforce one-entity-per-user.
- **Admin Seeding:** A management command `flask seed-admin` or similar to create the first admin user.
- **Audit Logging:** Synchronous log writes to `audit_logs` table after DB transactions commit.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Research
- `.planning/research/STACK.md` — [Tech stack versions and patterns]
- `.planning/research/ARCHITECTURE.md` — [System components and data flow]
- `.planning/research/FEATURES.md` — [Feature details and edge cases]
- `.planning/research/PITFALLS.md` — [Common mistakes to avoid]
- `.planning/research/SUMMARY.md` — [Research synthesis]

### Requirements
- `.planning/REQUIREMENTS.md` — [Full v1 requirements list]
</canonical_refs>

<specifics>
## Specific Ideas

### API Response Format
All endpoints return:
```json
{
  "success": true|false,
  "data": {},
  "message": "Human readable",
  "error": "ERROR_CODE"
}
```

### Indian Context
- Pincode: 6 digits (`^[1-9][0-9]{5}$`)
- Mobile: 10 digits (`^[6-9][0-9]{9}$`)
- Entity terms: "Drug License Number" (Pharmacy), "Registration Certificate" (NGO)
</specifics>

---
*Phase: 01-foundation-authentication-system*
*Context gathered: 2026-03-28 via Auto Mode*
