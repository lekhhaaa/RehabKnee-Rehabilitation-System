from fastapi import APIRouter, HTTPException, status
from typing import List, Optional
from datetime import datetime, timezone
from pydantic import BaseModel
from models.exercise_plan_model import ExercisePlan
from models.exercise_library_model import ExerciseLibraryItem
from models.session_model import ExerciseSession, SessionUpdate, SessionFeedback
from models.progress_model import SessionProgress, SessionHistoryItem
from database.supabase import get_db
import json

router = APIRouter()

class StartSessionRequest(BaseModel):
    patient_id: str
    plan_id: str

class AssignExerciseRequest(BaseModel):
    patient_id: str
    exercise_name: str
    target_intensity: str
    reps: int
    sets: int
    hold_seconds: int
    rest_seconds: int
    schedule: str

def format_duration(seconds: float) -> str:
    m, s = divmod(int(seconds), 60)
    return f"{m}m {s}s"

@router.post("/assign", response_model=ExercisePlan, status_code=status.HTTP_201_CREATED)
def assign_exercise(req: AssignExerciseRequest):
    print(f"DEBUG: /assign hit for patient {req.patient_id}")
    supabase = get_db()
    if supabase is None:
        raise HTTPException(status_code=500, detail="Database connection not available")
    
    # Map frontend labels to numeric float multipliers.
    intensity_map = {"Low": 0.60, "Medium": 0.75, "High": 0.90}
    multiplier = 0.75 # Default
    for key, val in intensity_map.items():
        if key in req.target_intensity:
            multiplier = val
            break
    
    plan = ExercisePlan(
        patient_id=req.patient_id,
        exercise_name=req.exercise_name,
        target_intensity=float(multiplier),
        reps=req.reps,
        sets=req.sets,
        hold_seconds=req.hold_seconds,
        rest_seconds=req.rest_seconds,
        schedule=req.schedule
    )
    
    plan_dict = plan.dict()
    plan_dict["created_at"] = plan_dict["created_at"].isoformat()
    
    print(f"Incoming payload for /assign: {req.dict()}")
    print(f"Formatted DB Insert Dictionary: {plan_dict}")
    
    try:
        res = supabase.table("exercise_plans").insert(plan_dict).execute()
        print(f"Supabase Insert Success: {res.data}")
    except Exception as e:
        error_msg = str(e)
        print(f"Supabase Insert Failed: {error_msg}")
        raise HTTPException(
            status_code=400, 
            detail=f"Exercise Assignment DB Insert Error: {error_msg}"
        )
    
    return plan

@router.get("/patient/{patient_id}", response_model=List[ExercisePlan])
def get_patient_exercises(patient_id: str):
    supabase = get_db()
    if supabase is None:
        raise HTTPException(status_code=500, detail="Database connection not available")
    
    res = supabase.table("exercise_plans").select("*").eq("patient_id", patient_id).execute()
    return [ExercisePlan(**doc) for doc in res.data]

