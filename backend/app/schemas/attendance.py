
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict


class AttendanceResponse(BaseModel):
    id: int
    employee_id: int
    attendance_date: date
    check_in: datetime | None = None
    check_out: datetime | None = None
    status: str
    late_arrival: bool = False
    notes: str | None = None
    created_at: datetime
    working_hours: float | None = None

    model_config = ConfigDict(from_attributes=True)


class AttendanceSummaryResponse(BaseModel):
    employee_id: int
    month: int
    year: int
    total_records: int
    present_days: int
    half_days: int
    absent_days: int
    late_arrivals: int
    total_working_hours: float
