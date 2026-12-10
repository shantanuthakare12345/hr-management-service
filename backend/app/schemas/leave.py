from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, model_validator


class LeaveCreate(BaseModel):
    leave_type: str
    start_date: date
    end_date: date
    reason: str

    @model_validator(mode="after")
    def validate_dates(self):
        if self.end_date < self.start_date:
            raise ValueError(
                "End date cannot be before start date"
            )
        return self


class LeaveReview(BaseModel):
    status: str
    review_comment: str | None = None

    @model_validator(mode="after")
    def validate_status(self):
        if self.status not in ("APPROVED", "REJECTED"):
            raise ValueError(
                "Status must be APPROVED or REJECTED"
            )
        return self


class LeaveResponse(BaseModel):
    id: int
    employee_id: int
    leave_type: str
    start_date: date
    end_date: date
    reason: str
    status: str
    reviewed_by: int | None
    review_comment: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)