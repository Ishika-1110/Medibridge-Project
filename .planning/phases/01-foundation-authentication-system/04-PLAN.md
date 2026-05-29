# Plan 04: Admin API Routes

**Wave:** 2
**Requirements Addressed:** ADMIN-01, ADMIN-02, ADMIN-03, ADMIN-04, ADMIN-05
**Files Modified:**
- `medibridge-backend/app/routes/admin.py`
- `medibridge-backend/app/__init__.py`

<objective>
Implement the admin Blueprint with endpoints to view, approve, and reject entity submissions, alongside audit log visualization.
</objective>

<tasks>
  <task>
    <read_first>
      - `app/models/entities.py`
      - `app/routes/auth.py`
    </read_first>
    <action>
      Implement `GET /api/admin/entities/pending`. Join `entities` and `users` tables, returning the combined data for all pending items, sorted oldest-first.
    </action>
    <acceptance_criteria>
      - Endpoint returns a list of pending entities with user details
      - Returns 200 on success
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/routes/admin.py`
    </read_first>
    <action>
      Implement `GET /api/admin/entities/all`. Filter by status, entity_type, and city. Support pagination.
    </action>
    <acceptance_criteria>
      - Returns filtered list of all entities
      - Paginates results correctly
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/routes/admin.py`
      - `app/utils/audit_logger.py`
    </read_first>
    <action>
      Implement `POST /api/admin/entities/:id/approve`. Update `entity.approval_status='approved'` and `user.status='approved'` in one transaction. Log `ENTITY_APPROVED`.
    </action>
    <acceptance_criteria>
      - Update is atomic (all-or-nothing)
      - Returns success response
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/routes/admin.py`
    </read_first>
    <action>
      Implement `POST /api/admin/entities/:id/reject`. Accept `rejection_reason` (min 10 chars). Update statuses/reason. Log `ENTITY_REJECTED`.
    </action>
    <acceptance_criteria>
      - Returns 400 if rejection reason is missing or too short
      - Entity and User statuses are updated to 'rejected'
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/models/audit_logs.py`
    </read_first>
    <action>
      Implement `GET /api/admin/audit-logs`. Return paginated logs (20 per page) with filtering by action and date range.
    </action>
    <acceptance_criteria>
      - Returns audit log history correctly
      - Filters work as expected
    </acceptance_criteria>
  </task>
</tasks>

<verification_criteria>
1. GET `/api/admin/entities/pending` — check returned fields
2. POST `/api/admin/entities/:id/approve` — verify user status update
3. POST `/api/admin/entities/:id/reject` — verify `rejection_reason` is saved
</verification_criteria>

<must_haves>
- [ ] Atomic transactions for approvals/rejections
- [ ] Standardized audit logging
- [ ] Role-based access (admin only)
</must_haves>
