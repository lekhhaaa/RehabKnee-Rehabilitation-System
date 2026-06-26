from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from typing import Optional, Dict, Any
from database.supabase import get_db
from services.biomechanics import process_sensor_data
from datetime import datetime

router = APIRouter()

class ProcessSessionRequest(BaseModel):
    patient_id: str
    limit: Optional[int] = 300

@router.post("/process-session")
def process_session(req: ProcessSessionRequest):
    if not req.patient_id or len(req.patient_id) < 10:
        raise HTTPException(status_code=400, detail="Invalid or missing patient_id")

    supabase = get_db()
    
    # 1. Fetch live sensor telemetry data
    res = supabase.table("sensor_telemetry").select("*").eq("patient_id", req.patient_id).order("arduino_timestamp", desc=True).limit(req.limit).execute()
    
    if not res.data or len(res.data) < 5:
        return {"status": "waiting", "message": "Insufficient data to process", "final_score": 0, "rom": 0, "symmetry": 0.5}
        
    sensor_data = res.data[::-1] # Reverse chronologically
    
    # 2. Fetch specific calibration configuration
    config_res = supabase.table("patient_config").select("*").eq("patient_id", req.patient_id).execute()
    if not config_res.data:
        return {"status": "waiting", "message": "Calibration required. Please go to the Physio Portal and calibrate this patient first.", "final_score": 0, "rom": 0, "symmetry": 0.5}
        
    config = config_res.data[0]
    
    # 3. Math Engine Processing
    result = process_sensor_data(sensor_data, config)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
        
    # 4. Storage hook update payload to exercise_sessions
    try:
        session_fetch = supabase.table("exercise_sessions").select("*").eq("patient_id", req.patient_id).order("start_time", desc=True).limit(1).execute()
        if session_fetch.data:
            latest_session_id = session_fetch.data[0]["session_id"]
            
            try:
                # Core Score Mapping
                supabase.table("exercise_sessions").update({
                    "final_score": result["final_score"],
                    "rom": result["rom"]
                }).eq("session_id", latest_session_id).execute()
            except Exception as e:
                pass
                
            try:
                # Safe established columns
                supabase.table("exercise_sessions").update({
                    "fatigue": result.get("fatigue_index", 0.0),
                    "symmetry": result.get("symmetry", 0.0)
                }).eq("session_id", latest_session_id).execute()
            except Exception as e:
                pass

            try:
                # Experimental isolated column
                supabase.table("exercise_sessions").update({
                    "smoothness": result.get("sub_scores", {}).get("smoothness_score", 0.0)
                }).eq("session_id", latest_session_id).execute()
            except Exception as e:
                pass

    except Exception as e:
        print(f"Non-critical fail fetching Session Storage: {e}")
    
    return result

@router.get("/test-processing/{patient_id}")
def test_processing(patient_id: str):
    """ Developer Sandbox Route to fetch and render raw calculation output externally """
    supabase = get_db()
    res = supabase.table("sensor_telemetry").select("*").eq("patient_id", patient_id).order("arduino_timestamp", desc=True).limit(300).execute()
    if not res.data:
        return {"error": "No sensor telemetry logged to process."}
        
    sensor_data = res.data[::-1]
    
    config_res = supabase.table("patient_config").select("*").eq("patient_id", patient_id).execute()
    if not config_res.data:
        return {"error": "Missing calibration architecture."}
        
    result = process_sensor_data(sensor_data, config_res.data[0])
    return result
