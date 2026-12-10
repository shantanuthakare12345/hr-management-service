
from sqlalchemy import (
    Column,
    Integer,
    String,
    ForeignKey,
    UniqueConstraint
)

from app.database import Base


class LeaveBalance(Base):
    __tablename__ = "leave_balances"

    __table_args__ = (
        UniqueConstraint(
            "employee_id",
            "leave_type",
            "year",
            name="uq_employee_leave_type_year"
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

    leave_type = Column(
        String(50),
        nullable=False
    )

    year = Column(
        Integer,
        nullable=False
    )

    annual_allowance = Column(
        Integer,
        nullable=False,
        default=0
    )

    leaves_taken = Column(
        Integer,
        nullable=False,
        default=0
    )

    @property
    def remaining_balance(self) -> int:
        return max(
            0,
            self.annual_allowance - self.leaves_taken
        )
