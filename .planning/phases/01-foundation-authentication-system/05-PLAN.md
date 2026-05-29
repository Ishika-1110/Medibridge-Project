# Plan 05: Role-Based Middleware + Admin Seed Script

**Wave:** 2
**Requirements Addressed:** RBAC-01, RBAC-02, RBAC-03, RBAC-04, RBAC-05, DB-04
**Files Modified:**
- `medibridge-backend/app/middleware/decorators.py`
- `medibridge-backend/manage.py`
- `medibridge-backend/app/routes/auth.py`
- `medibridge-backend/app/routes/onboarding.py`
- `medibridge-backend/app/routes/admin.py`

<objective>
Implement role-based access control decorators and create a seed script to initialize the first admin user. Fix decorators applied to the blueprints.
</objective>

<tasks>
  <task>
    <read_first>
      - `.planning/research/ARCHITECTURE.md`
    </read_first>
    <action>
      Create `app/middleware/decorators.py` with `role_required` and `approved_required` decorators. Check user role and status (pending/approved/rejected) correctly in each.
    </action>
    <acceptance_criteria>
      - `app/middleware/decorators.py` exists
      - `role_required` accepts multiple roles
      - `approved_required` checks `user.status == 'approved'`
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/routes/auth.py`
      - `app/routes/onboarding.py`
      - `app/routes/admin.py`
    </read_first>
    <action>
      Apply `@role_required` and `@approved_required` to the appropriate routes in all blueprints. Ensure `/api/admin/*` is restricted to `admin` role and onboarding is restricted to `seller`/`buyer`.
    </action>
    <acceptance_criteria>
      - All protected routes now use the decorators
      - `/me` is accessible to all authenticated users
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/models/users.py`
    </read_first>
    <action>
      Create `medibridge-backend/manage.py` with a CLI command `seed-admin` to create a default admin user if one doesn't exist. Use environment variables for the admin's email and password.
    </action>
    <acceptance_criteria>
      - `python medibridge-backend/manage.py seed-admin` creates the admin user
      - User role is `admin` and status is `approved`
    </acceptance_criteria>
  </task>
</tasks>

<verification_criteria>
1. Call admin endpoint with seller token — should return 403
2. Call dashboard endpoint with pending user token — should return 403 (needs approved status)
3. Run `seed-admin` and verify admin user is in DB
</verification_criteria>

<must_haves>
- [ ] Fresh DB lookups in middleware
- [ ] Functional admin seed script
- [ ] RBAC enforcement across all protected endpoints
</must_haves>
