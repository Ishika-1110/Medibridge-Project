#!/bin/bash
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR" || exit 1

if command -v python3 >/dev/null 2>&1; then
  python3 start_medibridge.py
elif command -v python >/dev/null 2>&1; then
  python start_medibridge.py
else
  echo "Python is not installed. Please install Python 3 and try again."
  read -r -p "Press Enter to close..."
fi
