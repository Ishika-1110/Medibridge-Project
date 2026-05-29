import urllib.request
import json
import urllib.error

# Login to get token
login_data = json.dumps({"email": "admin@medibridge.com", "password": "admin123"}).encode('utf-8')
req = urllib.request.Request("http://127.0.0.1:5001/api/auth/login", data=login_data, headers={'Content-Type': 'application/json'})

with urllib.request.urlopen(req) as response:
    res = json.loads(response.read().decode())
    token = res["data"]["access_token"]

endpoints = [
    "/api/admin/analytics/overview",
    "/api/admin/analytics/orders-over-time?range=30d",
    "/api/admin/analytics/top-medicines",
    "/api/admin/analytics/top-sellers",
    "/api/admin/analytics/allocation-stats"
]

for ep in endpoints:
    url = f"http://127.0.0.1:5001{ep}"
    req2 = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}"})
    try:
        with urllib.request.urlopen(req2) as r2:
            print(f"SUCCESS: {ep} -> {r2.status}")
    except urllib.error.HTTPError as e:
        print(f"FAILED: {ep} -> {e.code}")
        print(e.read().decode())
    except Exception as e:
        print(f"FAILED: {ep} -> {e}")
