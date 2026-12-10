from sqlalchemy import (
    Column,
    Integer,
    String,
    Date,
    DateTime,
    ForeignKey,
    Numeric,
    Text,
    UniqueConstraint
)
from sqlalchemy.sql import func

from app.database import Base


class Payroll(Base):
    __tablename__ = "payrolls"

    __table_args__ = (
        UniqueConstraint(
            "employee_id",
            "payroll_month",
            "payroll_year",
            name="uq_employee_payroll_month_year"
        ),
    )

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    employee_id = Column(
        Integer,
        ForeignKey("employees.id"),
        nullable=False,
        index=True
    )

    payroll_month = Column(
        Integer,
        nullable=False
    )

    payroll_year = Column(
        Integer,
        nullable=False
    )

    basic_salary = Column(
        Numeric(12, 2),
        nullable=False
    )

    allowances = Column(
        Numeric(12, 2),
        nullable=False,
        default=0
    )

    attendance_deduction = Column(
        Numeric(12, 2),
        nullable=False,
        default=0
    )

    other_deductions = Column(
        Numeric(12, 2),
        nullable=False,
        default=0
    )

    gross_salary = Column(
        Numeric(12, 2),
        nullable=False
    )

    net_salary = Column(
        Numeric(12, 2),
        nullable=False
    )

    # DRAFT / APPROVED / PAID
    status = Column(
        String(20),
        nullable=False,
        default="DRAFT"
    )

    notes = Column(
        Text,
        nullable=True
    )

    generated_by = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    created_at = Column(
        DateTime,
        server_default=func.now(),
        nullable=False
    )

    # =====================================
    # PAYMENT DETAILS - NEW
    # =====================================

    payment_date = Column(
        Date,
        nullable=True
    )

    payment_method = Column(
        String(30),
        nullable=True
    )

    payment_reference = Column(
        String(100),
        nullable=True
    )

    paid_by = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )