from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr
from models.user_model import UserLogin, UserCreate, UserResponse
from services.auth_service import check_login, create_user
from database.supabase import get_db

router = APIRouter()

@router.post("/login", response_model=UserResponse)
def login(user: UserLogin):
    success, msg, token, role, patient_id, user_email = check_login(user)
    if not success:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=msg)
    
    return UserResponse(
        message=msg,
        role=role,
        token=token,
        email=user_email,
        patient_id=patient_id
    )

@router.post("/register", response_model=UserResponse)
def register(user: UserCreate):
    success, msg, token, role = create_user(user)
    if not success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)
        
    return UserResponse(
        message=msg,
        role=role,
        token=token
    )

class PhysioRegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str

class PhysioRegisterResponse(BaseModel):
    message: str

@router.post("/register/physio", response_model=PhysioRegisterResponse, status_code=status.HTTP_201_CREATED)
def register_physio(req: PhysioRegisterRequest):
    # Call create_user from auth_service to utilize Supabase Auth
    user_data = UserCreate(
        email=req.email,
        password=req.password,
        role="Physiotherapist",
        username=req.name
    )
    success, msg, _, _ = create_user(user_data)
    if not success:
        raise HTTPException(status_code=400, detail=msg)

    return PhysioRegisterResponse(message="Registration successful")
