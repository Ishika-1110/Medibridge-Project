# Plan 03: Onboarding API Routes + Validation

**Wave:** 2
**Requirements Addressed:** ONBOARD-01, ONBOARD-02, ONBOARD-03, ONBOARD-04, ONBOARD-05, ONBOARD-06, API-01, API-04
**Files Modified:**
- `medibridge-backend/app/routes/onboarding.py`
- `medibridge-backend/app/utils/audit_logger.py`
- `medibridge-backend/app/__init__.py`

<objective>
Implement the onboarding Blueprint with `/submit` and `/status` endpoints. Standardize the audit logger to record entity submissions.
</objective>

<tasks>
  <task>
    <read_first>
      - `.planning/research/ARCHITECTURE.md`
    </read_first>
    <action>
      Create `app/utils/audit_logger.py` with `log_action` function to record actors, actions, and metadata into the `audit_logs` table.
    </action>
    <acceptance_criteria>
      - `app/utils/audit_logger.py` exists
      - `log_action` writes to the DB correctly
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/models/entities.py`
    </read_first>
    <action>
      Implement `POST /api/onboarding/submit`. Validate input for Indian pincode and phone number. Check if user already has an entity (return 409). Create entity entry with `approval_status='pending'`.
    </action>
    <acceptance_criteria>
      - Endpoint requires valid JWT
      - Blocks submission if user already has any entity record
      - Returns 400 on invalid pincode or phone format
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/routes/onboarding.py`
    </read_first>
    <action>
      Implement `GET /api/onboarding/status`. Return the current approval status and rejection reason for the logged-in user's entity.
    </action>
    <acceptance_criteria>
      - Endpoint returns `approval_status` ('pending', 'approved', 'rejected')
      - Returns 200 with `null` if no record exists
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/routes/onboarding.py`
    </read_first>
    <action>
      Integrate `log_action` in `/submit` to record `ONBOARDING_SUBMITTED`.
    </action>
    <acceptance_criteria>
      - `audit_logs` table contains new entries after submission
    </acceptance_criteria>
  </task>
</tasks>

<verification_criteria>
1. POST `/api/onboarding/submit` with valid and invalid pincodes
2. Verify second submission returns 409
3. Verify `audit_logs` table records correctly entries
</verification_criteria>

<must_haves>
- [ ] Role-based status checks
- [ ] One-entity-per-user enforcement
- [ ] Indian-specific validation (pincode/phone)
</must_haves>
