# Stack Research — MediBridge

## Backend (Flask + Python)

### Recommended Versions (2025/2026)
- **Python:** 3.12+
- **Flask:** 3.1.x
- **Flask-RESTful:** 0.3.10
- **Flask-JWT-Extended:** 4.7.x
- **Flask-CORS:** 5.0.x
- **Flask-Migrate:** 4.1.x (wraps Alembic)
- **Flask-Bcrypt:** 1.0.1
- **SQLAlchemy:** 2.0.x (major rewrite — use new 2.0 style queries)
- **mysqlclient:** 2.2.x — preferred over PyMySQL for performance (C extension); fallback to `PyMySQL` if mysqlclient install fails on some systems
- **python-dotenv:** 1.0.x — for .env loading

### App Factory Pattern
```python
# app/__init__.py
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from flask_migrate import Migrate
from flask_bcrypt import Bcrypt

db = SQLAlchemy()
jwt = JWTManager()
migrate = Migrate()
bcrypt = Bcrypt()

def create_app(config_name='default'):
    app = Flask(__name__)
    app.config.from_object(config[config_name])

    db.init_app(app)
    jwt.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": app.config['FRONTEND_URL']}})
    migrate.init_app(app, db)
    bcrypt.init_app(app)

    from .routes.auth import auth_bp
    from .routes.onboarding import onboarding_bp
    from .routes.admin import admin_bp
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(onboarding_bp, url_prefix='/api/onboarding')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')

    return app
```

### Blueprint Organization
Each route file registers a Blueprint. Blueprints are registered in `create_app` with url_prefix. Keep route files thin — business logic in service functions or model methods.

### JWT Configuration Best Practices
```python
# config.py
JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY')  # NEVER hardcode
JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=30)
JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=14)
JWT_BLACKLIST_ENABLED = True
JWT_BLACKLIST_TOKEN_CHECKS = ['access', 'refresh']
```

**Blocklist pattern:** Store revoked JTIs (JWT IDs) in DB table or Redis. Register `@jwt.token_in_blocklist_loader` callback.

### SQLAlchemy 2.0 Migration Notes
- Use `db.session.execute(select(Model))` style, not legacy `Model.query`
- DECIMAL columns: use `Numeric(10, 7)` for lat/lng precision
- ENUM columns: use `SQLAlchemy.Enum('val1','val2')` with `native_enum=True` for MySQL

---

## Database (MySQL + SQLAlchemy)

### Connection String
```
mysql+mysqlclient://user:password@localhost:3306/medibridge_db
```
or with PyMySQL:
```
mysql+pymysql://user:password@localhost:3306/medibridge_db
```

### Migration Approach
```bash
flask db init      # once
flask db migrate -m "initial schema"
flask db upgrade
```
Always review auto-generated migration files before applying — Alembic misses ENUM changes.

### Model Best Practices
- Declare `__tablename__` explicitly
- Use `server_default` for CreatedAt columns (DB-level default, not Python-level)
- Index FK columns (user_id on entities, actor_id on audit_logs)
- ENUM types: define once as Python Enum or re-use SQLAlchemy `Enum()`

---

## Frontend (React)

### Recommended Versions
- **React:** 18.x (stable) or 19.x
- **Vite:** 6.x — preferred over Create React App (CRA is deprecated)
- **React Router:** v6.x (Data Router APIs optional for Phase 1)
- **Axios:** 1.7.x
- **Tailwind CSS:** 3.4.x (v4 is available but has breaking changes — use v3 for stability)

### Project Setup
```bash
npm create vite@latest medibridge-frontend -- --template react
cd medibridge-frontend
npm install react-router-dom axios
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### Axios Instance + JWT Interceptor
```javascript
// src/api/axios.js
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refreshToken = localStorage.getItem('refresh_token');
        const { data } = await axios.post('/api/auth/refresh', {}, {
          headers: { Authorization: `Bearer ${refreshToken}` }
        });
        localStorage.setItem('access_token', data.data.access_token);
        original.headers.Authorization = `Bearer ${data.data.access_token}`;
        return api(original);
      } catch {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
```

### React Context for Auth State
```javascript
// src/context/AuthContext.jsx
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });

  const login = (userData, tokens) => {
    localStorage.setItem('access_token', tokens.access_token);
    localStorage.setItem('refresh_token', tokens.refresh_token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
```

---

## What NOT To Do

1. **Don't use `Model.query` (SQLAlchemy legacy)** — breaks with 2.0; use `db.session.execute(select(Model))`
2. **Don't set `JWT_SECRET_KEY` in code** — always load from environment; rotate periodically
3. **Don't use CORS wildcard `*`** — specify exact frontend origin in `origins` config
4. **Don't store password in any field other than `password_hash`** — never log passwords, never return in API response
5. **Don't use Create React App (CRA)** — it's deprecated; use Vite
6. **Don't use Tailwind CSS v4 without verifying compatibility** — v4 has breaking config changes; stick to v3.4.x
7. **Don't skip `_retry` flag in Axios interceptor** — causes infinite refresh loops on persistent 401s
8. **Don't use `timedelta` defaults in models for `created_at`** — use `server_default=func.now()` to let MySQL handle it
9. **Don't forget ENUM migration gotcha** — Alembic doesn't detect ENUM changes; handle manually if adding values
10. **Don't mix `flask run` and `python run.py` patterns** — pick one and use `FLASK_APP` env var consistently
