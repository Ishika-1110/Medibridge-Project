# Plan 02: Auth API Routes

**Wave:** 1
**Requirements Addressed:** AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, AUTH-07, API-01, API-02
**Files Modified:**
- `medibridge-backend/app/routes/auth.py`
- `medibridge-backend/app/utils/response_helper.py`
- `medibridge-backend/app/models/token_blocklist.py`
- `medibridge-backend/app/__init__.py`

<objective>
Implement the authentication Blueprint with register, login, refresh, logout, and /me endpoints. Set up the standardized response helper and JWT blocklist.
</objective>

<tasks>
  <task>
    <read_first>
      - `.planning/research/ARCHITECTURE.md`
    </read_first>
    <action>
      Create `app/utils/response_helper.py` with `success_response` and `error_response` functions returning the standard JSON format. Integrate this into the app.
    </action>
    <acceptance_criteria>
      - `app/utils/response_helper.py` exists
      - Responses contain `success`, `data`, `message`, and `error` keys
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `.planning/research/STACK.md`
    </read_first>
    <action>
      Create `app/models/token_blocklist.py` to store revoked JWT IDs (JTI). Register the `@jwt.token_in_blocklist_loader` callback in `app/__init__.py`.
    </action>
    <acceptance_criteria>
      - `app/models/token_blocklist.py` has `jti` column
      - `app/__init__.py` successfully checks blocklist before allowing token use
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/models/users.py`
    </read_first>
    <action>
      Implement `POST /api/auth/register` in `app/routes/auth.py`. Validate input (role: seller/buyer), hash password with bcrypt, create user with status='pending'. Return success message.
    </action>
    <acceptance_criteria>
      - Endpoint returns 201 on success
      - Returns 409 if email already exists
      - Admin role registration is blocked
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/routes/auth.py`
    </read_first>
    <action>
      Implement `POST /api/auth/login` in `app/routes/auth.py`. Validate credentials, check if user status='rejected' (return 403). Return JWT access + refresh tokens and user profile on success.
    </action>
    <acceptance_criteria>
      - Endpoint returns `access_token`, `refresh_token`, and `user` object
      - Returns 401 on invalid credentials
      - Returns 403 on rejected status
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/routes/auth.py`
    </read_first>
    <action>
      Implement `POST /api/auth/refresh` and `POST /api/auth/logout`. Refresh issues new access token. Logout adds JTI to `token_blocklist`.
    </action>
    <acceptance_criteria>
      - `POST /refresh` requires refresh token and returns new access token
      - `POST /logout` adds JTI to DB and returns success
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `app/routes/auth.py`
    </read_first>
    <action>
      Implement `GET /api/auth/me`. Return the current user's profile based on the JWT identity.
    </action>
    <acceptance_criteria>
      - Returns 200 with user data (id, name, email, role, status)
      - Returns 401 if token is expired or missing
    </acceptance_criteria>
  </task>
</tasks>

<verification_criteria>
1. Use `curl` or Postman to register a seller/buyer
2. Login and verify JWT token tokens are returned
3. Use the access token to call `/api/auth/me`
4. Logout and verify the refresh token is no longer usable
</verification_criteria>

<must_haves>
- [ ] Bcrypt password hashing
- [ ] JWT access/refresh token pattern
- [ ] JTI blocklist for logout
- [ ] Standardized response format
</must_haves>
