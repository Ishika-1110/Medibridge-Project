# Plan 06: React Setup + AuthContext + Axios + ProtectedRoute

**Wave:** 3
**Requirements Addressed:** FE-09, FE-10, FE-11
**Files Modified:**
- `medibridge-frontend/src/api/axios.js`
- `medibridge-frontend/src/context/AuthContext.jsx`
- `medibridge-frontend/src/components/ProtectedRoute.jsx`
- `medibridge-frontend/package.json`

<objective>
Initialize the React frontend using Vite, set up the Axios instance with interceptors for JWT handling/refresh, and build the AuthContext and ProtectedRoute for role-based navigation.
</objective>

<tasks>
  <task>
    <read_first>
      - `.planning/research/STACK.md`
    </read_first>
    <action>
      Initialize the React project with Vite, install dependencies (axios, react-router-dom, tailwindcss). Configure Tailwind CSS v3.
    </action>
    <acceptance_criteria>
      - `medibridge-frontend/package.json` exists with required packages
      - `medibridge-frontend/tailwind.config.js` is present
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `.planning/research/ARCHITECTURE.md`
    </read_first>
    <action>
      Create `src/api/axios.js`. Configure the basic instance and add request/response interceptors to attach tokens and handle 401 refresh logic with a `_retry` flag.
    </action>
    <acceptance_criteria>
      - `axios.js` exists
      - `interceptors.request` attaches `Authorization` header
      - `interceptors.response` handles token refresh on 401
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `src/api/axios.js`
    </read_first>
    <action>
      Create `src/context/AuthContext.jsx`. Implement `login`, `logout`, and status updates. Initialize state from `localStorage` using a lazy initializer.
    </action>
    <acceptance_criteria>
      - `AuthContext.jsx` provides `user`, `login`, and `logout`
      - `localStorage` is used for persistence
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `src/context/AuthContext.jsx`
    </read_first>
    <action>
      Implement `src/components/ProtectedRoute.jsx`. Handle redirects based on: authenticated (yes/no), role (admin/seller/buyer), and status (pending/approved/rejected).
    </action>
    <acceptance_criteria>
      - `ProtectedRoute.jsx` exists
      - Redirects to `/login` if not authenticated
      - Redirects based on status/role according to PRD rules
    </acceptance_criteria>
  </task>
</tasks>

<verification_criteria>
1. Check `localStorage` after "logging in" (manually mocked) — tokens and user data saved
2. Navigate to a protected URL — verify redirect to `/login`
3. Check `axios.js` for 401 interceptor loop prevention
</verification_criteria>

<must_haves>
- [ ] Lazy initialization of state
- [ ] Silent refresh in Axios
- [ ] Role+Status routing logic
</must_haves>
