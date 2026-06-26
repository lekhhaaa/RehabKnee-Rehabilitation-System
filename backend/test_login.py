import requests
import json

def test_login():
    url = "http://127.0.0.1:8001/api/auth/login"
    payload = {
        "email": "jake@physio.com",
        "password": "jakephysio"
    }
    headers = {"Content-Type": "application/json"}
    
    print(f"Testing login for {payload['email']}...")
    try:
        response = requests.post(url, json=payload, headers=headers, timeout=10)
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2)}")
    except Exception as e:
        print(f"Error: {str(e)}")

if __name__ == "__main__":
    test_login()
