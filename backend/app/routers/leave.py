
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.leave import Leave
from app.models.employee import Employee
from app.models.leave_balance import LeaveBalance
from app.schemas.leave import (
    LeaveCreate,
    LeaveReview,
    LeaveResponse
)
from app.services.security import require_role


router = APIRouter(
    prefix="/leaves",
    tags=["Leave Management"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# COUNT CALENDAR DAYS SEPARATELY FOR EACH YEAR
def days_by_year(
    start_date: date,
    end_date: date
) -> dict[int, int]:
    result = {}
    current_date = start_date

    while current_date <= end_date:
        year_end = date(current_date.year, 12, 31)
        segment_end = min(end_date, year_end)

        result[current_date.year] = (
            result.get(current_date.year, 0)
            + (segment_end - current_date).days
            + 1
        )

        current_date = segment_end + timedelta(days=1)

    return result


# COUNT DAYS RESERVED BY OTHER PENDING REQUESTS
def get_pending_days(
    db: Session,
    employee_id: int,
    leave_type: str,
    year: int
) -> int:
    year_start = date(year, 1, 1)
    year_end = date(year, 12, 31)

    pending_requests = (
        db.query(Leave)
        .filter(
            Leave.employee_id == employee_id,
            Leave.leave_type == leave_type,
            Leave.status == "PENDING",
            Leave.start_date <= year_end,
            Leave.end_date >= year_start
        )
        .all()
    )

    total_days = 0

    for request in pending_requests:
        overlap_start = max(request.start_date, year_start)
        overlap_end = min(request.end_date, year_end)

        if overlap_start <= overlap_end:
            total_days += (
                (overlap_end - overlap_start).days + 1
            )

    return total_days


# APPLY FOR LEAVE
# ADMIN / HR can apply for any active employee.
# EMPLOYEE can apply only for their own linked record.
@router.post(
    "/",
    response_model=LeaveResponse,
    status_code=201
)
def apply_for_leave(
    leave_data: LeaveCreate,
    employee_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR", "EMPLOYEE")
    )
):
    employee = (
        db.query(Employee)
        .filter(
            Employee.id == employee_id,
            Employee.is_active == True
        )
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found or inactive"
        )

    # Employees can apply only for their own record
    if current_user.role == "EMPLOYEE":
        if employee.user_id != current_user.id:
            raise HTTPException(
                status_code=403,
                detail=(
                    "You can apply for leave only "
                    "for your own employee record"
                )
            )

    if leave_data.start_date < date.today():
        raise HTTPException(
            status_code=400,
            detail="Leave start date cannot be in the past"
        )

    if leave_data.end_date < leave_data.start_date:
        raise HTTPException(
            status_code=400,
            detail="End date cannot be before start date"
        )

    leave_type = leave_data.leave_type.upper()

    # Prevent overlapping pending or approved requests
    overlapping_leave = (
        db.query(Leave)
        .filter(
            Leave.employee_id == employee_id,
            Leave.status.in_(["PENDING", "APPROVED"]),
            Leave.start_date <= leave_data.end_date,
            Leave.end_date >= leave_data.start_date
        )
        .first()
    )

    if overlapping_leave:
        raise HTTPException(
            status_code=400,
            detail=(
                "You already have a pending or approved "
                "leave request for overlapping dates"
            )
        )

    # Check available balance before creating request
    requested_days_by_year = days_by_year(
        leave_data.start_date,
        leave_data.end_date
    )

    for year, requested_days in requested_days_by_year.items():
        balance = (
            db.query(LeaveBalance)
            .filter(
                LeaveBalance.employee_id == employee_id,
                LeaveBalance.leave_type == leave_type,
                LeaveBalance.year == year
            )
            .first()
        )

        if not balance:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"No {leave_type} leave balance "
                    f"configured for {year}"
                )
            )

        pending_days = get_pending_days(
            db=db,
            employee_id=employee_id,
            leave_type=leave_type,
            year=year
        )

        available_days = (
            balance.annual_allowance
            - balance.leaves_taken
            - pending_days
        )

        if requested_days > available_days:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Insufficient {leave_type} leave balance "
                    f"for {year}. Available: "
                    f"{max(0, available_days)}, "
                    f"requested: {requested_days} days"
                )
            )

    new_leave = Leave(
        employee_id=employee_id,
        leave_type=leave_type,
        start_date=leave_data.start_date,
        end_date=leave_data.end_date,
        reason=leave_data.reason,
        status="PENDING"
    )

    try:
        db.add(new_leave)
        db.commit()
        db.refresh(new_leave)
    except Exception:
        db.rollback()
        raise

    return new_leave


# GET ALL LEAVE REQUESTS
# HR / ADMIN ONLY
@router.get(
    "/",
    response_model=list[LeaveResponse]
)
def get_all_leaves(
    status: str | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):
    query = db.query(Leave)

    if status:
        status = status.upper()

        if status not in (
            "PENDING",
            "APPROVED",
            "REJECTED",
            "CANCELLED"
        ):
            raise HTTPException(
                status_code=400,
                detail="Invalid leave status"
            )

        query = query.filter(
            Leave.status == status
        )

    return query.order_by(
        Leave.id.desc()
    ).all()