@router.delete("/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_exercise_plan(plan_id: str):
    supabase = get_db()
    if supabase is None:
        raise HTTPException(status_code=500, detail="Database connection not available")
    
    res = supabase.table("exercise_plans").delete().eq("plan_id", plan_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Exercise plan not found")
    
    return None

@router.post("/start-session", response_model=dict)
def start_session(request: StartSessionRequest):
    supabase = get_db()
    if supabase is None:
        raise HTTPException(status_code=500, detail="Database connection not available")
    
    # 1. Fetch exercise plan
    res = supabase.table("exercise_plans").select("*").eq("plan_id", request.plan_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Exercise plan not found")
    
    plan = ExercisePlan(**res.data[0])
    
    # 1b. Identity Verification (Crucial to prevent desync errors)
    p_id_str = str(plan.patient_id)
    req_p_id_str = str(request.patient_id)
    if p_id_str != req_p_id_str:
        raise HTTPException(
            status_code=400, 
            detail=f"Security/Sync Error: This exercise plan belongs to a different patient record ({p_id_str[:8]}...). Please re-assign the exercise to the current patient ({req_p_id_str[:8]}...)."
        )
    
    # Fetch calibrated ROM limits dynamically at start of session
    config_res = supabase.table("patient_config").select("rom_max, rom_min").eq("patient_id", request.patient_id).execute()
    rom_max = 90
    rom_min = 0
    if config_res.data:
        rom_max = config_res.data[0].get("rom_max") or 90
        rom_min = config_res.data[0].get("rom_min") or 0
        
    # Robust parsing for intensity (handles floats, float-strings, or labels)
    raw_intensity = plan.target_intensity or "Medium"
    try:
        # If it's something like "0.75" or "75%"
        multiplier = float(str(raw_intensity).replace("%", ""))
        if multiplier > 1: multiplier /= 100.0 # convert 75 to 0.75
    except:
        # Fallback for labels like "Medium" if they somehow got in
        intensity_map = {"Low": 0.60, "Medium": 0.75, "High": 0.90}
        multiplier = 0.75
        for key, val in intensity_map.items():
            if key in str(raw_intensity):
                multiplier = val
                break
                
    computed_target_angle = int(float(rom_max or 90) * (multiplier or 0.75))
    safe_reps = int(plan.reps or 10)
    safe_sets = int(plan.sets or 3)

    # 2. Create minimal session payload (let DB handle defaults and UUIDs)
    session_payload = {
        "patient_id": str(request.patient_id),
        "plan_id": str(request.plan_id),
        "exercise_name": str(plan.exercise_name or "Unknown Exercise"),
        "target_reps": int(safe_reps * safe_sets),
        "rom_min": int(float(rom_min or 0)),
        "rom_max": int(float(computed_target_angle or 90)),
        "reps_completed": 0,
        "max_angle_achieved": 0,
        "status": "active"
    }
    
    print(f"DEBUG: STARTING SESSION PAYLOAD: {json.dumps(session_payload, indent=2)}")
    
    try:
        res = supabase.table("exercise_sessions").insert(session_payload).execute()
        if not res.data:
            raise Exception("Insert failed - no data returned from database")
        db_session_id = res.data[0]["session_id"]
    except Exception as e:
        err_msg = f"DB Insert Fail (Type/Constraint Error): {str(e)}"
        print(f"❌ {err_msg}")
        raise HTTPException(status_code=500, detail=err_msg)
    
    return {"session_id": db_session_id}

@router.get("/session/{session_id}", response_model=ExerciseSession)
def get_session(session_id: str):
    supabase = get_db()
    if supabase is None:
        raise HTTPException(status_code=500, detail="Database connection not available")
    
    res = supabase.table("exercise_sessions").select("*").eq("session_id", session_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Session not found")
    
    return ExerciseSession(**res.data[0])

@router.post("/session/{session_id}/update", response_model=SessionFeedback)
def update_session(session_id: str, update: SessionUpdate):
    print(f"DEBUG: update_session called for SID: {session_id}")
    supabase = get_db()
    if supabase is None:
        print("DEBUG: Database connection is None in update_session")
        raise HTTPException(status_code=500, detail="Database connection not available")
    
    res = supabase.table("exercise_sessions").select("*").eq("session_id", session_id).execute()
    print(f"DEBUG: Lookup for session {session_id} returned {len(res.data)} rows")
    if not res.data:
        print(f"DEBUG: Session {session_id} NOT FOUND in database")
        raise HTTPException(status_code=404, detail=f"Session {session_id} not found")
    
    session = ExerciseSession(**res.data[0])
    
    # ROM Feedback Logic
    feedback = "good job"
    if update.current_angle < session.rom_min:
        feedback = "bend more"
    elif update.current_angle > session.rom_max:
        feedback = "bend less"
    
    # Safeguard against None values from DB
    current_max = session.max_angle_achieved or 0
    new_max_angle = max(current_max, update.current_angle)
    
    # Append to JSONB array in Supabase requires sending the new array 
    # (or using a more complex RPC, but fetching and rewriting is fine here)
    current_history = session.feedback_history if session.feedback_history is not None else []
    feedback_history = current_history.copy()
    feedback_history.append(feedback)
    
    supabase.table("exercise_sessions").update({
        "reps_completed": update.reps_completed,
        "max_angle_achieved": new_max_angle,
        "feedback_history": feedback_history
    }).eq("session_id", session_id).execute()
    
    return SessionFeedback(
        reps_completed=update.reps_completed,
        current_angle=update.current_angle,
        feedback=feedback,
        status=session.status
    )

@router.post("/session/{session_id}/complete", response_model=dict)
def complete_session(session_id: str):
    print(f"DEBUG: complete_session called for SID: {session_id}")
    try:
        supabase = get_db()
        if supabase is None:
            print("DEBUG: Database connection is None in complete_session")
            raise HTTPException(status_code=500, detail="Database connection not available")
        
        res = supabase.table("exercise_sessions").select("*").eq("session_id", session_id).execute()
        print(f"DEBUG: Lookup for session {session_id} returned {len(res.data)} rows")
        if not res.data:
            print(f"DEBUG: Session {session_id} NOT FOUND in database")
            raise HTTPException(status_code=404, detail=f"Session {session_id} not found")
        
        session = ExerciseSession(**res.data[0])
        print(f"DEBUG: Session found. Status: {session.status}, PlanID: {session.plan_id}")
        
        if session.status == "completed":
            print("DEBUG: Session already marked as completed. Skipping.")
            return {"success": True, "message": "Already completed"}

        end_time = datetime.now(timezone.utc)
        duration = (end_time - session.start_time).total_seconds()
        print(f"DEBUG: Calculated duration: {duration} seconds")
        
        # Update session status - DEFENSIVE: Only update columns that exist
        full_payload = {
            "status": "completed", 
            "end_time": end_time.isoformat(),
            "rom": float(session.max_angle_achieved or 0.0)
        }
        
        # We fetch columns once to be sure what we can safely update
        # (Technically we could just try/except but filtering is cleaner)
        update_payload = {k: v for k, v in full_payload.items() if k in res.data[0]}
        
        print(f"DEBUG: Updating Postgres exercise_sessions with filtered payload: {update_payload}")
        update_res = supabase.table("exercise_sessions").update(update_payload).eq("session_id", session_id).execute()
        
        updated_session = ExerciseSession(**update_res.data[0])
        
        # Save to session_progress
        progress = SessionProgress(
            patient_id=updated_session.patient_id,
            plan_id=updated_session.plan_id,
            session_id=updated_session.session_id,
            exercise_name=updated_session.exercise_name,
            reps_completed=updated_session.reps_completed,
            max_angle_achieved=updated_session.max_angle_achieved,
            feedback_history=updated_session.feedback_history,
            session_duration_seconds=duration
        )
        
        progress_dict = progress.dict()
        progress_dict["created_at"] = progress_dict["created_at"].isoformat()
        
        try:
            # DEFENSIVE: Only insert columns that exist in session_progress
            prog_inspect = supabase.table("session_progress").select("*").limit(1).execute()
            if prog_inspect.data:
                valid_cols = prog_inspect.data[0].keys()
                filtered_progress = {k: v for k, v in progress_dict.items() if k in valid_cols}
            else:
                # If table empty, we hope our model matches or let DB handle it
                filtered_progress = progress_dict
                
            print(f"DEBUG: Inserting into session_progress with filtered payload: {filtered_progress}")
            supabase.table("session_progress").insert(filtered_progress).execute()
        except Exception as db_err:
            print(f"Postgres Insert Error Detail: {str(db_err)}")
            raise db_err
        
        return {"success": True}
        
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        print(f"CRITICAL ERROR IN /COMPLETE SESSION: {error_details}")
        raise HTTPException(
            status_code=400,
            detail={"success": False, "error": str(e), "traceback": error_details}
        )

@router.get("/progress/{patient_id}", response_model=List[SessionProgress])
def get_patient_progress(patient_id: str):
    supabase = get_db()
    if supabase is None:
        raise HTTPException(status_code=500, detail="Database connection not available")
    
    # Supabase allows ordering directly
    res = supabase.table("session_progress").select("*").eq("patient_id", patient_id).order("created_at", desc=True).execute()
    return [SessionProgress(**doc) for doc in res.data]

@router.get("/session-history/{patient_id}", response_model=List[SessionHistoryItem])
def get_session_history(patient_id: str):
    supabase = get_db()
    if supabase is None:
        raise HTTPException(status_code=500, detail="Database connection not available")
    
    res = supabase.table("session_progress").select("*").eq("patient_id", patient_id).order("created_at", desc=True).execute()
    
    history = []
    for doc in res.data:
        duration_sec = doc.get("session_duration_seconds", 0)
        history.append(SessionHistoryItem(
            exercise_name=doc.get("exercise_name") or "Unknown",
            reps_completed=doc["reps_completed"],
            max_rom_achieved=doc["max_angle_achieved"],
            session_duration=format_duration(duration_sec),
            created_at=doc["created_at"]
        ))
    
    return history

@router.get("/list")
def get_exercises_list():
    return [
        {"id": 1, "name": "Straight Leg Raise", "description": "Keep knee straight, lift leg slowly."},
        {"id": 2, "name": "Heel Slides", "description": "Slide heel towards buttocks."}
    ]

@router.get("/library", response_model=List[ExerciseLibraryItem])
def get_exercise_library():
    supabase = get_db()
    if supabase is None:
        raise HTTPException(status_code=500, detail="Database connection not available")
    
    # Define the 5 standardized clinical exercises
    required_exercises = [
        {
            "exercise_name": "Heel Slides",
            "target_muscle": "Quadriceps/Hamstrings",
            "condition": "ACL/PCL",
            "difficulty": "Beginner",
            "description": "Slide heel towards buttocks while lying down.",
            "recommended_reps": 10,
            "recommended_sets": 3
        },
        {
            "exercise_name": "Mini Squats",
            "target_muscle": "Quadriceps/Glutes",
            "condition": "OA",
            "difficulty": "Intermediate",
            "description": "Perform shallow squats to strengthen knee stabilizers.",
            "recommended_reps": 10,
            "recommended_sets": 3
        },
        {
            "exercise_name": "Sit to Stand",
            "target_muscle": "Full Leg",
            "condition": "TKR",
            "difficulty": "Intermediate",
            "description": "Transition from sitting to standing to improve functional strength.",
            "recommended_reps": 8,
            "recommended_sets": 3
        },
        {
            "exercise_name": "Quad Sets",
            "target_muscle": "Quadriceps",
            "condition": "TRAUMA RECOVERY",
            "difficulty": "Beginner",
            "description": "Tighten thigh muscle and hold for 5-10 seconds.",
            "recommended_reps": 10,
            "recommended_sets": 3
        },
        {
            "exercise_name": "Single Leg Stance",
            "target_muscle": "Balance/Stability",
            "condition": "RA",
            "difficulty": "Advanced",
            "description": "Balance on one leg to improve joint stability.",
            "recommended_reps": 5,
            "recommended_sets": 3
        }
    ]

    # Fetch current library
    res = supabase.table("exercise_library").select("*").execute()
    current_names = [doc["exercise_name"] for doc in res.data]
    
    # Check if we need to add missing ones
    missing = [ex for ex in required_exercises if ex["exercise_name"] not in current_names]
    
    if missing:
        print(f"Seeding missing clinical exercises: {[m['exercise_name'] for m in missing]}")
        supabase.table("exercise_library").insert(missing).execute()
        # Re-fetch to get IDs
        res = supabase.table("exercise_library").select("*").execute()

    # Filter to return ONLY the 5 standardized exercises (in case there are old ones in DB)
    required_names = [ex["exercise_name"] for ex in required_exercises]
    filtered_library = [doc for doc in res.data if doc["exercise_name"] in required_names]

    return [ExerciseLibraryItem(**doc) for doc in filtered_library]

@router.post("/library", response_model=ExerciseLibraryItem, status_code=status.HTTP_201_CREATED)
def add_to_library(item: ExerciseLibraryItem):
    supabase = get_db()
    if supabase is None:
        raise HTTPException(status_code=500, detail="Database connection not available")
    
    supabase.table("exercise_library").insert(item.dict()).execute()
    return item
