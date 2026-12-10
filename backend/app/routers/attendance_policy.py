
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.attendance_policy import AttendancePolicy
from app.schemas.attendance_policy import (
    AttendancePolicyCreate,
    AttendancePolicyUpdate,
    AttendancePolicyResponse
)
from app.services.security import require_role


router = APIRouter(
    prefix="/attendance-policies",
    tags=["Attendance Policy Management"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# GET ACTIVE POLICY HELPER
def find_active_policy(db: Session):
    policy = (
        db.query(AttendancePolicy)
        .filter(AttendancePolicy.is_active == True)
        .order_by(AttendancePolicy.id.desc())
        .first()
    )

    if not policy:
        raise HTTPException(
            status_code=404,
            detail="No active attendance policy configured"
        )

    return policy


# CREATE ATTENDANCE POLICY
# HR / ADMIN ONLY
@router.post(
    "/",
    response_model=AttendancePolicyResponse,
    status_code=201
)
def create_attendance_policy(
    policy_data: AttendancePolicyCreate,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):
    # Deactivate existing active policies
    active_policies = (
        db.query(AttendancePolicy)
        .filter(AttendancePolicy.is_active == True)
        .all()
    )

    for policy in active_policies:
        policy.is_active = False

    new_policy = AttendancePolicy(
        full_day_hours=policy_data.full_day_hours,
        half_day_hours=policy_data.half_day_hours,
        check_in_deadline=policy_data.check_in_deadline,
        grace_period_minutes=policy_data.grace_period_minutes,
        is_active=True,
        updated_by=current_user.id
    )

    try:
        db.add(new_policy)
        db.commit()
        db.refresh(new_policy)
    except Exception:
        db.rollback()
        raise

    return new_policy


# GET ALL ATTENDANCE POLICIES
# HR / ADMIN ONLY
@router.get(
    "/",
    response_model=list[AttendancePolicyResponse]
)
def get_attendance_policies(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):
    return (
        db.query(AttendancePolicy)
        .order_by(AttendancePolicy.id.desc())
        .all()
    )


# GET ACTIVE ATTENDANCE POLICY
# HR / ADMIN ONLY
@router.get(
    "/active",
    response_model=AttendancePolicyResponse
)
def get_active_attendance_policy(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):
    return find_active_policy(db)


# EMPLOYEE VIEW ACTIVE ATTENDANCE POLICY
# READ ONLY
@router.get(
    "/my-policy",
    response_model=AttendancePolicyResponse
)
def get_employee_attendance_policy(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("EMPLOYEE")
    )
):
    return find_active_policy(db)


# UPDATE ATTENDANCE POLICY
# HR / ADMIN ONLY
@router.put(
    "/{policy_id}",
    response_model=AttendancePolicyResponse
)
def update_attendance_policy(
    policy_id: int,
    policy_data: AttendancePolicyUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):
    policy = (
        db.query(AttendancePolicy)
        .filter(AttendancePolicy.id == policy_id)
        .first()
    )

    if not policy:
        raise HTTPException(
            status_code=404,
            detail="Attendance policy not found"
        )

    updates = policy_data.model_dump(exclude_unset=True)

    # Ignore null values; policy fields remain unchanged
    updates = {
        key: value
        for key, value in updates.items()
        if value is not None
    }

    new_full_day_hours = updates.get(
        "full_day_hours",
        policy.full_day_hours
    )
    new_half_day_hours = updates.get(
        "half_day_hours",
        policy.half_day_hours
    )

    if new_half_day_hours > new_full_day_hours:
        raise HTTPException(
            status_code=400,
            detail="Half-day hours cannot exceed full-day hours"
        )

    # Allow only one active policy at a time
    if updates.get("is_active") is True:
        other_active_policies = (
            db.query(AttendancePolicy)
            .filter(
                AttendancePolicy.is_active == True,
                AttendancePolicy.id != policy_id
            )
            .all()
        )

        for other_policy in other_active_policies:
            other_policy.is_active = False

    for field, value in updates.items():
        setattr(policy, field, value)

    policy.updated_by = current_user.id

    try:
        db.commit()
        db.refresh(policy)
    except Exception:
        db.rollback()
        raise

    return policy
