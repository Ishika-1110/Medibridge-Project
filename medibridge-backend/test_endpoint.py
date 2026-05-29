import requests

# login as admin to get token
r = requests.post("http://localhost:5001/api/auth/login", json={"email": "admin@medibridge.com", "password": "admin123"})
token = r.json()["data"]["access_token"]

# fetch ratings
res = requests.get("http://localhost:5001/api/admin/ratings", headers={"Authorization": f"Bearer {token}"})
print(res.status_code)
print(res.json())
