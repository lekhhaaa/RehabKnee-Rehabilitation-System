from database.supabase import init_db, get_db
import uuid

def test_insert():
    init_db()
    supabase = get_db()
    
    # Use real patient and plan IDs from the DB if possible, or dummy ones
    # Fetch a patient first
    p_res = supabase.table("patients").select("patient_id").limit(1).execute()
    if not p_res.data:
        print("No patients found")
        return
    patient_id = p_res.data[0]["patient_id"]

    # Fetch a plan
    pl_res = supabase.table("exercise_plans").select("plan_id, exercise_name, reps, sets").eq("patient_id", patient_id).limit(1).execute()
    if not pl_res.data:
        print(f"No plans found for patient {patient_id}")
        return
    plan_id = pl_res.data[0]["plan_id"]
    ex_name = pl_res.data[0]["exercise_name"]
    reps = pl_res.data[0]["reps"]
    sets = pl_res.data[0]["sets"]

    payload = {
        "patient_id": patient_id,
        "plan_id": plan_id,
        "exercise_name": ex_name,
        "target_reps": reps * sets,
        "rom_min": 0,
        "rom_max": 90,
        "reps_completed": 0,
        "max_angle_achieved": 0,
        "status": "active"
    }
    
    print(f"Testing insert with payload: {payload}")
    try:
        res = supabase.table("exercise_sessions").insert(payload).execute()
        print(f"Insert Success! Data: {res.data}")
    except Exception as e:
        print(f"Insert FAILED: {str(e)}")

if __name__ == "__main__":
    test_insert()
