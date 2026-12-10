
from sqlalchemy import (
    Column,
    Integer,
    String,
    Date,
    DateTime,
    ForeignKey,
    Text,
    Boolean,
    UniqueConstraint
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database import Base


class Attendance(Base):
    __tablename__ = "attendances"

    __table_args__ = (
        UniqueConstraint(
            "employee_id",
            "attendance_date",
            name="uq_employee_attendance_date"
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

    attendance_date = Column(
        Date,
        nullable=False
    )

    check_in = Column(
        DateTime,
        nullable=True
    )

    check_out = Column(
        DateTime,
        nullable=True
    )

    status = Column(
        String(20),
        nullable=False,
        default="PRESENT"
    )

    late_arrival = Column(
        Boolean,
        nullable=False,
        default=False
    )

    notes = Column(
        Text,
        nullable=True
    )

    created_at = Column(
        DateTime,
        server_default=func.now(),
        nullable=False
    )

    employee = relationship(
        "Employee",
        backref="attendance_records"
    )

    # Calculate working hours
    @property
    def working_hours(self) -> float | None:
        if self.check_in is None or self.check_out is None:
            return None

        duration = self.check_out - self.check_in

        if duration.total_seconds() < 0:
            return None

        return round(
            duration.total_seconds() / 3600,
            2
        )
