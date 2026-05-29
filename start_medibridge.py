import os
import shutil
import subprocess
import sys
import time
import json
import secrets
from pathlib import Path


ROOT = Path(__file__).resolve().parent
BACKEND_DIR = ROOT / "medibridge-backend"
FRONTEND_DIR = ROOT / "medibridge-frontend"
IS_WINDOWS = os.name == "nt"
PORTABLE_DB_URL = "sqlite:///medibridge_db.sqlite3"


def _print(msg):
    print(msg, flush=True)


def _fail(msg, code=1):
    _print(f"\n[ERROR] {msg}")
    sys.exit(code)


def _run(cmd, cwd=None, env=None):
    _print(f"\n[RUN] {' '.join(cmd)}")
    proc = subprocess.run(cmd, cwd=cwd, env=env)
    if proc.returncode != 0:
        raise RuntimeError(f"Command failed ({proc.returncode}): {' '.join(cmd)}")


def _which(name):
    return shutil.which(name)


def _read_env_file(path: Path):
    data = {}
    if not path.exists():
        return data
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        data[key.strip()] = value.strip()
    return data


def ensure_paths():
    if not BACKEND_DIR.exists():
        _fail(f"Backend folder not found: {BACKEND_DIR}")
    if not FRONTEND_DIR.exists():
        _fail(f"Frontend folder not found: {FRONTEND_DIR}")


def ensure_backend_env_file():
    env_path = BACKEND_DIR / ".env"
    if not env_path.exists():
        admin_password = "admin123"
        template = (
            "FLASK_APP=run.py\n"
            "FLASK_DEBUG=1\n"
            f"SECRET_KEY={secrets.token_hex(24)}\n"
            f"JWT_SECRET_KEY={secrets.token_hex(32)}\n"
            f"DEV_DATABASE_URL={PORTABLE_DB_URL}\n"
            "FRONTEND_URL=http://localhost:5173,http://localhost:3000\n"
            "RAZORPAY_KEY_ID=rzp_test_your_key_id\n"
            "RAZORPAY_KEY_SECRET=your_secret_here\n"
            "LOGISTICS_BASE_CHARGE=50.00\n"
            "LOGISTICS_FREE_ABOVE=500.00\n"
            "ADMIN_EMAIL=admin@medibridge.com\n"
            f"ADMIN_PASSWORD={admin_password}\n"
            "ADMIN_NAME=System Admin\n"
        )
        env_path.write_text(template, encoding="utf-8")
        _print(f"[SETUP] Created backend .env at {env_path}")
        _print("[SETUP] Default admin credentials: admin@medibridge.com / admin123")

    env_data = _read_env_file(env_path)
    required_defaults = {
        "FLASK_APP": "run.py",
        "FLASK_DEBUG": "1",
        "SECRET_KEY": secrets.token_hex(24),
        "JWT_SECRET_KEY": secrets.token_hex(32),
        "DEV_DATABASE_URL": PORTABLE_DB_URL,
        "FRONTEND_URL": "http://localhost:5173,http://localhost:3000",
        "ADMIN_EMAIL": "admin@medibridge.com",
        "ADMIN_PASSWORD": "admin123",
        "ADMIN_NAME": "System Admin",
    }
    missing_keys = [k for k in required_defaults if not env_data.get(k)]
    if missing_keys:
        with env_path.open("a", encoding="utf-8") as f:
            f.write("\n# Added automatically by launcher\n")
            for k in missing_keys:
                f.write(f"{k}={required_defaults[k]}\n")
                env_data[k] = required_defaults[k]
        _print(f"[SETUP] Added missing backend .env keys: {', '.join(missing_keys)}")

    return env_data


def build_backend_env(env_data):
    env = os.environ.copy()
    env["FLASK_APP"] = env_data.get("FLASK_APP", "run.py")
    env["FLASK_DEBUG"] = env_data.get("FLASK_DEBUG", "1")
    env.setdefault("FLASK_CONFIG", "default")

    db_mode = os.environ.get("MEDIBRIDGE_DB_MODE", "portable").strip().lower()
    if db_mode != "existing":
        # Portable default so shared projects run on any machine.
        env["DEV_DATABASE_URL"] = PORTABLE_DB_URL
    elif env_data.get("DEV_DATABASE_URL"):
        env["DEV_DATABASE_URL"] = env_data["DEV_DATABASE_URL"]

    if env_data.get("FRONTEND_URL"):
        env["FRONTEND_URL"] = env_data["FRONTEND_URL"]
    if env_data.get("SECRET_KEY"):
        env["SECRET_KEY"] = env_data["SECRET_KEY"]
    if env_data.get("JWT_SECRET_KEY"):
        env["JWT_SECRET_KEY"] = env_data["JWT_SECRET_KEY"]
    if env_data.get("RAZORPAY_KEY_ID"):
        env["RAZORPAY_KEY_ID"] = env_data["RAZORPAY_KEY_ID"]
    if env_data.get("RAZORPAY_KEY_SECRET"):
        env["RAZORPAY_KEY_SECRET"] = env_data["RAZORPAY_KEY_SECRET"]

    env["ADMIN_EMAIL"] = env_data.get("ADMIN_EMAIL", "admin@medibridge.com")
    env["ADMIN_PASSWORD"] = env_data.get("ADMIN_PASSWORD", "admin123")
    env["ADMIN_NAME"] = env_data.get("ADMIN_NAME", "System Admin")
    return env


def python_for_venv():
    if IS_WINDOWS:
        return BACKEND_DIR / "venv" / "Scripts" / "python.exe"
    return BACKEND_DIR / "venv" / "bin" / "python"


