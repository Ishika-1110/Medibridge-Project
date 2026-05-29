# MediBridge — Project State

## Current Status
- **Milestone:** 1 — Foundation
- **Phase:** 1 — Foundation & Authentication System
- **Status:** Planning

## Decisions Log

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-03-28 | Flask + SQLAlchemy + MySQL | Python ecosystem, ORM flexibility |
| 2026-03-28 | React + Vite + Tailwind | Modern tooling, SPA routing |
| 2026-03-28 | JWT in localStorage | Phase 1 simplicity; httpOnly cookies optional later |
| 2026-03-28 | bcrypt cost=12 | 2025 industry standard |
| 2026-03-28 | Synchronous audit logging | Acceptable for Phase 1 volume |
| 2026-03-28 | Single users table for all roles | Simplifies auth code |

## Tech Stack
- Backend: Flask 3.1.x, SQLAlchemy 2.0.x, MySQL, Flask-JWT-Extended 4.7.x
- Frontend: React 18.x, Vite, React Router v6, Axios, Tailwind CSS 3.4.x
- Auth: JWT access (30min) + refresh (14 days) + JTI blocklist

## Phase History
(none yet)
