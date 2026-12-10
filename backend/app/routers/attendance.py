from datetime import date, datetime, timedelta
from calendar import monthrange

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.attendance import Attendance
from app.models.employee import Employee
from app.models.attendance_policy import AttendancePolicy
from app.models.leave import Leave

from app.schemas.attendance import (
    AttendanceResponse,
    AttendanceSummaryResponse
)

from app.services.security import require_role


router = APIRouter(
    prefix="/attendance",
    tags=["Attendance Management"]
)


# DATABASE CONNECTION
def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


# GET THE LOGGED-IN EMPLOYEE
def get_linked_employee(db: Session, user_id: int):

    employee = (
        db.query(Employee)
        .filter(
            Employee.user_id == user_id,
            Employee.is_active == True
        )
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="No active employee record linked to this account"
        )

    return employee


# GET ACTIVE ATTENDANCE POLICY
def get_active_policy(db: Session):

    policy = (
        db.query(AttendancePolicy)
        .filter(AttendancePolicy.is_active == True)
        .order_by(AttendancePolicy.id.desc())
        .first()
    )

    if not policy:
        raise HTTPException(
            status_code=400,
            detail="No active attendance policy configured"
        )

    return policy


# EMPLOYEE CHECK-IN
@router.post(
    "/check-in",
    response_model=AttendanceResponse,
    status_code=201
)
def check_in(
    db: Session = Depends(get_db),
    current_user=Depends(require_role("EMPLOYEE"))
):

    employee = get_linked_employee(
        db, current_user.id
    )

    now = datetime.now()
    today = now.date()

    policy = get_active_policy(db)

    attendance = (
        db.query(Attendance)
        .filter(
            Attendance.employee_id == employee.id,
            Attendance.attendance_date == today
        )
        .first()
    )

    if attendance and attendance.check_in:
        raise HTTPException(
            status_code=400,
            detail="You have already checked in today"
        )

    allowed_until = datetime.combine(
        today,
        policy.check_in_deadline
    ) + timedelta(
        minutes=policy.grace_period_minutes
    )

    late_arrival = now > allowed_until

    if attendance:

        attendance.check_in = now
        attendance.status = "IN_PROGRESS"
        attendance.late_arrival = late_arrival

    else:

        attendance = Attendance(
            employee_id=employee.id,
            attendance_date=today,
            check_in=now,
            status="IN_PROGRESS",
            late_arrival=late_arrival
        )

        db.add(attendance)

    try:
        db.commit()
        db.refresh(attendance)

    except Exception:
        db.rollback()
        raise

    return attendance


# EMPLOYEE CHECK-OUT
@router.put(
    "/check-out",
    response_model=AttendanceResponse
)
def check_out(
    db: Session = Depends(get_db),
    current_user=Depends(require_role("EMPLOYEE"))
):

    employee = get_linked_employee(
        db, current_user.id
    )

    policy = get_active_policy(db)

    attendance = (
        db.query(Attendance)
        .filter(
            Attendance.employee_id == employee.id,
            Attendance.attendance_date == date.today()
        )
        .first()
    )

    if not attendance or not attendance.check_in:
        raise HTTPException(
            status_code=400,
            detail="You must check in before checking out"
        )

    if attendance.check_out:
        raise HTTPException(
            status_code=400,
            detail="You have already checked out today"
        )

    now = datetime.now()

    if now < attendance.check_in:
        raise HTTPException(
            status_code=400,
            detail="Check-out cannot be before check-in"
        )

    attendance.check_out = now

    # Calculate actual working hours
    duration = now - attendance.check_in

    working_hours = duration.total_seconds() / 3600

    # Calculate attendance status
    if working_hours >= policy.full_day_hours:

        attendance.status = "PRESENT"

    elif working_hours >= policy.half_day_hours:

        attendance.status = "HALF_DAY"

    else:

        attendance.status = "ABSENT"

    try:
        db.commit()
        db.refresh(attendance)

    except Exception:
        db.rollback()
        raise

    return attendance


# EMPLOYEE VIEW OWN ATTENDANCE HISTORY
@router.get(
    "/my",
    response_model=list[AttendanceResponse]
)
def get_my_attendance(
    from_date: date | None = None,
    to_date: date | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("EMPLOYEE"))
):

    if from_date and to_date and from_date > to_date:
        raise HTTPException(
            status_code=400,
            detail="from_date cannot be after to_date"
        )

    employee = get_linked_employee(
        db, current_user.id
    )

    query = db.query(Attendance).filter(
        Attendance.employee_id == employee.id
    )

    if from_date:
        query = query.filter(
            Attendance.attendance_date >= from_date
        )

    if to_date:
        query = query.filter(
            Attendance.attendance_date <= to_date
        )

    return query.order_by(
        Attendance.attendance_date.desc()
    ).all()


# HR / ADMIN VIEW ATTENDANCE RECORDS
@router.get(
    "/",
    response_model=list[AttendanceResponse]
)
def get_all_attendance(
    employee_id: int | None = None,
    attendance_date: date | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("ADMIN", "HR"))
):

    query = db.query(Attendance)

    if employee_id is not None:

        query = query.filter(
            Attendance.employee_id == employee_id
        )

    if attendance_date:

        query = query.filter(
            Attendance.attendance_date == attendance_date
        )

    return query.order_by(
        Attendance.attendance_date.desc(),
        Attendance.employee_id
    ).all()


