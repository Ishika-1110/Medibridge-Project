import sqlite3
import fnmatch
import os
try:
    for f in os.listdir('instance'):
        if f.endswith('.sqlite3'):
            conn = sqlite3.connect('instance/' + f)
            c = conn.cursor()
            c.execute("SELECT email FROM users WHERE role='admin' LIMIT 1")
            print("ADMIN:", c.fetchone()[0])
            break
except Exception as e:
    print("ERR:", e)
