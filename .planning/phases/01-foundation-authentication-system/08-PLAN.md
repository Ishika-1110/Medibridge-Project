# Plan 08: Admin Dashboard + Navbar + Landing page

**Wave:** 3
**Requirements Addressed:** FE-06, FE-07, FE-08
**Files Modified:**
- `medibridge-frontend/src/pages/AdminDashboard.jsx`
- `medibridge-frontend/src/components/Navbar.jsx`
- `medibridge-frontend/src/components/RejectModal.jsx`
- `medibridge-frontend/src/pages/Dashboard.jsx`

<objective>
Implement the admin-facing features (tabs for pending, all, and audit logs) and the universal navigation bar. Build the rejection dialog for admins.
</objective>

<tasks>
  <task>
    <read_first>
      - `src/App.jsx`
    </read_first>
    <action>
      Implement `Navbar.jsx`. Show "Login"/"Register" if not authenticated. Show "Logout" and context links (e.g., "Admin Dash") if authenticated. Integrate into a shared layout.
    </action>
    <acceptance_criteria>
      - Navbar is consistent across all pages
      - Logout clears AuthContext and redirection to `/login`
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `src/pages/AdminDashboard.jsx`
    </read_first>
    <action>
      Implement `AdminDashboard.jsx` with three tabs: "Pending Approval", "All Entities", and "Audit Logs". Use Tailwind for clean tab design.
    </action>
    <acceptance_criteria>
      - Tabs switch views without reloading the page
      - Data for each tab is fetched from respective `/api/admin` endpoints
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `src/pages/AdminDashboard.jsx`
    </read_first>
    <action>
      Build the "Pending Approval" card list. Add "Approve" (with direct call) and "Reject" (opening a modal) buttons. Implement `RejectModal.jsx`.
    </action>
    <acceptance_criteria>
      - Approve button calls `/api/admin/entities/:id/approve`
      - RejectModal requires a reason before submitting
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `src/pages/AdminDashboard.jsx`
    </read_first>
    <action>
      Implement simple filtering (by status, entity type) in "All Entities" and a paginated table for "Audit Logs".
    </action>
    <acceptance_criteria>
      - Filtering updates the list
      - Audit logs show timestamp, actor, and action
    </acceptance_criteria>
  </task>

  <task>
    <read_first>
      - `src/pages/AdminDashboard.jsx`
    </read_first>
    <action>
      Create a basic `Dashboard.jsx` (for approved sellers/buyers) to show a simple welcome message for Phase 1.
    </action>
    <acceptance_criteria>
      - Approved users can see their dashboard
    </acceptance_criteria>
  </task>
</tasks>

<verification_criteria>
1. Login as Admin — should see the three tabs
2. Click "Approve" on a pending item — verify status change
3. Click "Reject" — verify modal opens and requirement for a reason
</verification_criteria>

<must_haves>
- [ ] Admin-only access to dashboard
- [ ] Clean, informative card design for pending items
- [ ] Working rejection modal with reason validation
</must_haves>
