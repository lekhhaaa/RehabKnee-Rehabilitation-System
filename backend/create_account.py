import requests

print("Registering Physio Account...")
res = requests.post("http://127.0.0.1:8001/api/auth/register/physio", json={
    "name": "Dr. Smith",
    "email": "physio@smartknee.com",
    "password": "password123"
})
print("Result:", res.text)
