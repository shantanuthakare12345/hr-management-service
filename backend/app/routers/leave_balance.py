
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.employee import Employee
from app.models.leave import Leave
from app.models.leave_balance import LeaveBalance

from app.schemas.leave_balance import (
    LeaveBalanceCreate,
    LeaveBalanceResponse,
    LeaveBalanceUpdate
)

from app.services.security import require_role
from app.routers.leave import get_pending_days


router = APIRouter(
    prefix="/leave-balances",
    tags=["Leave Balance Management"]
)


# =====================================
# DATABASE SESSION
# =====================================

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# =====================================
# ASSIGN LEAVE BALANCE
# ADMIN / HR ONLY
# =====================================

@router.post(
    "/",
    response_model=LeaveBalanceResponse,
    status_code=201
)
def create_leave_balance(
    balance_data: LeaveBalanceCreate,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):
    employee = (
        db.query(Employee)
        .filter(
            Employee.id == balance_data.employee_id,
            Employee.is_active == True
        )
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found or inactive"
        )

    leave_type = balance_data.leave_type.strip().upper()

    existing_balance = (
        db.query(LeaveBalance)
        .filter(
            LeaveBalance.employee_id == balance_data.employee_id,
            LeaveBalance.leave_type == leave_type,
            LeaveBalance.year == balance_data.year
        )
        .first()
    )

    if existing_balance:
        raise HTTPException(
            status_code=409,
            detail=(
                "Leave balance already exists for this employee, "
                "leave type, and year"
            )
        )

    new_balance = LeaveBalance(
        employee_id=balance_data.employee_id,
        leave_type=leave_type,
        year=balance_data.year,
        annual_allowance=balance_data.annual_allowance,
        leaves_taken=0
    )

    try:
        db.add(new_balance)
        db.commit()
        db.refresh(new_balance)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail=(
                "Leave balance already exists for this employee, "
                "leave type, and year"
            )
        )

    except Exception:
        db.rollback()
        raise

    return new_balance


# =====================================
# VIEW ALL LEAVE BALANCES
# ADMIN / HR ONLY
# =====================================

@router.get(
    "/",
    response_model=list[LeaveBalanceResponse]
)
def get_all_leave_balances(
    employee_id: int | None = None,
    year: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):
    query = db.query(LeaveBalance)

    if employee_id is not None:
        query = query.filter(
            LeaveBalance.employee_id == employee_id
        )

    if year is not None:
        query = query.filter(
            LeaveBalance.year == year
        )

    return (
        query.order_by(
            LeaveBalance.employee_id,
            LeaveBalance.leave_type
        )
        .all()
    )


# =====================================
# VIEW MY OWN LEAVE BALANCES
# EMPLOYEE ONLY
# =====================================

@router.get(
    "/my",
    response_model=list[LeaveBalanceResponse]
)
def get_my_leave_balances(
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
        db.query(LeaveBalance)
        .filter(
            LeaveBalance.employee_id == employee.id
        )
        .order_by(
            LeaveBalance.year.desc(),
            LeaveBalance.leave_type
        )
        .all()
    )


# =====================================
# UPDATE LEAVE BALANCE
# ADMIN / HR ONLY
# =====================================

@router.put(
    "/{balance_id}",
    response_model=LeaveBalanceResponse
)
def update_leave_balance(
    balance_id: int,
    balance_data: LeaveBalanceUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):
    try:
        balance = (
            db.query(LeaveBalance)
            .filter(
                LeaveBalance.id == balance_id
            )
            .with_for_update()
            .first()
        )

        if not balance:
            raise HTTPException(
                status_code=404,
                detail="Leave balance not found"
            )

        # Check already consumed leave days
        if balance_data.annual_allowance < balance.leaves_taken:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Annual allowance cannot be less "
                    "than leaves already taken"
                )
            )

        # Check pending leave reservations
        pending_days = get_pending_days(
            db=db,
            employee_id=balance.employee_id,
            leave_type=balance.leave_type,
            year=balance.year
        )

        minimum_allowance = (
            balance.leaves_taken + pending_days
        )

        if balance_data.annual_allowance < minimum_allowance:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Annual allowance cannot be less than "
                    "used and pending leave days "
                    f"({minimum_allowance})"
                )
            )

        # Update annual allowance
        balance.annual_allowance = (
            balance_data.annual_allowance
        )

        db.commit()
        db.refresh(balance)

        return balance

    except Exception:
        db.rollback()
        raise


# =====================================
# DELETE LEAVE BALANCE
# ADMIN / HR ONLY
# =====================================

@router.delete(
    "/{balance_id}",
    status_code=204
)
def delete_leave_balance(
    balance_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):
    try:
        # Lock the balance record
        balance = (
            db.query(LeaveBalance)
            .filter(
                LeaveBalance.id == balance_id
            )
            .with_for_update()
            .first()
        )

        # Check balance exists
        if not balance:
            raise HTTPException(
                status_code=404,
                detail="Leave balance not found"
            )

        # =====================================
        # CHECK USED LEAVES
        # =====================================

        if balance.leaves_taken > 0:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Cannot delete leave balance because "
                    "leaves have already been taken"
                )
            )

        # =====================================
        # CHECK PENDING LEAVES
        # =====================================

        pending_days = get_pending_days(
            db=db,
            employee_id=balance.employee_id,
            leave_type=balance.leave_type,
            year=balance.year
        )

        if pending_days > 0:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Cannot delete leave balance because "
                    "pending leave requests exist"
                )
            )

        # =====================================
        # CHECK HISTORICAL LEAVE REQUESTS
        # =====================================

        year_start = date(balance.year, 1, 1)
        year_end = date(balance.year, 12, 31)

        existing_leave = (
            db.query(Leave)
            .filter(
                Leave.employee_id == balance.employee_id,
                Leave.leave_type == balance.leave_type,
                Leave.start_date <= year_end,
                Leave.end_date >= year_start
            )
            .first()
        )

        if existing_leave:
            raise HTTPException(
                status_code=409,
                detail=(
                    "Cannot delete leave balance because "
                    "leave request history exists for "
                    "this employee, leave type, and year"
                )
            )

        # =====================================
        # DELETE BALANCE
        # =====================================

        db.delete(balance)
        db.commit()

    except Exception:
        db.rollback()
        raise
