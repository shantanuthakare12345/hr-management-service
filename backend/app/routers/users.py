from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from passlib.context import CryptContext

from app.database import SessionLocal
from app.models.user import User
from app.models.employee import Employee

from app.schemas.user import (
    UserCreate,
    UserResponse,
    UserUpdate,
    UserStatusUpdate,
    UserRoleUpdate,
    UserPasswordReset
)

from app.services.security import require_role


router = APIRouter(
    prefix="/users",
    tags=["User Management"]
)


# =====================================
# PASSWORD HASHING
# =====================================

pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)


# =====================================
# DATABASE CONNECTION
# =====================================

def get_db():

    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


# =====================================
# GET USER OR RETURN 404
# =====================================

def get_user_or_404(db, user_id, lock=False):

    query = db.query(User).filter(
        User.id == user_id
    )

    if lock:
        query = query.with_for_update()

    user = query.first()

    if not user:

        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return user


# =====================================
# LOCK ACTIVE ADMINISTRATORS
# PROTECT AGAINST CONCURRENT UPDATES
# =====================================

def lock_active_admins(db, current_user):

    active_admins = (
        db.query(User)
        .filter(
            User.role == "ADMIN",
            User.is_active == True
        )
        .order_by(User.id)
        .with_for_update()
        .all()
    )

    if not any(
        admin.id == current_user.id
        for admin in active_admins
    ):

        raise HTTPException(
            status_code=403,
            detail="Active administrator access is required"
        )

    return active_admins


# =====================================
# SAVE USER AND HANDLE DATABASE ERRORS
# =====================================

def save_user(db, user):

    try:

        db.add(user)
        db.commit()
        db.refresh(user)

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="User data conflicts with an existing record"
        )

    except Exception:

        db.rollback()
        raise

    return user


# =====================================
# 1. GET ALL USERS
# ADMIN ONLY
# =====================================

@router.get(
    "/",
    response_model=list[UserResponse]
)
def get_users(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN")
    )
):

    return (
        db.query(User)
        .order_by(User.id)
        .all()
    )


# =====================================
# 2. GET USER BY ID
# ADMIN ONLY
# =====================================

@router.get(
    "/{user_id}",
    response_model=UserResponse
)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN")
    )
):

    return get_user_or_404(
        db,
        user_id
    )


# =====================================
# 3. CREATE NEW USER - NEW
# ADMIN ONLY
# =====================================

@router.post(
    "/",
    response_model=UserResponse,
    status_code=201
)
def create_user(
    data: UserCreate,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN")
    )
):

    lock_active_admins(db, current_user)

    # NORMALIZE EMAIL

    email = str(data.email).strip().lower()

    # CHECK DUPLICATE EMAIL

    existing_user = (
        db.query(User)
        .filter(User.email == email)
        .first()
    )

    if existing_user:

        raise HTTPException(
            status_code=409,
            detail="A user with this email already exists"
        )

    # HASH PASSWORD

    hashed_password = pwd_context.hash(
        data.password
    )

    # CREATE USER ACCOUNT

    new_user = User(
        name=data.name.strip(),
        email=email,
        password_hash=hashed_password,
        role=data.role,
        is_active=True
    )

    return save_user(
        db,
        new_user
    )


# =====================================
# 4. UPDATE USER INFORMATION - NEW
# ADMIN ONLY
# =====================================

@router.put(
    "/{user_id}",
    response_model=UserResponse
)
def update_user(
    user_id: int,
    data: UserUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN")
    )
):

    lock_active_admins(db, current_user)

    # GET USER

    user = get_user_or_404(
        db,
        user_id,
        lock=True
    )

    email = str(data.email).strip().lower()

    # CHECK DUPLICATE EMAIL
    # EXCLUDE CURRENT USER

    existing_user = (
        db.query(User)
        .filter(
            User.email == email,
            User.id != user_id
        )
        .first()
    )

    if existing_user:

        raise HTTPException(
            status_code=409,
            detail="Email is already assigned to another user"
        )

    # UPDATE USER INFORMATION

    user.name = data.name.strip()
    user.email = email

    return save_user(
        db,
        user
    )


# =====================================
# 5. UPDATE USER STATUS
# ADMIN ONLY
# =====================================

@router.patch(
    "/{user_id}/status",
    response_model=UserResponse
)
def update_user_status(
    user_id: int,
    data: UserStatusUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN")
    )
):

    active_admins = lock_active_admins(
        db,
        current_user
    )

    user = get_user_or_404(
        db,
        user_id,
        lock=True
    )

    # PREVENT SELF-DEACTIVATION

    if (
        user.id == current_user.id
        and data.is_active is False
    ):

        raise HTTPException(
            status_code=400,
            detail="You cannot deactivate your own account"
        )

    # PROTECT LAST ACTIVE ADMINISTRATOR

    if (
        user.role == "ADMIN"
        and user.is_active
        and data.is_active is False
    ):

        if len(active_admins) <= 1:

            raise HTTPException(
                status_code=400,
                detail="Cannot deactivate the last active administrator"
            )

    # UPDATE ACCOUNT STATUS

    user.is_active = data.is_active

    return save_user(
        db,
        user
    )


# =====================================
# 6. UPDATE USER ROLE
# ADMIN ONLY
# =====================================

@router.patch(
    "/{user_id}/role",
    response_model=UserResponse
)
def update_user_role(
    user_id: int,
    data: UserRoleUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN")
    )
):

    active_admins = lock_active_admins(
        db,
        current_user
    )

    user = get_user_or_404(
        db,
        user_id,
        lock=True
    )

    # PREVENT SELF-DEMOTION

    if (
        user.id == current_user.id
        and data.role != "ADMIN"
    ):

        raise HTTPException(
            status_code=400,
            detail="You cannot remove your own ADMIN role"
        )

    # PROTECT LAST ACTIVE ADMINISTRATOR

    if (
        user.role == "ADMIN"
        and user.is_active
        and data.role != "ADMIN"
    ):

        if len(active_admins) <= 1:

            raise HTTPException(
                status_code=400,
                detail="Cannot remove the role of the last active administrator"
            )

    # CHECK EMPLOYEE ACCOUNT ASSOCIATION

    linked_employee = (
        db.query(Employee)
        .filter(
            Employee.user_id == user_id
        )
        .first()
    )

    # LINKED EMPLOYEE MUST RETAIN EMPLOYEE ROLE

    if (
        linked_employee
        and data.role != "EMPLOYEE"
    ):

        raise HTTPException(
            status_code=400,
            detail=(
                "Cannot change role of a user linked "
                "to an employee record"
            )
        )

    # UPDATE USER ROLE

    user.role = data.role

    return save_user(
        db,
        user
    )


# =====================================
# 7. RESET USER PASSWORD - NEW
# ADMIN ONLY
# =====================================

@router.put(
    "/{user_id}/reset-password"
)
def reset_user_password(
    user_id: int,
    data: UserPasswordReset,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN")
    )
):

    lock_active_admins(db, current_user)

    # GET USER ACCOUNT

    user = get_user_or_404(
        db,
        user_id,
        lock=True
    )

    # HASH NEW PASSWORD

    user.password_hash = pwd_context.hash(
        data.new_password
    )

    # SAVE NEW PASSWORD

    save_user(db, user)

    return {
        "message": "Password reset successfully",
        "user_id": user.id
    }