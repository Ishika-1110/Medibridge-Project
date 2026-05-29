# Architecture Research — MediBridge

## System Components

- **React SPA** — User interface, client-side routing, form handling, auth state. Talks to Flask API via Axios.
- **Flask REST API** — Business logic, JWT auth, role/status enforcement, database access via SQLAlchemy.
- **MySQL Database** — Relational storage for users, entities, audit_logs. Enforces FK constraints.
- **JWT (flask-jwt-extended)** — Stateless auth: access tokens (short-lived) + refresh tokens (long-lived) with JTI blocklist for logout.

---

## Backend Architecture

### Flask App Factory Pattern
```python
# app/__init__.py
def create_app(config_name='default'):
    app = Flask(__name__)
    app.config.from_object(config[config_name])
    
    db.init_app(app)
    jwt.init_app(app)
    bcrypt.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": app.config['FRONTEND_URL']}})
    migrate.init_app(app, db)
    
    # JWT blocklist callback
    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(jwt_header, jwt_payload):
        from .models.token_blocklist import TokenBlocklist
        jti = jwt_payload['jti']
        return TokenBlocklist.query.filter_by(jti=jti).first() is not None
    
    from .routes.auth import auth_bp
    from .routes.onboarding import onboarding_bp
    from .routes.admin import admin_bp
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(onboarding_bp, url_prefix='/api/onboarding')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    
    return app
```

### Blueprint Structure

- **`auth_bp`** (`/api/auth`) — register, login, refresh, logout, /me
- **`onboarding_bp`** (`/api/onboarding`) — submit entity form, get status
- **`admin_bp`** (`/api/admin`) — pending list, all entities, approve, reject, audit logs

### Middleware / Decorator Pattern

```python
# app/middleware/decorators.py
from functools import wraps
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from flask import jsonify
from ..models.users import User

def role_required(*roles):
    """Combines jwt_required + role check in one decorator."""
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            user = User.query.get(user_id)
            if not user or user.role not in roles:
                return jsonify({"success": False, "error": "Forbidden", "message": "Insufficient role"}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator

def approved_required(fn):
    """Ensures user is jwt_valid AND has status='approved'."""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        if not user or user.status != 'approved':
            return jsonify({"success": False, "error": "Not approved", "message": "Account not yet approved"}), 403
        return fn(*args, **kwargs)
    return wrapper
```

**Usage:**
```python
@admin_bp.route('/entities/pending', methods=['GET'])
@role_required('admin')
def get_pending_entities():
    ...

@onboarding_bp.route('/submit', methods=['POST'])
@role_required('seller', 'buyer')
def submit_onboarding():
    ...
```

### Response Helper Pattern

```python
# app/utils/response_helper.py
from flask import jsonify

def success_response(data=None, message="", status_code=200):
    return jsonify({
        "success": True,
        "data": data or {},
        "message": message,
        "error": ""
    }), status_code

def error_response(error="", message="", status_code=400):
    return jsonify({
        "success": False,
        "data": {},
        "message": message,
        "error": error
    }), status_code
```

### Audit Logging Pattern

```python
# app/utils/audit_logger.py
from ..models.audit_logs import AuditLog
from .. import db

def log_action(actor_id, action, target_type, target_id, metadata=None):
    """Writes synchronously — call after successful mutation."""
    log = AuditLog(
        actor_id=actor_id,
        action=action,           # e.g. 'ENTITY_APPROVED'
        target_type=target_type, # e.g. 'entity'
        target_id=target_id,
        metadata_json=metadata   # dict, stored as JSON
    )
    db.session.add(log)
    db.session.commit()
```

**Call pattern** — always log AFTER the primary action commits:
```python
# In admin approve route:
entity.approval_status = 'approved'
user.status = 'approved'
db.session.commit()
log_action(admin_id, 'ENTITY_APPROVED', 'entity', entity.id, 
           {"admin_email": admin_email})
```

---

## Frontend Architecture

### Route Structure

| Route | Auth Required | Role | Status | Redirect if fails |
|-------|--------------|------|--------|-------------------|
| `/` | No | Any | Any | — |
| `/login` | No | Any | Any | → `/dashboard` if logged in |
| `/register` | No | Any | Any | → `/dashboard` if logged in |
| `/onboarding` | Yes | seller/buyer | pending | → `/login` if not auth |
| `/rejected` | Yes | seller/buyer | rejected | → `/login` if not auth |
| `/dashboard` | Yes | seller/buyer | approved | → `/onboarding` if pending |
| `/admin/dashboard` | Yes | admin | any | → `/login` if not auth |