# CHECK WHETHER DATE IS A WORKING DAY
def is_working_day(current_date: date):

    # Monday = 0
    # Friday = 4
    # Saturday = 5
    # Sunday = 6

    return current_date.weekday() < 5


# CHECK WHETHER EMPLOYEE HAS APPROVED LEAVE
def has_approved_leave(
    employee_leaves,
    current_date: date
):

    return any(
        leave.start_date <= current_date <= leave.end_date
        for leave in employee_leaves
    )


# MONTHLY ATTENDANCE SUMMARY
# HR / ADMIN ONLY
@router.get(
    "/summary/monthly",
    response_model=list[AttendanceSummaryResponse]
)
def get_monthly_attendance_summary(
    month: int,
    year: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):

    # VALIDATE MONTH
    if month < 1 or month > 12:
        raise HTTPException(
            status_code=400,
            detail="Month must be between 1 and 12"
        )

    # VALIDATE YEAR
    if year < 2000 or year > 2100:
        raise HTTPException(
            status_code=400,
            detail="Year must be between 2000 and 2100"
        )

    today = date.today()

    first_day = date(year, month, 1)

    last_day = date(
        year,
        month,
        monthrange(year, month)[1]
    )

    # EXCLUDE FUTURE DATES
    report_end_date = min(last_day, today)

    # GET ALL ACTIVE EMPLOYEES
    employees = (
        db.query(Employee)
        .filter(Employee.is_active == True)
        .order_by(Employee.id)
        .all()
    )

    # GET ATTENDANCE RECORDS
    attendance_records = (
        db.query(Attendance)
        .filter(
            Attendance.attendance_date >= first_day,
            Attendance.attendance_date <= report_end_date
        )
        .all()
    )

    # GET APPROVED LEAVES
    approved_leaves = (
        db.query(Leave)
        .filter(
            Leave.status == "APPROVED",
            Leave.start_date <= report_end_date,
            Leave.end_date >= first_day
        )
        .all()
    )

    # GROUP ATTENDANCE BY EMPLOYEE AND DATE
    records_by_employee = {}

    for record in attendance_records:

        records_by_employee.setdefault(
            record.employee_id, {}
        )[record.attendance_date] = record

    # GROUP APPROVED LEAVES BY EMPLOYEE
    leaves_by_employee = {}

    for leave in approved_leaves:

        leaves_by_employee.setdefault(
            leave.employee_id, []
        ).append(leave)

    summary = []

    # CALCULATE EACH EMPLOYEE'S ATTENDANCE
    for employee in employees:

        records = records_by_employee.get(
            employee.id, {}
        )

        employee_leaves = leaves_by_employee.get(
            employee.id, []
        )

        present_days = 0
        half_days = 0
        absent_days = 0
        late_arrivals = 0
        total_working_hours = 0.0
        total_records = 0

        # EXCLUDE DAYS BEFORE JOINING DATE
        start_date = first_day

        if employee.joining_date:

            start_date = max(
                first_day,
                employee.joining_date
            )

        current_date = start_date

        while current_date <= report_end_date:

            record = records.get(current_date)

            working_day = is_working_day(
                current_date
            )

            approved_leave = has_approved_leave(
                employee_leaves,
                current_date
            )

            # ATTENDANCE RECORD EXISTS
            if record:

                total_records += 1

                if record.late_arrival:

                    late_arrivals += 1

                if record.working_hours is not None:

                    total_working_hours += (
                        record.working_hours
                    )

                # COMPLETED ATTENDANCE
                if record.check_in and record.check_out:

                    if record.status == "PRESENT":

                        present_days += 1

                    elif record.status == "HALF_DAY":

                        half_days += 1

                    elif (
                        record.status == "ABSENT"
                        and working_day
                        and not approved_leave
                    ):

                        absent_days += 1

                # EXPLICIT ABSENT RECORD
                elif (
                    record.status == "ABSENT"
                    and working_day
                    and not approved_leave
                ):

                    absent_days += 1

                # PREVIOUS DAY WITH INCOMPLETE ATTENDANCE
                elif (
                    current_date < today
                    and working_day
                    and not approved_leave
                ):

                    absent_days += 1

            # NO ATTENDANCE RECORD
            else:

                # Count completed working days only.
                # A joining date is required to infer absence.
                if (
                    employee.joining_date is not None
                    and current_date < today
                    and working_day
                    and not approved_leave
                ):

                    absent_days += 1

            current_date += timedelta(days=1)

        # BUILD EMPLOYEE MONTHLY SUMMARY
        summary.append({

            "employee_id": employee.id,

            "month": month,

            "year": year,

            "total_records": total_records,

            "present_days": present_days,

            "half_days": half_days,

            "absent_days": absent_days,

            "late_arrivals": late_arrivals,

            "total_working_hours": round(
                total_working_hours, 2
            )
        })

    return summary