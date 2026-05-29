# Plan 01: Project Setup + Database Models + Migrations

**Wave:** 1
**Requirements Addressed:** DB-01, DB-02, DB-03, API-03
**Files Modified:**
- `medibridge-backend/run.py`
- `medibridge-backend/app/__init__.py`
- `medibridge-backend/app/config.py`
- `medibridge-backend/app/models/users.py`
- `medibridge-backend/app/models/entities.py`
- `medibridge-backend/app/models/audit_logs.py`
- `medibridge-backend/.env`

<objective>
Initialize the Flask application factory, database connection, and core models (User, Entity, AuditLog). Set up Flask-Migrate for schema management.
</objective>

<tasks>
  <task>
    <read_first>
      - `.planning/research/STACK.md`
      - `.planning/research/ARCHITECTURE.md`
    </read_first>
    <action>
      Create the backend directory structure and initialize the Flask app factory in `app/__init__.py` with SQLAlchemy, Migrate, Bcrypt, JWT, and CORS. Create `run.py` as the entry point.
    </action>
    <acceptance_criteria>
      - `medibridge-backend/app/__init__.py` exists and contains `create_app` factory
      - `medibridge-backend/run.py` exists and imports `create_app`
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `medibridge-backend/app/__init__.py`
    </read_first>
    <action>
      Create `app/config.py` with configurations for Development and Production. Load database URI, JWT secret, and CORS origins from environment variables. Create a `.env` file with placeholders.
    </action>
    <acceptance_criteria>
      - `medibridge-backend/app/config.py` uses `os.environ.get()` for sensitive values
      - `medibridge-backend/.env` contains `DATABASE_URL` and `JWT_SECRET_KEY`
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `.planning/research/FEATURES.md`
    </read_first>
    <action>
      Implement the `User` model in `app/models/users.py` with fields: id, name, email, password_hash, role (Enum), status (Enum), created_at. Use SQLAlchemy 2.0 style.
    </action>
    <acceptance_criteria>
      - `app/models/users.py` uses `Mapped` and `mapped_column` (SQLAlchemy 2.0)
      - `role` column has enum values: 'admin', 'seller', 'buyer'
      - `status` column has enum values: 'pending', 'approved', 'rejected'
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/models/users.py`
    </read_first>
    <action>
      Implement the `Entity` model in `app/models/entities.py` with fields: id, user_id (FK), entity_type (Enum), license_number, org_registration_number, address, city, state, pincode, lat, lng, contact_number, approval_status (Enum), rejection_reason, created_at.
    </action>
    <acceptance_criteria>
      - `app/models/entities.py` has FK to `users.id`
      - `pincode` and `contact_number` are VARCHAR to handle formatting
      - `lat` and `lng` use `Numeric(10, 7)`
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/models/users.py`
    </read_first>
    <action>
      Implement the `AuditLog` model in `app/models/audit_logs.py` with fields: id, actor_id (FK), action, target_type, target_id, metadata_json (JSON), timestamp.
    </action>
    <acceptance_criteria>
      - `app/models/audit_logs.py` exists and has `JSON` column for metadata
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `medibridge-backend/app/__init__.py`
    </read_first>
    <action>
      Initialize Flask-Migrate and create the initial migration. Run `flask db init`, `flask db migrate`, and `flask db upgrade` to create the MySQL tables.
    </action>
    <acceptance_criteria>
      - `medibridge-backend/migrations/` directory exists
      - MySQL database contains `users`, `entities`, and `audit_logs` tables
    </acceptance_criteria>
  </task>
</tasks>

<verification_criteria>
1. Run `python medibridge-backend/run.py` — app starts without DB connection errors
2. Inspect MySQL tables — all columns and constraints match the schema
3. `flask db current` shows the latest migration applied
</verification_criteria>

<must_haves>
- [ ] Database schema exactly as per PRD
- [ ] SQLAlchemy 2.0 style models
- [ ] Flask app factory correctly initialized with all extensions
</must_haves>
