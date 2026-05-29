@echo off
setlocal
cd /d "%~dp0"

where py >nul 2>nul
if %errorlevel%==0 (
  py -3 start_medibridge.py
  goto :end
)

where python >nul 2>nul
if %errorlevel%==0 (
  python start_medibridge.py
  goto :end
)

echo Python is not installed. Please install Python 3 and run this again.
pause

:end
endlocal
