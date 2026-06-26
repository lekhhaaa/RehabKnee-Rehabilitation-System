import os
import json
from pymongo import MongoClient
from dotenv import load_dotenv
from datetime import datetime

class DateTimeEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, datetime):
            return obj.isoformat()
        return super().default(obj)

load_dotenv()

uri = os.getenv("MONGODB_URI")
if not uri:
    print("No MONGODB_URI in .env")
else:
    client = MongoClient(uri)
    db = client.get_database()
    
    print("USERS:")
    for u in db["users"].find():
        print(f"  Email: {u.get('email')}, Role: {u.get('role')}, Username: {u.get('username')}")
    
    print("\nPATIENTS:")
    for p in db["patients"].find():
        print(f"  Name: {p.get('name')}, Email: {p.get('userEmail')}, ID: {p.get('patient_id')}")
