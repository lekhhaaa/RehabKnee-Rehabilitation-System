from database.mongodb import get_db
import json

db = get_db()
if db is not None:
    exercises = list(db["exercise_library"].find())
    for ex in exercises:
        ex["_id"] = str(ex["_id"])
    print(json.dumps(exercises, indent=2))
else:
    print("Failed to connect to DB")
