from fastapi import APIRouter, HTTPException, status
from typing import List, Optional
from pydantic import BaseModel, EmailStr
from models.patient_model import Patient
from models.user_model import UserCreate
from database.supabase import get_db
from services.auth_service import create_user
import json

router = APIRouter()

# ── New request model for Phase 2 ──────────────────────────────────────────────
class CreatePatientWithAccountRequest(BaseModel):
    name: str
    age: int
    gender: str
    condition: str
    assigned_physio: str
    assigned_physio_email: EmailStr
    email: EmailStr
    password: str
    userEmail: Optional[str] = None

class CreatePatientWithAccountResponse(BaseModel):
    patient_id: str
    message: str

@router.post(
    "/create-with-account",
    response_model=CreatePatientWithAccountResponse,
    status_code=status.HTTP_201_CREATED
)
def create_patient_with_account(req: CreatePatientWithAccountRequest):
    supabase = get_db()
    if supabase is None:
        raise HTTPException(status_code=500, detail="Database connection not available")

    # 1. Check for duplicate patient by email
    res = supabase.table("patients").select("*").eq("email", str(req.email)).execute()
    if res.data:
        raise HTTPException(status_code=400, detail="Patient already exists for this email")

    # 2. Create user login account with Supabase Auth
    user_data = UserCreate(
        email=req.email,
        password=req.password,
        role="Patient",
        username=req.name
    )
    print(f"Attempting to create Patient Auth for: {req.email}")
    success, msg, _, _ = create_user(user_data)
    if not success:
         print(f"Supabase Auth Failed: {msg}")
         raise HTTPException(status_code=400, detail=f"Auth Error: {msg}")

    print("Auth successful. Building patient dictionary...")
    patient = Patient(
        name=req.name,
        age=req.age,
        gender=req.gender,
        condition=req.condition,
        assigned_physio=req.assigned_physio,
        assigned_physio_email=str(req.assigned_physio_email),
        email=str(req.email),
    )
    
    patient_dict = patient.dict()
    patient_dict["created_at"] = patient_dict["created_at"].isoformat()
    
    print(f"Attempting Patient Insert to Postgres: {patient_dict}")
    try:
        supabase.table("patients").insert(patient_dict).execute()
        print("Database insert SUCCESS")
    except Exception as e:
        error_details = str(e)
        print(f"DATABASE INSERT FAILED: {error_details}")
        raise HTTPException(
            status_code=500, 
            detail=f"Database Insertion Error. Detail: {error_details}"
        )

    return CreatePatientWithAccountResponse(
        patient_id=patient.patient_id,
        message="Patient created successfully"
    )

@router.get("", response_model=List[Patient])
@router.get("/", response_model=List[Patient], include_in_schema=False)
def get_patients(email: Optional[str] = None):
    supabase = get_db()
    if supabase is None:
        raise HTTPException(status_code=500, detail="Database connection not available")
    
    query = supabase.table("patients").select("*")
    if email:
        query = query.eq("assigned_physio_email", email)
    
    res = query.execute()
    return [Patient(**doc) for doc in res.data]

@router.get("/{patient_id}", response_model=Patient)
def get_patient(patient_id: str):
    supabase = get_db()
    if supabase is None:
        raise HTTPException(status_code=500, detail="Database connection not available")
    
    res = supabase.table("patients").select("*").eq("patient_id", patient_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    return Patient(**res.data[0])

@router.delete("/{patient_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_patient(patient_id: str):
    supabase = get_db()
    if supabase is None:
        raise HTTPException(status_code=500, detail="Database connection not available")
    
    res = supabase.table("patients").delete().eq("patient_id", patient_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    return None
