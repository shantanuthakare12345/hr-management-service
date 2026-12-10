
from sqlalchemy import (
    Column,
    Integer,
    Float,
    Time,
    Boolean,
    DateTime,
    ForeignKey
)
from sqlalchemy.sql import func

from app.database import Base


class AttendancePolicy(Base):
    __tablename__ = "attendance_policies"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    full_day_hours = Column(
        Float,
        nullable=False
    )

    half_day_hours = Column(
        Float,
        nullable=False
    )

    check_in_deadline = Column(
        Time,
        nullable=False
    )

    grace_period_minutes = Column(
        Integer,
        nullable=False
    )

    is_active = Column(
        Boolean,
        nullable=False,
        default=True
    )

    updated_by = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    updated_at = Column(
        DateTime,
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )
