# MediBridge

## What This Is

MediBridge is a B2B medical supply marketplace platform that connects verified pharmacies, hospitals, and NGOs in a trusted procurement network. Sellers (pharmacies, hospitals) list available medicines and medical equipment; Buyers (NGOs, hospitals) procure supplies. An Admin layer ensures only licensed, approved entities can participate — enforcing compliance and trust in medical supply chains.

## Core Value

A verified, role-gated marketplace where only approved medical entities can transact — reducing fraud, ensuring regulatory compliance, and making medical supply procurement reliable and transparent.

## Context

- **Domain:** Healthcare / B2B marketplace
- **Stack:** Flask (Python) backend, React frontend, MySQL database
- **Auth:** JWT-based with role + status gating (admin / seller / buyer)
- **Phase 1 focus:** Foundation — database schema, authentication, entity onboarding, admin approval workflow
- **Future phases:** Marketplace listings, procurement flows, maps/geolocation, payments, analytics

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Users can register as seller or buyer with email/password
- [ ] Users can log in and receive JWT access + refresh tokens
- [ ] Users can refresh access tokens; logout invalidates refresh token
- [ ] Sellers can submit onboarding details (pharmacy/hospital entity with license number)
- [ ] Buyers can submit onboarding details (NGO/hospital entity with org registration number)
- [ ] One entity submission per user is enforced
- [ ] Admin can view all pending entity submissions
- [ ] Admin can approve or reject entities with a reason
- [ ] Approved entities unlock dashboard access; rejected entities see rejection reason
- [ ] All significant actions are logged to audit_logs
- [ ] Role-based route protection enforced (401/403 on violation)
- [ ] Consistent API response format across all endpoints
- [ ] Passwords hashed with bcrypt; JWT secret in .env

### Out of Scope (Phase 1)

- Marketplace listings and item catalog — Phase 2+
- Geolocation/maps (lat/lng collected but not used) — Phase 3+
- Payments and transactions — later milestone
- OAuth / social login — not required
- Email verification — deferred

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Flask + SQLAlchemy | Python ecosystem, lightweight, ORM flexibility | — Locked |
| React + React Router v6 | Modern SPA routing, well-supported | — Locked |
| MySQL via SQLAlchemy | Relational data with FK constraints needed | — Locked |
| JWT stored in localStorage | Simplicity for Phase 1; httpOnly cookies optional later | — Locked |
| Tailwind CSS | Utility-first, rapid UI development | — Locked |
| ENUM roles: admin/seller/buyer | Fixed roles, no dynamic role creation needed | — Locked |
| ENUM entity types: pharmacy/hospital/ngo | Domain-constrained entity types | — Locked |
| Sellers → pharmacy or hospital | Sellers supply medical goods | — Locked |
| Buyers → ngo or hospital | Buyers procure medical goods | — Locked |
| bcrypt for password hashing | Industry standard, Flask-compatible | — Locked |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-03-28 after initialization*
