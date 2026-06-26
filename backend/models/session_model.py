from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime, timezone
import uuid

class ExerciseSession(BaseModel):
    session_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: Optional[str] = None
    plan_id: Optional[str] = None
    exercise_name: Optional[str] = "Unknown Exercise"
    reps_completed: int = 0
    target_reps: Optional[int] = 0
    rom_min: Optional[int] = 0
    rom_max: Optional[int] = 0
    max_angle_achieved: Optional[int] = 0
    feedback_history: list[str] = []
    start_time: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    end_time: Optional[datetime] = None
    status: str = "active"  # active / completed
    rom: Optional[float] = 0.0
    final_score: Optional[float] = 0.0
    fatigue: Optional[float] = 0.0
    symmetry: Optional[float] = 0.0
    smoothness: Optional[float] = 0.0

class SessionUpdate(BaseModel):
    reps_completed: int
    current_angle: float

class SessionFeedback(BaseModel):
    reps_completed: int
    current_angle: float
    feedback: str
    status: str
