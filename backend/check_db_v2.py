import os
import json
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

uri = os.getenv("MONGODB_URI")
if not uri:
    print("No MONGODB_URI in .env")
else:
    client = MongoClient(uri)
    db = client.get_database()
    exercises = list(db["exercise_library"].find())
    for ex in exercises:
        ex["_id"] = str(ex["_id"])
    print(json.dumps(exercises, indent=2))
