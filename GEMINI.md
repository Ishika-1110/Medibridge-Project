<!-- GSD:project-start source:PROJECT.md -->
## Project

**MediBridge**

MediBridge is a B2B medical supply marketplace platform that connects verified pharmacies, hospitals, and NGOs in a trusted procurement network. Sellers (pharmacies, hospitals) list available medicines and medical equipment; Buyers (NGOs, hospitals) procure supplies. An Admin layer ensures only licensed, approved entities can participate — enforcing compliance and trust in medical supply chains.

**Core Value:** A verified, role-gated marketplace where only approved medical entities can transact — reducing fraud, ensuring regulatory compliance, and making medical supply procurement reliable and transparent.
<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->
## Technology Stack

## Backend (Flask + Python)
### Recommended Versions (2025/2026)
- **Python:** 3.12+
- **Flask:** 3.1.x
- **Flask-RESTful:** 0.3.10
- **Flask-JWT-Extended:** 4.7.x
- **Flask-CORS:** 5.0.x
- **Flask-Migrate:** 4.1.x (wraps Alembic)
- **Flask-Bcrypt:** 1.0.1
- **SQLAlchemy:** 2.0.x (major rewrite — use new 2.0 style queries)
- **mysqlclient:** 2.2.x — preferred over PyMySQL for performance (C extension); fallback to `PyMySQL` if mysqlclient install fails on some systems
- **python-dotenv:** 1.0.x — for .env loading
### App Factory Pattern
# app/__init__.py
### Blueprint Organization
### JWT Configuration Best Practices
# config.py
### SQLAlchemy 2.0 Migration Notes
- Use `db.session.execute(select(Model))` style, not legacy `Model.query`
- DECIMAL columns: use `Numeric(10, 7)` for lat/lng precision
- ENUM columns: use `SQLAlchemy.Enum('val1','val2')` with `native_enum=True` for MySQL
## Database (MySQL + SQLAlchemy)
### Connection String
### Migration Approach
### Model Best Practices
- Declare `__tablename__` explicitly
- Use `server_default` for CreatedAt columns (DB-level default, not Python-level)
- Index FK columns (user_id on entities, actor_id on audit_logs)
- ENUM types: define once as Python Enum or re-use SQLAlchemy `Enum()`
## Frontend (React)
### Recommended Versions
- **React:** 18.x (stable) or 19.x
- **Vite:** 6.x — preferred over Create React App (CRA is deprecated)
- **React Router:** v6.x (Data Router APIs optional for Phase 1)
- **Axios:** 1.7.x
- **Tailwind CSS:** 3.4.x (v4 is available but has breaking changes — use v3 for stability)
### Project Setup
### Axios Instance + JWT Interceptor
### React Context for Auth State
## What NOT To Do
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
