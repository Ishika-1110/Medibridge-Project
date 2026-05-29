# MediBridge — Roadmap

**Milestone 1: Foundation**
Goal: Build the complete foundation — auth, entity onboarding, admin approval, role-based access

---

## Phase 1: Foundation & Authentication System

**Goal:** Build database schema, complete auth system (3 roles), entity onboarding flow, admin approval workflow, and React frontend — fully functional end-to-end.

**Requirements:** AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, AUTH-07, ONBOARD-01, ONBOARD-02, ONBOARD-03, ONBOARD-04, ONBOARD-05, ONBOARD-06, ADMIN-01, ADMIN-02, ADMIN-03, ADMIN-04, ADMIN-05, RBAC-01, RBAC-02, RBAC-03, RBAC-04, RBAC-05, DB-01, DB-02, DB-03, DB-04, API-01, API-02, API-03, API-04, FE-01, FE-02, FE-03, FE-04, FE-05, FE-06, FE-07, FE-08, FE-09, FE-10, FE-11

**Success Criteria:**
1. Admin can log in, see pending entities, and approve or reject them — all changes reflected immediately
2. Seller can register, submit pharmacy/hospital onboarding form, and see their approval status
3. Buyer can register, submit NGO/hospital onboarding form, and see their approval status
4. Rejected users see their rejection reason and cannot access protected features
5. All API responses follow the standard { success, data, message, error } format
6. Audit log records every significant action (registration, onboarding, approve, reject)

**UI hint:** yes (React frontend with multiple pages)

**Plans (8 plans, 3 waves):**

Wave 1 — Backend Foundation (parallel):
- Plan 01: Project Setup + Database Models + Migrations
- Plan 02: Auth API Routes (register, login, refresh, logout, me) + JWT config

Wave 2 — Backend Features (parallel):
- Plan 03: Onboarding API Routes + Validation
- Plan 04: Admin API Routes (pending, all, approve, reject, audit logs)
- Plan 05: Role-Based Middleware + Admin Seed Script

Wave 3 — Full Frontend (parallel):
- Plan 06: React Setup + AuthContext + Axios + ProtectedRoute
- Plan 07: Login + Register + Onboarding + Rejected pages
- Plan 08: Admin Dashboard (3 tabs) + Navbar + Landing page