def ensure_backend_venv():
    venv_python = python_for_venv()
    if venv_python.exists():
        _print("[OK] Backend virtual environment already exists.")
        return venv_python

    _print("[SETUP] Creating backend virtual environment...")
    _run([sys.executable, "-m", "venv", "venv"], cwd=str(BACKEND_DIR))
    if not venv_python.exists():
        _fail("Failed to create backend virtual environment.")
    return venv_python


def ensure_backend_deps(venv_python):
    req_file = BACKEND_DIR / "requirements.txt"
    if not req_file.exists():
        _fail(f"Missing backend requirements file: {req_file}")

    check_code = (
        "import importlib.util,sys\n"
        "mods=['flask','sqlalchemy','flask_jwt_extended','flask_migrate','flask_cors',"
        "'flask_bcrypt','flask_limiter','flask_talisman','alembic','dotenv','razorpay']\n"
        "missing=[m for m in mods if importlib.util.find_spec(m) is None]\n"
        "print(','.join(missing))\n"
        "sys.exit(0 if not missing else 1)\n"
    )
    probe = subprocess.run(
        [str(venv_python), "-c", check_code],
        cwd=str(BACKEND_DIR),
        capture_output=True,
        text=True,
    )
    if probe.returncode == 0:
        _print("[OK] Backend dependencies already installed.")
        return

    missing = (probe.stdout or "").strip()
    _print(f"[SETUP] Backend dependencies missing ({missing or 'unknown'}). Installing...")
    _run([str(venv_python), "-m", "pip", "install", "--upgrade", "pip"], cwd=str(BACKEND_DIR))
    _run([str(venv_python), "-m", "pip", "install", "-r", str(req_file)], cwd=str(BACKEND_DIR))


def ensure_frontend_deps():
    npm = _which("npm")
    if not npm:
        _fail("npm is not installed. Please install Node.js (includes npm) and run again.")

    package_json = FRONTEND_DIR / "package.json"
    node_modules = FRONTEND_DIR / "node_modules"
    if not package_json.exists():
        _fail(f"Missing frontend package file: {package_json}")

    need_install = not node_modules.exists()
    missing_pkgs = []

    if not need_install:
        with package_json.open("r", encoding="utf-8") as f:
            pkg = json.load(f)
        deps = {}
        deps.update(pkg.get("dependencies", {}))
        deps.update(pkg.get("devDependencies", {}))

        for dep_name in deps.keys():
            dep_path = node_modules / dep_name.replace("/", os.sep)
            if not dep_path.exists():
                missing_pkgs.append(dep_name)
                need_install = True

    if not need_install:
        _print("[OK] Frontend dependencies already installed.")
        return

    if missing_pkgs:
        _print(f"[SETUP] Frontend dependencies missing ({', '.join(missing_pkgs[:8])}{'...' if len(missing_pkgs) > 8 else ''}). Installing...")
    else:
        _print("[SETUP] Frontend dependencies not found. Installing...")
    _run([npm, "install"], cwd=str(FRONTEND_DIR))


def run_backend_migrations(venv_python, backend_env):
    _print("[SETUP] Applying backend database migrations...")
    _run([str(venv_python), "-m", "flask", "db", "upgrade"], cwd=str(BACKEND_DIR), env=backend_env)


def seed_admin_user(venv_python, backend_env):
    _print("[SETUP] Ensuring admin user exists...")
    _run([str(venv_python), "-m", "flask", "--app", "manage.py", "seed-admin"], cwd=str(BACKEND_DIR), env=backend_env)


def start_servers(venv_python, backend_env):
    npm = _which("npm")
    if not npm:
        _fail("npm is not installed. Please install Node.js (includes npm) and run again.")

    backend_cmd = [str(venv_python), "-m", "flask", "run", "--host", "0.0.0.0", "--port", "5001"]
    frontend_cmd = [npm, "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]

    _print("\n[START] Launching backend...")
    backend_proc = subprocess.Popen(backend_cmd, cwd=str(BACKEND_DIR), env=backend_env)
    time.sleep(2)
    _print("[START] Launching frontend...")
    frontend_proc = subprocess.Popen(frontend_cmd, cwd=str(FRONTEND_DIR))

    _print("\nMediBridge is running:")
    _print("  Backend:  http://127.0.0.1:5001")
    _print("  Frontend: http://127.0.0.1:5173")
    _print("\nPress Ctrl+C in this window to stop both servers.")

    try:
        while True:
            bcode = backend_proc.poll()
            fcode = frontend_proc.poll()
            if bcode is not None:
                _fail(f"Backend stopped unexpectedly with code {bcode}")
            if fcode is not None:
                _fail(f"Frontend stopped unexpectedly with code {fcode}")
            time.sleep(1)
    except KeyboardInterrupt:
        _print("\n[STOP] Shutting down services...")
    finally:
        for p in (backend_proc, frontend_proc):
            if p.poll() is None:
                p.terminate()
        time.sleep(1)
        for p in (backend_proc, frontend_proc):
            if p.poll() is None:
                p.kill()
        _print("[DONE] MediBridge stopped.")


def main():
    ensure_paths()
    env_data = ensure_backend_env_file()
    backend_env = build_backend_env(env_data)
    venv_python = ensure_backend_venv()
    ensure_backend_deps(venv_python)
    ensure_frontend_deps()
    run_backend_migrations(venv_python, backend_env)
    seed_admin_user(venv_python, backend_env)
    _print(f"[OK] Using DB: {backend_env.get('DEV_DATABASE_URL', PORTABLE_DB_URL)}")
    start_servers(venv_python, backend_env)


if __name__ == "__main__":
    try:
        main()
    except RuntimeError as exc:
        _fail(str(exc))
