from pydantic import BaseModel, EmailStr, Field
from typing import Optional

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    role: str # "Patient" or "Physiotherapist"
    username: Optional[str] = None

class UserInDB(BaseModel):
    email: EmailStr
    password_hash: str
    role: str
    username: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str

class UserResponse(BaseModel):
    message: str
    role: str
    token: str
    email: Optional[str] = None
    patient_id: Optional[str] = None
