from pydantic import BaseModel, Field
from typing import Optional, Union
from datetime import datetime
import uuid

class ExercisePlan(BaseModel):
    plan_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: str
    exercise_name: str
    target_intensity: Optional[Union[str, float]] = 0.75
    target_angle: Optional[int] = 0
    reps: Optional[int] = 10
    sets: Optional[int] = 3
    hold_seconds: Optional[int] = 5
    rest_seconds: Optional[int] = 10
    schedule: Optional[str] = "daily"
    created_at: datetime = Field(default_factory=datetime.utcnow)
