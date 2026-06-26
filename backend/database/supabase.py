import os
from supabase import create_client, Client
from dotenv import load_dotenv
from pathlib import Path

# Load environment variables from backend/.env
env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(env_path)

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_ANON_KEY")

supabase: Client = None

def init_db():
    global supabase
    if not SUPABASE_URL or not SUPABASE_KEY:
        print("❌ Supabase connection error: SUPABASE_URL or SUPABASE_ANON_KEY not found in .env")
        return
    
    try:
        supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
        print("✅ Supabase client initialized successfully")
    except Exception as e:
        print(f"❌ Supabase configuration error: {e}")

def get_db() -> Client:
    return supabase

def close_db():
    # Supabase HTTP client doesn't require explicit close
    print("Supabase connection closed")
