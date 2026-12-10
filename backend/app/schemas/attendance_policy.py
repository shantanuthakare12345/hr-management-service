
from datetime import datetime, time

from pydantic import BaseModel, ConfigDict, Field, model_validator


class AttendancePolicyCreate(BaseModel):
    full_day_hours: float = Field(gt=0)
    half_day_hours: float = Field(gt=0)
    check_in_deadline: time
    grace_period_minutes: int = Field(ge=0)

    @model_validator(mode="after")
    def validate_working_hours(self):
        if self.half_day_hours > self.full_day_hours:
            raise ValueError(
                "Half-day hours cannot exceed full-day hours"
            )
        return self


class AttendancePolicyUpdate(BaseModel):
    full_day_hours: float | None = Field(default=None, gt=0)
    half_day_hours: float | None = Field(default=None, gt=0)
    check_in_deadline: time | None = None
    grace_period_minutes: int | None = Field(default=None, ge=0)
    is_active: bool | None = None


class AttendancePolicyResponse(BaseModel):
    id: int
    full_day_hours: float
    half_day_hours: float
    check_in_deadline: time
    grace_period_minutes: int
    is_active: bool
    updated_by: int | None = None
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
