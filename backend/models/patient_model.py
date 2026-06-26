from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
import uuid

class Patient(BaseModel):
    patient_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: Optional[str] = None
    name: str
    age: int
    gender: str
    condition: str
    assigned_physio: str
    assigned_physio_email: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
