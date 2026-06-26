from fastapi import APIRouter, HTTPException, status
from typing import List, Optional
from datetime import datetime, timedelta
from database.supabase import get_db

router = APIRouter()

@router.get("/patient/{patient_id}")
def get_patient_analytics(patient_id: str):
    try:
        supabase = get_db()
        if supabase is None:
            raise HTTPException(status_code=500, detail="Database connection not available")
        
        # 1. Fetch Patient Config (Target ROM)
        config_res = supabase.table("patient_config").select("*").eq("patient_id", patient_id).execute()
        target_rom = float(config_res.data[0].get("rom_max") or config_res.data[0].get("target_angle") or 90.0) if config_res.data else 90.0

        # 2. Fetch Sessions
        res = supabase.table("exercise_sessions").select("*").eq("patient_id", patient_id).execute()
        sessions = res.data or []
        
        # Sort chronologically
        sessions.sort(key=lambda x: str(x.get("created_at") or x.get("start_time", "")))
        
        total_sessions = len(sessions)
        latest_score = 0
        best_rom = 0
        latest_symmetry = 0.5
        latest_fatigue = 100
        latest_smoothness = 100
        
        # Calculate Weekly Adherence
        seven_days_ago = (datetime.now() - timedelta(days=7)).isoformat()
        weekly_adherence = sum(1 for s in sessions if (s.get("created_at") or s.get("start_time", "")) > seven_days_ago)

        if total_sessions > 0:
            latest = sessions[-1]
            latest_score = float(latest.get("final_score") or 0.0)
            latest_symmetry = float(latest.get("symmetry") or 0.5)
            latest_fatigue = float(latest.get("fatigue_score") or latest.get("fatigue") or 100.0)
            latest_smoothness = float(latest.get("smoothness") or latest.get("mq_score") or 100.0)
            
            roms = [float(s.get("rom") or 0.0) for s in sessions]
            best_rom = max(roms) if roms else 0.0

        # 3. New Insights Logic (STRICT)
        insights = []
        if total_sessions >= 1:
            # Absolute Safety Checks (Latest Session)
            if abs(latest_symmetry - 0.5) > 0.1:
                insights.append("⚠ Movement Imbalance: Risk of secondary injury")

            if latest_fatigue < 65:
                insights.append("⚠ Fatigue Risk: Patient losing control")

            if latest_smoothness < 60:
                insights.append("⚠ Poor Movement Control detected")

            # Trend-Based (Compare first and last if multiple)
            if total_sessions >= 2:
                first_score = float(sessions[0].get("final_score") or 0.0)
                score_increase = latest_score - first_score
                
                first_rom = float(sessions[0].get("rom") or 0.0)
                rom_increase = best_rom - first_rom # Using best vs first for breakthrough

                if score_increase > 5:
                    insights.append("✅ Performance Improving")

                if rom_increase > 5:
                    insights.append("📈 Mobility Improving")

                if abs(score_increase) < 5:
                    insights.append("➖ Metrics stabilizing at baseline")

                if rom_increase > 15:
                    insights.append("⭐ Breakthrough improvement detected")
        else:
            insights.append("No sessions available yet.")

        return {
            "kpis": {
                "latest_score": latest_score,
                "best_rom": best_rom,
                "target_rom": target_rom,
                "total_sessions": total_sessions,
                "weekly_adherence": weekly_adherence,
                "latest_symmetry": latest_symmetry,
                "latest_fatigue": latest_fatigue,
                "latest_smoothness": latest_smoothness
            },
            "insights": insights,
            "trends": {
                "scores": [{"date": s.get("created_at") or s.get("start_time"), "value": float(s.get("final_score") or 0.0)} for s in sessions],
                "roms": [{"date": s.get("created_at") or s.get("start_time"), "value": float(s.get("rom") or 0.0)} for s in sessions],
                "fatigues": [{"date": s.get("created_at") or s.get("start_time"), "value": float(s.get("fatigue_score") or s.get("fatigue") or 0.0)} for s in sessions],
                "symmetries": [{"date": s.get("created_at") or s.get("start_time"), "value": float(s.get("symmetry") or 0.5)} for s in sessions]
            },
            "history": sessions
        }

        
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        print(f"CRASH IN ANALYTICS ENDPOINT: {error_details}")
        
        # Return valid empty JSON blocks to guarantee UI resilience
        return {
            "kpis": { 
                "latest_score": 0, 
                "best_rom": 0, 
                "target_rom": 90, 
                "total_sessions": 0, 
                "weekly_adherence": 0, 
                "latest_symmetry": 0.5, 
                "latest_fatigue": 100, 
                "latest_smoothness": 100 
            },
            "trends": { "scores": [], "roms": [], "fatigues": [], "symmetries": [] },
            "history": [],
            "insights": ["Error generating analytics. Platform resilient failover active."],
            "error": str(e)
        }
