from pydantic import BaseModel
from typing import Optional

class ExerciseLibraryItem(BaseModel):
    exercise_name: str
    target_muscle: str
    condition: str
    difficulty: str
    description: str
    recommended_reps: int
    recommended_sets: int
