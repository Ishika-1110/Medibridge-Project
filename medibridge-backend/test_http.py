import json
import urllib.request

login_data = json.dumps({"email": "admin@medibridge.com", "password": "admin123"}).encode('utf-8')
req = urllib.request.Request("http://127.0.0.1:5001/api/auth/login", data=login_data, headers={'Content-Type': 'application/json'})

with urllib.request.urlopen(req) as response:
    res = json.loads(response.read().decode())
    token = res["data"]["access_token"]

req2 = urllib.request.Request("http://127.0.0.1:5001/api/admin/ratings", headers={"Authorization": f"Bearer {token}"})
try:
    with urllib.request.urlopen(req2) as res2:
        print("Status:", res2.status)
        print("Response:", res2.read().decode())
except Exception as e:
    print("Error:", e)