### ProtectedRoute Component Logic

```jsx
// src/components/ProtectedRoute.jsx
function ProtectedRoute({ children, allowedRoles, requiredStatus }) {
  const { user } = useAuth();
  
  if (!user) return <Navigate to="/login" replace />;
  
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }
  
  if (requiredStatus && user.status !== requiredStatus) {
    // Route requiredStatus-based redirects
    if (user.status === 'rejected') return <Navigate to="/rejected" replace />;
    if (user.status === 'pending') return <Navigate to="/onboarding" replace />;
    if (user.status === 'approved') return <Navigate to="/dashboard" replace />;
  }
  
  return children;
}
```

### Auth Context Shape

```javascript
// What lives in AuthContext:
{
  user: {
    id: number,
    name: string,
    email: string,
    role: 'admin' | 'seller' | 'buyer',
    status: 'pending' | 'approved' | 'rejected'
  },
  login: (userData, tokens) => void,   // sets localStorage + state
  logout: () => void,                   // clears localStorage + state
  updateStatus: (newStatus) => void     // after polling onboarding status
}
```

**localStorage keys:**
- `access_token` — JWT access token
- `refresh_token` — JWT refresh token
- `user` — JSON stringified user object

### API Layer Organization

```
src/api/
  axios.js         — Axios instance + interceptors (token attach + refresh)
  auth.js          — register(), login(), logout(), refreshToken(), getMe()
  onboarding.js    — submitOnboarding(), getStatus()
  admin.js         — getPending(), getAll(), approve(), reject(), getAuditLogs()
```

---

## Data Flow

### Registration → Onboarding → Approval

```
1. User registers (POST /api/auth/register)
   → user created with status='pending'
   → frontend receives success, redirects to /login

2. User logs in (POST /api/auth/login)
   → receives access_token + refresh_token + {role, status}
   → AuthContext stores user + tokens
   → ProtectedRoute sees status='pending' → redirects to /onboarding

3. User submits onboarding (POST /api/onboarding/submit)
   → entity record created with approval_status='pending'
   → POST /onboarding/status → shows "Awaiting approval" screen

4. Admin logs in at /admin/dashboard
   → GET /api/admin/entities/pending → sees entity in queue
   → Clicks Approve → POST /api/admin/entities/:id/approve
   → entity.approval_status = 'approved', user.status = 'approved'
   → audit_log entry written

5. Next time seller/buyer logs in:
   → status='approved' → ProtectedRoute allows /dashboard
```

### JWT Token Flow

```
Access token: 30 min lifetime
Refresh token: 14 days lifetime

On 401 from API:
  1. Axios interceptor catches 401
  2. POSTs refresh token to /api/auth/refresh
  3. Receives new access token
  4. Retries original request
  5. If refresh also fails → clear localStorage, redirect to /login

On logout:
  1. POST /api/auth/logout (sends refresh token)
  2. Backend adds JTI to blocklist
  3. Frontend clears localStorage + AuthContext
```

---

## Build Order (Phase 1)

1. **Project scaffolding** — Flask app factory, Vite React app, MySQL connection, .env files
2. **Database models** — User, Entity, AuditLog, TokenBlocklist — then `flask db migrate && flask db upgrade`
3. **Response helper + audit logger utils**
4. **Auth routes** — register, login, refresh, logout, /me — with role_required decorator
5. **Onboarding routes** — submit, status
6. **Admin routes** — pending, all, approve, reject, audit-logs
7. **Axios instance + AuthContext + ProtectedRoute** (frontend foundation)
8. **Login + Register pages**
9. **Onboarding page** (dynamic form)
10. **Admin dashboard** (tabs: pending/all/audit)
11. **Landing page + Navbar + Rejected page**

---

## Key Architecture Decisions

1. **Unified `users` table for all roles** — role column differentiates admin/seller/buyer; simplifies auth code at cost of some schema flexibility
2. **Status lives on BOTH `users` AND `entities`** — `users.status` gates login behavior; `entities.approval_status` tracks the admin workflow separately; keep them in sync on approve/reject
3. **Synchronous audit logging** — log after commit; acceptable for Phase 1 volume; use background tasks in future if high traffic
4. **ProtectedRoute checks role AND status** — frontend gate for UX; backend decorators are the security gate; both must be implemented
5. **One entity per user enforced at DB level** — CHECK at route level (query before insert) and optionally add unique constraint on `entities.user_id`
