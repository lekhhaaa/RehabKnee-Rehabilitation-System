import os
from pathlib import Path
from dotenv import load_dotenv
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure

import certifi

def test_connection():
    # Explicitly load the .env file from the backend folder
    env_path = Path(__file__).resolve().parent / ".env"
    print(f"Loading .env from: {env_path}")
    
    load_dotenv(env_path)

    mongodb_uri = os.getenv("MONGODB_URI")
    print(f"DEBUG: Loaded MONGODB_URI: {mongodb_uri}")

    if not mongodb_uri:
        print("[ERROR] MONGODB_URI not found in .env file")
        return

    if not mongodb_uri.startswith("mongodb+srv://"):
        print("[WARNING] MONGODB_URI does not start with 'mongodb+srv://'")

    try:
        print("Attempting to connect with 10s timeout...")
        client = MongoClient(mongodb_uri, serverSelectionTimeoutMS=10000, tlsCAFile=certifi.where())
        
        # Test connection
        client.admin.command("ping")
        print("[SUCCESS]: Can connect to the MongoDB Atlas cluster!")
        
        db_name = "knee_rehab_db"
        db = client[db_name]
        print(f"[SUCCESS]: Connected to database '{db_name}'")
        
        # Optional: Print cluster info or collections
        collections = db.list_collection_names()
        print(f"Collections in '{db_name}': {collections}")

    except ConnectionFailure as e:
        print("[ERROR]: Failed to connect to MongoDB Atlas (ConnectionFailure):")
        print(e)
    except Exception as e:
        print("[ERROR]: An unexpected error occurred while connecting to MongoDB:")
        print(e)
    finally:
        if 'client' in locals() and client is not None:
            client.close()
            print("MongoDB connection closed.")

if __name__ == "__main__":
    test_connection()
