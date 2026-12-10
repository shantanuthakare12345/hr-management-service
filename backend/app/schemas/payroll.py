from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


# =====================================
# CREATE PAYROLL
# =====================================

class PayrollCreate(BaseModel):
    employee_id: int
    payroll_month: int = Field(ge=1, le=12)
    payroll_year: int = Field(ge=2000, le=2100)

    basic_salary: Decimal = Field(ge=0)

    allowances: Decimal = Field(
        default=Decimal("0"),
        ge=0
    )

    attendance_deduction: Decimal = Field(
        default=Decimal("0"),
        ge=0
    )

    other_deductions: Decimal = Field(
        default=Decimal("0"),
        ge=0
    )

    notes: str | None = None


# =====================================
# PAYROLL RESPONSE
# =====================================

class PayrollResponse(BaseModel):
    id: int
    employee_id: int
    payroll_month: int
    payroll_year: int

    basic_salary: Decimal
    allowances: Decimal
    attendance_deduction: Decimal
    other_deductions: Decimal
    gross_salary: Decimal
    net_salary: Decimal

    status: str
    notes: str | None = None
    generated_by: int | None = None
    created_at: datetime

    # PAYMENT DETAILS

    payment_date: date | None = None
    payment_method: str | None = None
    payment_reference: str | None = None
    paid_by: int | None = None

    model_config = ConfigDict(
        from_attributes=True
    )


# =====================================
# ATTENDANCE DEDUCTION REQUEST
# =====================================

class AttendanceDeductionRequest(BaseModel):
    employee_id: int = Field(gt=0)

    payroll_month: int = Field(
        ge=1,
        le=12
    )

    payroll_year: int = Field(
        ge=2000,
        le=2100
    )

    basic_salary: Decimal = Field(ge=0)


# =====================================
# ATTENDANCE DEDUCTION RESPONSE
# =====================================

class AttendanceDeductionResponse(BaseModel):
    employee_id: int
    payroll_month: int
    payroll_year: int

    basic_salary: Decimal

    total_working_days: int
    present_days: int
    absent_days: int
    half_days: int

    loss_of_pay_days: Decimal
    per_day_salary: Decimal
    attendance_deduction: Decimal


# =====================================
# PAYROLL PAYMENT REQUEST - NEW
# =====================================

class PayrollPaymentRequest(BaseModel):

    payment_date: date

    payment_method: Literal[
        "BANK_TRANSFER",
        "CASH",
        "CHEQUE"
    ]

    payment_reference: str | None = Field(
        default=None,
        max_length=100
    )