# GET MY OWN LEAVE REQUESTS
# EMPLOYEE ONLY
@router.get(
    "/my",
    response_model=list[LeaveResponse]
)
def get_my_leaves(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("EMPLOYEE")
    )
):
    employee = (
        db.query(Employee)
        .filter(
            Employee.user_id == current_user.id,
            Employee.is_active == True
        )
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="No employee record linked to this account"
        )

    return (
        db.query(Leave)
        .filter(
            Leave.employee_id == employee.id
        )
        .order_by(
            Leave.id.desc()
        )
        .all()
    )


# CANCEL OWN PENDING LEAVE REQUEST
# EMPLOYEE ONLY
@router.put(
    "/my/{leave_id}/cancel",
    response_model=LeaveResponse
)
def cancel_my_leave(
    leave_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("EMPLOYEE")
    )
):
    employee = (
        db.query(Employee)
        .filter(
            Employee.user_id == current_user.id,
            Employee.is_active == True
        )
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="No employee record linked to this account"
        )

    leave = (
        db.query(Leave)
        .filter(
            Leave.id == leave_id,
            Leave.employee_id == employee.id
        )
        .first()
    )

    if not leave:
        raise HTTPException(
            status_code=404,
            detail="Leave request not found"
        )

    if leave.status != "PENDING":
        raise HTTPException(
            status_code=400,
            detail="Only pending leave requests can be cancelled"
        )

    leave.status = "CANCELLED"

    db.commit()
    db.refresh(leave)

    return leave


# APPROVE OR REJECT LEAVE
# HR / ADMIN ONLY
@router.put(
    "/{leave_id}/review",
    response_model=LeaveResponse
)
def review_leave(
    leave_id: int,
    review_data: LeaveReview,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):
    leave = (
        db.query(Leave)
        .filter(Leave.id == leave_id)
        .first()
    )

    if not leave:
        raise HTTPException(
            status_code=404,
            detail="Leave request not found"
        )

    if leave.status != "PENDING":
        raise HTTPException(
            status_code=400,
            detail="Leave request has already been reviewed"
        )

    # Deduct balance only when approving
    if review_data.status == "APPROVED":
        requested_days_by_year = days_by_year(
            leave.start_date,
            leave.end_date
        )

        balances_to_update = []

        # Check every year before changing any balance
        for year, requested_days in requested_days_by_year.items():
            balance = (
                db.query(LeaveBalance)
                .filter(
                    LeaveBalance.employee_id == leave.employee_id,
                    LeaveBalance.leave_type == leave.leave_type.upper(),
                    LeaveBalance.year == year
                )
                .with_for_update()
                .first()
            )

            if not balance:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"No {leave.leave_type.upper()} "
                        f"leave balance configured for {year}"
                    )
                )

            available_days = (
                balance.annual_allowance - balance.leaves_taken
            )

            if requested_days > available_days:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Insufficient {leave.leave_type.upper()} "
                        f"leave balance for {year}. "
                        f"Available: {max(0, available_days)}, "
                        f"required: {requested_days} days"
                    )
                )

            balances_to_update.append(
                (balance, requested_days)
            )

        # Deduct once after all balance checks pass
        for balance, requested_days in balances_to_update:
            balance.leaves_taken += requested_days

    leave.status = review_data.status
    leave.review_comment = review_data.review_comment
    leave.reviewed_by = current_user.id

    try:
        db.commit()
        db.refresh(leave)
    except Exception:
        db.rollback()
        raise

    return leave


# =====================================
# CANCEL APPROVED LEAVE
# ADMIN / HR ONLY
# =====================================

@router.put(
    "/{leave_id}/cancel-approved",
    response_model=LeaveResponse
)
def cancel_approved_leave(
    leave_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):
    try:
        # Step 1: Find and lock leave request
        leave = (
            db.query(Leave)
            .filter(Leave.id == leave_id)
            .with_for_update()
            .first()
        )

        if not leave:
            raise HTTPException(
                status_code=404,
                detail="Leave request not found"
            )

        # Step 2: Allow only approved leave
        if leave.status != "APPROVED":
            raise HTTPException(
                status_code=400,
                detail="Only approved leave can be cancelled"
            )

        # Step 3: Prevent cancellation of completed past leaves
        today = date.today()

        if leave.end_date < today:
            raise HTTPException(
                status_code=400,
                detail="Completed past leaves cannot be cancelled"
            )

        # Step 4: Calculate leave days by year
        requested_days_by_year = days_by_year(
            leave.start_date,
            leave.end_date
        )

        balances_to_update = []

        # Step 5: Find and lock leave balances
        for year, days in sorted(
            requested_days_by_year.items()
        ):
            balance = (
                db.query(LeaveBalance)
                .filter(
                    LeaveBalance.employee_id == leave.employee_id,
                    LeaveBalance.leave_type == leave.leave_type.upper(),
                    LeaveBalance.year == year
                )
                .with_for_update()
                .first()
            )

            if not balance:
                raise HTTPException(
                    status_code=400,
                    detail=f"Leave balance not found for {year}"
                )

            if balance.leaves_taken < days:
                raise HTTPException(
                    status_code=409,
                    detail=(
                        f"Cannot restore {days} days for {year}. "
                        "Leave balance data is inconsistent"
                    )
                )

            balances_to_update.append((balance, days))

        # Step 6: Restore leave balance
        for balance, days in balances_to_update:
            balance.leaves_taken -= days

        # Step 7: Update leave status
        leave.status = "CANCELLED"

        # Step 8: Save changes
        db.commit()
        db.refresh(leave)

        return leave

    except Exception:
        db.rollback()
        raise
