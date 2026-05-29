# Plan 07: Login + Register + Onboarding + Rejected pages

**Wave:** 3
**Requirements Addressed:** FE-01, FE-02, FE-03, FE-04, FE-05, FE-08
**Files Modified:**
- `medibridge-frontend/src/pages/Landing.jsx`
- `medibridge-frontend/src/pages/Login.jsx`
- `medibridge-frontend/src/pages/Register.jsx`
- `medibridge-frontend/src/pages/Onboarding.jsx`
- `medibridge-frontend/src/pages/Rejected.jsx`
- `medibridge-frontend/src/App.jsx`

<objective>
Implement the primary user-facing pages including registration, login, and the multi-role onboarding form. Handle conditional status displays.
</objective>

<tasks>
  <task>
    <read_first>
      - `src/App.jsx`
    </read_first>
    <action>
      Configure routing in `App.jsx` with `react-router-dom`. Wrap routes with `AuthProvider` and `ProtectedRoute` as needed. Implement `Landing.jsx` as the home page.
    </action>
    <acceptance_criteria>
      - `App.jsx` shows basic routes
      - `Landing.jsx` exists and is accessible
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `src/context/AuthContext.jsx`
    </read_first>
    <action>
      Implement `Login.jsx` and `Register.jsx`. Use `AuthContext.login` on success. Handle form validation (email, password matching) on the frontend.
    </action>
    <acceptance_criteria>
      - Login works end-to-end with the backend
      - Register correctly sets role ('seller'/'buyer')
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `src/pages/Login.jsx`
    </read_first>
    <action>
      Implement `Onboarding.jsx`. Create a dynamic form that changes fields based on role (pharmacy license vs. NGO reg). Handle submission and poll `/status` to show the "Awaiting Approval" card.
    </action>
    <acceptance_criteria>
      - Form fields match PRD requirements
      - Pincode/phone validation on the frontend
      - "Submission successful" status card shown
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `src/pages/Onboarding.jsx`
    </read_first>
    <action>
      Implement `Rejected.jsx`. Retrieve the rejection reason from `AuthContext` or a separate API call and show it to the user with a support email.
    </action>
    <acceptance_criteria>
      - Reason is clearly displayed
      - Support contact link is provided
    </acceptance_criteria>
  </task>
</tasks>

<verification_criteria>
1. Register a new buyer account — should redirect to `/login`
2. Login — should redirect to `/onboarding`
3. Submit onboarding form — check data in backend DB
</verification_criteria>

<must_haves>
- [ ] Error messages displayed from backend
- [ ] Dynamic form based on user role
- [ ] Loading states on submit
</must_haves>
