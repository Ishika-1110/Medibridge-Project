# Pitfalls Research — MediBridge Phase 1

## JWT & Authentication Pitfalls

### Pitfall 1: Infinite Refresh Loop in Axios Interceptor
- **Warning sign:** Browser tab freezes or network tab shows endless `/api/auth/refresh` calls
- **Prevention:** Add `_retry` flag to original request config before retrying. If `_retry` is already true, reject immediately.
  ```javascript
  if (error.response?.status === 401 && !original._retry) {
    original._retry = true;
    // attempt refresh...
  }
  ```
- **Phase:** Phase 1

### Pitfall 2: Not Checking User Status After Token Validation
- **Warning sign:** Rejected/pending users can access protected endpoints if they have a valid token
- **Prevention:** In `role_required` decorator, always load user from DB and check `user.status`. Don't rely on JWT payload for status — it's stale after admin approves/rejects.
  ```python
  user = User.query.get(get_jwt_identity())
  if user.status == 'rejected':
      return error_response('USER_REJECTED', 'Your account has been rejected', 403)
  ```
- **Phase:** Phase 1

### Pitfall 3: JWT Secret in Source Code
- **Warning sign:** `JWT_SECRET_KEY = "mysecretkey"` hardcoded in config.py
- **Prevention:** Always `os.environ.get('JWT_SECRET_KEY')`. Raise an error if not set. Add SECRET_KEY rotation plan for production.
- **Phase:** Phase 1

### Pitfall 4: Not Blocklisting Refresh Token on Logout
- **Warning sign:** User "logs out" but refresh token still works for 14 days
- **Prevention:** Store JTI (not the full token) in `token_blocklist` DB table. Check on every request via `@jwt.token_in_blocklist_loader`.
  ```python
  # Store JTI from the REFRESH token specifically
  jti = get_jwt()['jti']
  db.session.add(TokenBlocklist(jti=jti))
  ```
- **Phase:** Phase 1

### Pitfall 5: Access Token as Only Guard (No DB Lookup)
- **Warning sign:** Admin approves a user, but user still sees "pending" screen because their token hasn't expired
- **Prevention:** On sensitive state changes, either (a) keep access tokens short-lived (30 min max), or (b) always validate user status from DB in the decorator, not just from JWT claims.
- **Phase:** Phase 1

---

## SQLAlchemy + MySQL Pitfalls

### Pitfall 1: Using Legacy SQLAlchemy Query Style
- **Warning sign:** `User.query.filter_by(...)` — works but deprecated in SQLAlchemy 2.0
- **Prevention:** Use `db.session.execute(select(User).where(User.email == email)).scalar_one_or_none()`
- **Phase:** Phase 1

### Pitfall 2: DECIMAL Precision Loss for lat/lng
- **Warning sign:** lat/lng stored as FLOAT loses precision after 6th decimal place
- **Prevention:** Use `db.Column(Numeric(10, 7))` — maps to MySQL `DECIMAL(10,7)`, keeps 7 decimal places of precision (accurate to ~1cm)
- **Phase:** Phase 1

### Pitfall 3: ENUM Changes Not Detected by Alembic
- **Warning sign:** Added a new value to an ENUM column, ran `flask db migrate`, got empty migration file
- **Prevention:** Always manually inspect auto-generated migration files. ENUM changes require explicit `sa.Enum(...)` with new values in migration. Test migrations on a copy of prod DB before applying.
- **Phase:** Phase 1

### Pitfall 4: Missing Index on Foreign Keys
- **Warning sign:** Admin dashboard loads slowly when querying pending entities (full table scan on `entities.user_id`)
- **Prevention:** Add `index=True` to FK columns:
  ```python
  user_id = db.Column(db.Integer, db.ForeignKey('users.id'), index=True)
  actor_id = db.Column(db.Integer, db.ForeignKey('users.id'), index=True)
  ```
- **Phase:** Phase 1

### Pitfall 5: Not Using Transactions for Related Updates
- **Warning sign:** Entity `approval_status` updated to 'approved' but `user.status` not updated (exception mid-way)
- **Prevention:** Update both entity and user in the same transaction. Use `db.session.commit()` once after both updates. Wrap in try/except to rollback if either fails.
- **Phase:** Phase 1

---

## Flask RBAC Pitfalls

### Pitfall 1: Decorator Order Matters
- **Warning sign:** `@jwt_required()` and `@role_required` in wrong order causes decorator to not fire
- **Prevention:** The innermost decorator runs first. For custom `role_required` that internally calls `verify_jwt_in_request()`, you don't need both — just apply `@role_required('admin')`.
- **Phase:** Phase 1

