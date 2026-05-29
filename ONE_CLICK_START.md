# MediBridge One-Click Start

## macOS
1. Double-click `start_medibridge.command`
2. Keep that terminal window open while using the app
3. Open:
   - Frontend: `http://127.0.0.1:5173`
   - Backend: `http://127.0.0.1:5001`

## Windows
1. Double-click `start_medibridge.bat`
2. Keep that command window open while using the app
3. Open:
   - Frontend: `http://127.0.0.1:5173`
   - Backend: `http://127.0.0.1:5001`

## What this does automatically
- Creates backend virtual environment if missing
- Installs backend dependencies from `medibridge-backend/requirements.txt`
- Installs frontend dependencies from `medibridge-frontend/package.json`
- Creates backend `.env` automatically if missing
- Runs backend migrations (`flask db upgrade`)
- Seeds admin user if missing
- Starts backend + frontend together

## Default login (first run)
- Email: `admin@medibridge.com`
- Password: `admin123`

## Database mode
- Default behavior is **portable mode** using local SQLite so shared projects run on any machine.
- To use your machine's existing DB config instead, start with:
  - macOS/Linux: `MEDIBRIDGE_DB_MODE=existing python3 start_medibridge.py`
  - Windows (PowerShell): `$env:MEDIBRIDGE_DB_MODE='existing'; py -3 start_medibridge.py`

## Stop the app
- Press `Ctrl + C` in the launcher window.
