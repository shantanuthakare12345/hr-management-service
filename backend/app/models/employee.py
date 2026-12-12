from sqlalchemy import (
    Column,
    Integer,
    String,
    Date,
    Boolean,
    ForeignKey,
    Text,
    false
)

from sqlalchemy.orm import relationship

from app.database import Base


class Employee(Base):

    __tablename__ = "employees"

    # =====================================
    # PRIMARY KEY
    # =====================================

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    # =====================================
    # EMPLOYEE IDENTIFICATION
    # =====================================

    employee_code = Column(
        String(50),
        unique=True,
        nullable=False,
        index=True
    )

    first_name = Column(
        String(100),
        nullable=False
    )

    last_name = Column(
        String(100),
        nullable=False
    )

    # =====================================
    # CONTACT INFORMATION
    # =====================================

    # Official company email

    email = Column(
        String(150),
        unique=True,
        nullable=False,
        index=True
    )

    # Personal email

    personal_email = Column(
        String(150),
        nullable=True
    )

    phone = Column(
        String(20),
        nullable=True
    )

    address = Column(
        Text,
        nullable=True
    )

    # =====================================
    # EMERGENCY CONTACT INFORMATION
    # =====================================

    emergency_contact_name = Column(
        String(100),
        nullable=True
    )

    emergency_contact_phone = Column(
        String(20),
        nullable=True
    )

    # =====================================
    # PERSONAL INFORMATION
    # =====================================

    date_of_birth = Column(
        Date,
        nullable=True
    )

    profile_photo = Column(
        String(500),
        nullable=True
    )

    show_birthday = Column(
        Boolean,
        default=False,
        server_default=false(),
        nullable=False
    )

    # =====================================
    # EMPLOYMENT INFORMATION
    # =====================================

    joining_date = Column(
        Date,
        nullable=True
    )

    designation = Column(
        String(100),
        nullable=True
    )

    department_id = Column(
        Integer,
        ForeignKey("departments.id"),
        nullable=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True,
        unique=True
    )

    is_active = Column(
        Boolean,
        default=True
    )

    # =====================================
    # RELATIONSHIPS
    # =====================================

    department = relationship(
        "Department",
        back_populates="employees"
    )

    # =====================================
    # DEPARTMENT NAME PROPERTY
    # =====================================

    @property
    def department_name(self):

        return (
            self.department.department_name
            if self.department
            else None
        )