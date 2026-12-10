
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import SessionLocal
from app.models.department import Department
from app.schemas.department import (
    DepartmentCreate,
    DepartmentUpdate,
    DepartmentResponse
)
from app.services.security import require_role


router = APIRouter(
    prefix="/departments",
    tags=["Departments"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# =====================================
# CREATE DEPARTMENT
# =====================================

@router.post(
    "/",
    response_model=DepartmentResponse,
    status_code=201
)
def create_department(
    department_data: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("ADMIN", "HR"))
):
    existing_code = (
        db.query(Department)
        .filter(
            Department.department_code
            == department_data.department_code
        )
        .first()
    )

    if existing_code:
        raise HTTPException(
            status_code=400,
            detail="Department code already exists"
        )

    existing_name = (
        db.query(Department)
        .filter(
            Department.department_name
            == department_data.department_name
        )
        .first()
    )

    if existing_name:
        raise HTTPException(
            status_code=400,
            detail="Department name already exists"
        )

    new_department = Department(
        department_code=department_data.department_code,
        department_name=department_data.department_name,
        description=department_data.description,
        is_active=True
    )

    db.add(new_department)
    db.commit()
    db.refresh(new_department)

    return new_department


# =====================================
# GET ACTIVE DEPARTMENTS
# EXISTING ENDPOINT - UNCHANGED
# =====================================

@router.get(
    "/",
    response_model=list[DepartmentResponse]
)
def get_departments(
    db: Session = Depends(get_db),
    current_user=Depends(require_role("ADMIN", "HR"))
):
    departments = (
        db.query(Department)
        .filter(Department.is_active.is_(True))
        .all()
    )

    return departments


# =====================================
# GET DEPARTMENTS FOR MANAGEMENT GRID
# SEARCH + FILTER + PAGINATION
# =====================================

@router.get("/management")
def get_departments_management(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=100),
    search: str = "",
    is_active: bool | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("ADMIN", "HR"))
):
    query = db.query(Department)

    # Search by code or name
    if search.strip():
        search_value = f"%{search.strip()}%"

        query = query.filter(
            or_(
                Department.department_code.ilike(search_value),
                Department.department_name.ilike(search_value)
            )
        )

    # Filter by active/inactive status
    if is_active is not None:
        query = query.filter(
            Department.is_active == is_active
        )

    # Count records after filtering
    total_departments = query.count()

    # Calculate total pages
    total_pages = (
        total_departments + limit - 1
    ) // limit

    # Apply pagination
    departments = (
        query
        .order_by(Department.id.asc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    return {
        "total_departments": total_departments,
        "current_page": page,
        "page_size": limit,
        "total_pages": total_pages,
        "departments": [
            DepartmentResponse.model_validate(
                department
            ).model_dump()
            for department in departments
        ]
    }


# =====================================
# GET DEPARTMENT BY ID
# ACTIVE AND INACTIVE
# =====================================

@router.get(
    "/{department_id}",
    response_model=DepartmentResponse
)
def get_department(
    department_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("ADMIN", "HR"))
):
    department = (
        db.query(Department)
        .filter(Department.id == department_id)
        .first()
    )

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found"
        )

    return department


# =====================================
# UPDATE DEPARTMENT
# SUPPORTS ACTIVATION / DEACTIVATION
# =====================================

@router.put(
    "/{department_id}",
    response_model=DepartmentResponse
)
def update_department(
    department_id: int,
    department_data: DepartmentUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("ADMIN", "HR"))
):
    department = (
        db.query(Department)
        .filter(Department.id == department_id)
        .first()
    )

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found"
        )

    update_data = department_data.model_dump(
        exclude_unset=True
    )

    # Check duplicate department name
    new_name = update_data.get("department_name")

    if new_name is not None:
        existing_name = (
            db.query(Department)
            .filter(
                Department.department_name == new_name,
                Department.id != department_id
            )
            .first()
        )

        if existing_name:
            raise HTTPException(
                status_code=400,
                detail="Department name already exists"
            )

    # Update supplied fields
    for field, value in update_data.items():
        setattr(department, field, value)

    db.commit()
    db.refresh(department)

    return department


# =====================================
# DELETE DEPARTMENT (SOFT DELETE)
# =====================================

@router.delete("/{department_id}")
def delete_department(
    department_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("ADMIN", "HR"))
):
    department = (
        db.query(Department)
        .filter(Department.id == department_id)
        .first()
    )

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found"
        )

    if not department.is_active:
        raise HTTPException(
            status_code=400,
            detail="Department is already inactive"
        )

    department.is_active = False

    db.commit()
    db.refresh(department)

    return {
        "message": "Department deactivated successfully",
        "department_id": department.id,
        "is_active": department.is_active
    }