### Pitfall 2: Admin Route Accessible to Seller/Buyer with Valid Token
- **Warning sign:** Security audit finds admin endpoints accept any valid JWT, not just admin tokens
- **Prevention:** Every `/api/admin/*` route MUST have `@role_required('admin')`. Add this to a checklist before shipping.
- **Phase:** Phase 1

### Pitfall 3: Missing Status Check on Onboarding Routes
- **Warning sign:** An approved seller can re-submit onboarding (overwriting their entity)
- **Prevention:** In `/api/onboarding/submit`, check: (1) entity already exists? → 409, (2) user status? Both checks needed.
- **Phase:** Phase 1

---

## React Auth State Pitfalls

### Pitfall 1: AuthContext Not Initialized from localStorage on Page Refresh
- **Warning sign:** User refreshes browser, gets logged out even though tokens are in localStorage
- **Prevention:** Initialize AuthContext state from localStorage using lazy initializer:
  ```javascript
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });
  ```
- **Phase:** Phase 1

### Pitfall 2: Redirect Loops in ProtectedRoute
- **Warning sign:** Browser tab shows endless redirect loop, URL bouncing between `/login` and `/onboarding`
- **Prevention:** Map every role+status combination to exactly one destination. Never let a route redirect to itself.
- **Phase:** Phase 1

### Pitfall 3: Stale User Status in AuthContext
- **Warning sign:** Admin approves user, but user presses refresh and still sees pending screen
- **Prevention:** After login and on app load, call `GET /api/auth/me` to get fresh status and update AuthContext. Don't rely solely on the status stored in localStorage.
- **Phase:** Phase 1

### Pitfall 4: Not Clearing Auth State on 401 from /api/auth/me
- **Warning sign:** User's token expires, but app doesn't detect it until they try to do something
- **Prevention:** In app initialization, call `/api/auth/me`. If 401, call `logout()` to clear state.
- **Phase:** Phase 1

---

## Multi-Role Approval Workflow Pitfalls

### Pitfall 1: No Admin Seed Mechanism
- **Warning sign:** App deployed but no way to create the first admin user (register endpoint only creates seller/buyer)
- **Prevention:** Create an admin seeder script (`flask seed-admin`) or a management command. Never expose admin role in the registration API.
- **Phase:** Phase 1

### Pitfall 2: Duplicate Onboarding Submissions
- **Warning sign:** Seller submits twice (browser back button), creating 2 entity records
- **Prevention:** Check for existing entity BEFORE insert. Consider adding `UNIQUE(user_id)` constraint on entities table as a DB-level safeguard.
- **Phase:** Phase 1

### Pitfall 3: users.status and entities.approval_status Out of Sync
- **Warning sign:** Entity is 'approved' but user.status is still 'pending', causing access issues
- **Prevention:** Always update BOTH in the same transaction in approve/reject routes. Audit log after both updates confirm.
- **Phase:** Phase 1

### Pitfall 4: Rejected Users Can Still Resubmit Onboarding
- **Warning sign:** A rejected user navigates to /onboarding URL and submits a new application
- **Prevention:** Frontend ProtectedRoute redirects rejected users to /rejected page. Backend onboarding route checks `user.status != 'rejected'` before allowing submission.
- **Phase:** Phase 1

---

## Security Pitfalls

### Pitfall 1: CORS Wildcard
- **Warning sign:** `CORS(app)` with no origins restriction — any domain can call your API
- **Prevention:** `CORS(app, resources={r"/api/*": {"origins": "http://localhost:3000"}})`. In production, use the actual deployed frontend domain.
- **Phase:** Phase 1

### Pitfall 2: bcrypt Cost Factor Too Low
- **Warning sign:** Passwords hash in <50ms — easily brute-forced
- **Prevention:** Use `bcrypt.generate_password_hash(password, rounds=12)` — 12 rounds is 2025 standard. Test on your hardware; should take 100-300ms.
- **Phase:** Phase 1

### Pitfall 3: Returning Sensitive Fields in API Response
- **Warning sign:** `password_hash`, `JWT_SECRET_KEY`, or internal DB IDs exposed in API responses
- **Prevention:** Explicitly select fields to return in every response — never return the full SQLAlchemy model object. Use `to_dict()` methods that whitelist safe fields.
- **Phase:** Phase 1

### Pitfall 4: SQL Injection via f-string Queries
- **Warning sign:** `db.session.execute(f"SELECT * FROM users WHERE email = '{email}'")` — classic injection
- **Prevention:** Always use SQLAlchemy ORM or parameterized queries. Never interpolate user input into SQL strings.
- **Phase:** Phase 1

### Pitfall 5: Audit Log Not Written on Every Action
- **Warning sign:** Admin approves/rejects without any audit trail — compliance violation
- **Prevention:** Create a checklist of every action that requires logging. Test by checking audit_logs after each route call in integration tests.
- **Phase:** Phase 1
