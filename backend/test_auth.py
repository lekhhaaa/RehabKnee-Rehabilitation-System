import requests

def test():
    print("Testing Registration...")
    res = requests.post("http://127.0.0.1:8001/api/auth/register/physio", json={
        "name": "Test Physio",
        "email": "testphysio12@example.com",
        "password": "password123"
    })
    print("Register Response:", res.status_code, res.text)
    
    print("\nTesting Login...")
    res = requests.post("http://127.0.0.1:8001/api/auth/login", json={
        "email": "testphysio12@example.com",
        "password": "password123"
    })
    print("Login Response:", res.status_code, res.text)
    
if __name__ == "__main__":
    test()
