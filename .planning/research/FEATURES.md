# Features Research — MediBridge Phase 1

## Table Stakes (locked in PRD)

### Authentication

**Registration (POST /api/auth/register)**
- Fields: `name`, `email`, `password`, `role` (seller|buyer)
- Validation:
  - Email: valid format + unique (return 409 CONFLICT if duplicate)
  - Password: min 8 chars, at least 1 number, 1 special character
  - Role: must be 'seller' or 'buyer' (admin created manually/seeded)
  - Name: min 2 chars, max 100 chars
- Edge cases: concurrent registration with same email → DB unique constraint catches it
- Returns: success message only (no token on register — user must login)

**Login (POST /api/auth/login)**
- Validates credentials (email + bcrypt password check)
- Status check:
  - `rejected` → return 403 with rejection reason
  - `pending` → return tokens + status (frontend routes to /onboarding)
  - `approved` → return tokens + status (frontend routes to /dashboard or /admin/dashboard)
- Token lifetimes: access=30min, refresh=14 days
- Return payload: `{ access_token, refresh_token, user: { id, name, email, role, status } }`

**Refresh (POST /api/auth/refresh)**
- Requires valid (non-expired, non-blocklisted) refresh token in Authorization header
- Issues new access token
- Does NOT rotate refresh token in Phase 1 (optional enhancement later)
- Returns 401 if refresh token invalid/expired/blocklisted

**Logout (POST /api/auth/logout)**
- Requires valid JWT (access token)
- Adds refresh token's JTI to `token_blocklist` table
- Frontend clears localStorage on 200 response
- Edge case: if token already expired, still clear frontend state

**GET /api/auth/me**
- Returns: `{ id, name, email, role, status }`
- Used by frontend on app load to restore auth state from stored token
- Returns 401 if token invalid/expired

---

### Entity Onboarding

**Validation Rules per Entity Type**

| Field | Pharmacy | Hospital | NGO |
|-------|----------|----------|-----|
| entity_type | 'pharmacy' | 'hospital' | 'ngo' |
| license_number | Required (alphanumeric, min 6 chars) | Required (alphanumeric, min 6 chars) | Not required |
| org_registration_number | Not required | Not required | Required (alphanumeric, min 6 chars) |
| address | Required | Required | Required |
| city | Required | Required | Required |
| state | Required | Required | Required |
| pincode | Required — 6 digits, not starting with 0 (`^[1-9][0-9]{5}$`) | Same | Same |
| contact_number | Required — 10 digits, starting with 6-9 (`^[6-9][0-9]{9}$`) | Same | Same |
| lat/lng | Optional | Optional | Optional |

**Role → Allowed entity types:**
- Seller: pharmacy, hospital
- Buyer: ngo, hospital

**One-entity-per-user:**
- Before insert: check if `entities` table has any row for `user_id`
- If exists: return 409 with `error: "ENTITY_ALREADY_SUBMITTED"`
- Frontend: after submission, poll `/onboarding/status` to show current state card

**GET /api/onboarding/status**
- Returns: `{ approval_status, rejection_reason }` from linked entity
- If no entity submitted yet: returns `{ approval_status: null }`
- Frontend uses this to show:
  - `null` → show form
  - `pending` → "Awaiting admin approval"
  - `approved` → shouldn't happen (redirected to /dashboard)
  - `rejected` → show rejection reason + contact support link

---

### Admin Dashboard

**GET /api/admin/entities/pending**
- Returns entities where `approval_status = 'pending'`
- Join with users table to include: name, email, role
- Sort: oldest first (ascending created_at)
- Columns to show: entity_type, license_number/org_reg_number, city, state, contact_number, submission date, user name, user email, user role

**GET /api/admin/entities/all**
- Filter params: `?status=pending|approved|rejected`, `?entity_type=pharmacy|hospital|ngo`, `?city=...`
- Default: all entities, newest first

**POST /api/admin/entities/:id/approve**
- Effect: `entity.approval_status = 'approved'` AND `user.status = 'approved'`
- Both updates in same DB transaction
- Audit log: `ENTITY_APPROVED` with metadata `{ entity_id, user_id, admin_id }`
- Returns updated entity

**POST /api/admin/entities/:id/reject**
- Body: `{ rejection_reason: "..." }` — REQUIRED, min 10 chars
- Effect: `entity.approval_status = 'rejected'` AND `user.status = 'rejected'` AND `entity.rejection_reason = reason`
- Audit log: `ENTITY_REJECTED` with metadata `{ entity_id, user_id, admin_id, reason }`

**GET /api/admin/audit-logs**
- Pagination: 20 per page (`?page=1`)
- Filters: `?actor_id=`, `?action=`, `?from_date=`, `?to_date=`
- Sort: newest first
- Returns: `{ logs: [...], total, page, pages }`
- Each log: `{ id, actor_id, actor_name, action, target_type, target_id, metadata_json, timestamp }`

**Audit log metadata per action type:**

| Action | metadata_json contents |
|--------|------------------------|
| USER_REGISTERED | `{ user_id, role }` |
| ONBOARDING_SUBMITTED | `{ entity_id, entity_type }` |
| ENTITY_APPROVED | `{ entity_id, user_id }` |
| ENTITY_REJECTED | `{ entity_id, user_id, reason }` |

---

## Differentiators (Deferred to Future Phases)

- **Email verification** — important for trust; deferred to Phase 2+
- **Document upload** — license scan/OCR for automatic validation — Phase 3+
- **OAuth / social login** — not needed for B2B compliance portal
- **Bulk approve/reject** — useful at scale, Phase 2+
- **Admin analytics** — charts for approval rates, entity types — Phase 3+
- **Email notifications on approval/rejection** — Phase 2

---

## UX Expectations for Indian Medical B2B Context

- **Trust signals are critical** — "Verified" badge prominently once approved
- **Indian-specific terminology** — "Drug License Number" not "Business License"; "Registration Certificate" for NGOs
- **Pincode validation** — 6-digit Indian postal codes (100001 to 999999)
- **Phone format** — 10-digit mobile starting with 6/7/8/9; optionally show +91 prefix in UI
- **State dropdown** — Use standard Indian state names (28 states + 8 UTs)
- **Mobile-responsive forms** — many pharmacists/hospital staff use mobile for admin tasks
- **Clear rejection communication** — Tell entities exactly what document/information was wrong; don't use generic "rejected" messages

---

## API Response Format Best Practices

```json
Success (2xx):
{ "success": true, "data": { ... }, "message": "User registered successfully", "error": "" }

Error (4xx/5xx):
{ "success": false, "data": {}, "message": "Human-readable explanation", "error": "ERROR_CONSTANT" }
```

**Error constant examples:**
- `EMAIL_ALREADY_EXISTS` — 409
- `INVALID_CREDENTIALS` — 401
- `ENTITY_ALREADY_SUBMITTED` — 409
- `REJECTION_REASON_REQUIRED` — 400
- `ROLE_NOT_ALLOWED` — 403
- `TOKEN_EXPIRED` — 401
- `USER_REJECTED` — 403

**Never return:**
- Stack traces in production
- Internal DB errors (catch and translate)
- Password hash or JWT secret in response data
