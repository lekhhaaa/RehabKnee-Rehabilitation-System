from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
import uuid

class SessionProgress(BaseModel):
    progress_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: Optional[str] = None
    plan_id: Optional[str] = None
    session_id: Optional[str] = None
    exercise_name: Optional[str] = None
    reps_completed: int
    max_angle_achieved: int
    feedback_history: Optional[List[str]] = []
    session_duration_seconds: Optional[float] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class SessionHistoryItem(BaseModel):
    exercise_name: str
    reps_completed: int
    max_rom_achieved: int
    session_duration: str # formatted string (e.g. "5m 30s")
    created_at: datetime
