
from datetime import date

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator
)


class LeaveBalanceCreate(BaseModel):
    employee_id: int = Field(gt=0)

    leave_type: str = Field(
        min_length=1,
        max_length=50
    )

    year: int = Field(ge=2000, le=2100)

    annual_allowance: int = Field(ge=0)

    @field_validator("leave_type")
    @classmethod
    def validate_leave_type(cls, value: str) -> str:
        value = value.strip().upper()

        if not value:
            raise ValueError(
                "Leave type cannot be empty"
            )

        return value


class LeaveBalanceResponse(BaseModel):
    id: int
    employee_id: int
    leave_type: str
    year: int
    annual_allowance: int
    leaves_taken: int
    remaining_balance: int

    model_config = ConfigDict(from_attributes=True)



class LeaveBalanceUpdate(BaseModel):
    annual_allowance: int = Field(ge=0)
