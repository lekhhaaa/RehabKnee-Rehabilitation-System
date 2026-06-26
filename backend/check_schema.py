from database.supabase import get_db, init_db
import os

def check():
    init_db()
    supabase = get_db()
    try:
        # Just try to fetch one record to see the keys
        res = supabase.table("patients").select("*").limit(1).execute()
        if res.data:
            print("Columns in 'patients':", list(res.data[0].keys()))
        else:
            print("No patients found, cannot verify columns via select.")
    except Exception as e:
        print("Error checking columns:", str(e))

if __name__ == "__main__":
    check()
