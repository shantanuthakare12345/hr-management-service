from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import SessionLocal
from app.models.employee import Employee
from app.models.department import Department
from app.models.user import User

from app.schemas.employee import (
    EmployeeCreate,
    EmployeeUpdate,
    EmployeeResponse,
    EmployeePaginatedResponse
)

from app.services.security import require_role


router = APIRouter(
    prefix="/employees",
    tags=["Employees"]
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
# VALIDATE DEPARTMENT
# =====================================

def validate_department(
    department_id: int | None,
    db: Session
):

    if department_id is None:
        return

    department = (
        db.query(Department)
        .filter(
            Department.id == department_id,
            Department.is_active == True
        )
        .first()
    )

    if not department:
        raise HTTPException(
            status_code=400,
            detail="Department not found or inactive"
        )


# =====================================
# VALIDATE USER ACCOUNT LINK
# =====================================

def validate_user_link(
    user_id: int,
    employee_id: int,
    db: Session
):

    # Check whether the user exists

    user = (
        db.query(User)
        .filter(User.id == user_id)
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User account not found"
        )

    # Check user role

    if user.role != "EMPLOYEE":
        raise HTTPException(
            status_code=400,
            detail="Only EMPLOYEE users can be linked"
        )

    # Check whether the account is active

    if not user.is_active:
        raise HTTPException(
            status_code=400,
            detail="Cannot link an inactive user account"
        )

    # Check whether the user is already linked

    existing_link = (
        db.query(Employee)
        .filter(
            Employee.user_id == user_id,
            Employee.id != employee_id
        )
        .first()
    )

    if existing_link:
        raise HTTPException(
            status_code=400,
            detail=(
                "User account is already linked "
                "to another employee"
            )
        )


# =====================================
# NEW: GET LOGGED-IN EMPLOYEE PROFILE
# =====================================

@router.get("/me")
def get_my_profile(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("EMPLOYEE")
    )
):

    # Find employee linked to logged-in user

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
            detail="Active employee profile not found"
        )

    # Get employee department

    department = None

    if employee.department_id is not None:

        department = (
            db.query(Department)
            .filter(
                Department.id == employee.department_id
            )
            .first()
        )

    # Generate employee full name

    full_name = " ".join(
        filter(
            None,
            [
                employee.first_name,
                employee.last_name
            ]
        )
    )

    # Return employee profile information

    return {
        "id": employee.id,
        "employee_code": employee.employee_code,
        "name": full_name,
        "first_name": employee.first_name,
        "last_name": employee.last_name,
        "email": employee.email,
        "phone": employee.phone,
        "designation": employee.designation,
        "department_id": employee.department_id,

        "department": (
            department.name
            if department
            else None
        ),

        "joining_date": employee.joining_date,
        "is_active": employee.is_active
    }


# =====================================
# CREATE EMPLOYEE
# =====================================

@router.post(
    "/",
    response_model=EmployeeResponse
)
def create_employee(
    employee_data: EmployeeCreate,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):

    # Check duplicate employee code

    existing_employee = (
        db.query(Employee)
        .filter(
            Employee.employee_code
            == employee_data.employee_code
        )
        .first()
    )

    if existing_employee:
        raise HTTPException(
            status_code=400,
            detail="Employee code already exists"
        )

    # Check duplicate email

    existing_email = (
        db.query(Employee)
        .filter(
            Employee.email == employee_data.email
        )
        .first()
    )

    if existing_email:
        raise HTTPException(
            status_code=400,
            detail="Employee email already exists"
        )

    # Validate department

    validate_department(
        employee_data.department_id,
        db
    )

    # Create employee

    new_employee = Employee(
        employee_code=employee_data.employee_code,
        first_name=employee_data.first_name,
        last_name=employee_data.last_name,
        email=employee_data.email,
        phone=employee_data.phone,
        joining_date=employee_data.joining_date,
        designation=employee_data.designation,
        department_id=employee_data.department_id,
        is_active=True
    )

    db.add(new_employee)

    try:
        db.commit()

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Employee code or email already exists"
        )

    db.refresh(new_employee)

    return new_employee


# =====================================
# GET EMPLOYEES WITH SEARCH,
# FILTERS AND PAGINATION
# =====================================

@router.get(
    "/",
    response_model=EmployeePaginatedResponse
)
def get_employees(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    search: str | None = None,
    department_id: int | None = None,
    designation: str | None = None,
    is_active: bool | None = None,

    db: Session = Depends(get_db),

    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):

    query = db.query(Employee)

    # =====================================
    # SEARCH BY NAME, CODE OR EMAIL
    # =====================================

    if search:

        search_term = f"%{search}%"

        query = query.filter(
            (Employee.first_name.ilike(search_term)) |
            (Employee.last_name.ilike(search_term)) |
            (Employee.employee_code.ilike(search_term)) |
            (Employee.email.ilike(search_term))
        )

    # =====================================
    # FILTER BY DEPARTMENT
    # =====================================

    if department_id is not None:

        query = query.filter(
            Employee.department_id == department_id
        )

    # =====================================
    # FILTER BY DESIGNATION
    # =====================================

    if designation:

        query = query.filter(
            Employee.designation.ilike(
                f"%{designation}%"
            )
        )

    # =====================================
    # FILTER BY ACTIVE / INACTIVE
    # =====================================

    if is_active is not None:

        query = query.filter(
            Employee.is_active == is_active
        )

    # =====================================
    # TOTAL MATCHING EMPLOYEES
    # =====================================

    total_employees = query.count()

    # =====================================
    # TOTAL PAGES
    # =====================================

    total_pages = (
        total_employees + limit - 1
    ) // limit

    # =====================================
    # PAGINATION
    # =====================================

    offset = (page - 1) * limit

    employees = (
        query
        .order_by(Employee.id)
        .offset(offset)
        .limit(limit)
        .all()
    )

    return {
        "total_employees": total_employees,
        "current_page": page,
        "page_size": limit,
        "total_pages": total_pages,
        "employees": employees
    }


# =====================================
# UPDATE EMPLOYEE
# =====================================

@router.put(
    "/{employee_id}",
    response_model=EmployeeResponse
)
def update_employee(
    employee_id: int,
    employee_data: EmployeeUpdate,

    db: Session = Depends(get_db),

    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):

    # Find employee

    employee = (
        db.query(Employee)
        .filter(
            Employee.id == employee_id
        )
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found"
        )

    # Update only supplied fields

    update_data = employee_data.model_dump(
        exclude_unset=True
    )

    # =====================================
    # VALIDATE USER LINK
    # =====================================

    if (
        "user_id" in update_data
        and update_data["user_id"] is not None
    ):

        validate_user_link(
            user_id=update_data["user_id"],
            employee_id=employee_id,
            db=db
        )

    # =====================================
    # VALIDATE EMAIL
    # =====================================

    if "email" in update_data and update_data["email"]:

        existing_email = (
            db.query(Employee)
            .filter(
                Employee.email == update_data["email"],
                Employee.id != employee_id
            )
            .first()
        )

        if existing_email:
            raise HTTPException(
                status_code=400,
                detail="Employee email already exists"
            )

    # =====================================
    # VALIDATE DEPARTMENT
    # =====================================

    if "department_id" in update_data:

        validate_department(
            update_data["department_id"],
            db
        )

    # =====================================
    # UPDATE ONLY PROVIDED FIELDS
    # =====================================

    for field, value in update_data.items():

        setattr(employee, field, value)

    # =====================================
    # SAVE CHANGES
    # =====================================

    try:

        db.commit()

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail=(
                "Employee update conflicts with "
                "an existing database record"
            )
        )

    db.refresh(employee)

    return employee


# =====================================
# GET EMPLOYEE BY ID
# =====================================

@router.get(
    "/{employee_id}",
    response_model=EmployeeResponse
)
def get_employee(
    employee_id: int,

    db: Session = Depends(get_db),

    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):

    employee = (
        db.query(Employee)
        .filter(
            Employee.id == employee_id
        )
        .first()
    )

    if not employee:

        raise HTTPException(
            status_code=404,
            detail="Employee not found"
        )

    return employee


# =====================================
# DELETE EMPLOYEE (SOFT DELETE)
# =====================================

@router.delete("/{employee_id}")
def delete_employee(
    employee_id: int,

    db: Session = Depends(get_db),

    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):

    employee = (
        db.query(Employee)
        .filter(
            Employee.id == employee_id
        )
        .first()
    )

    if not employee:

        raise HTTPException(
            status_code=404,
            detail="Employee not found"
        )

    if not employee.is_active:

        raise HTTPException(
            status_code=400,
            detail="Employee is already inactive"
        )

    # Soft delete

    employee.is_active = False

    db.commit()
    db.refresh(employee)

    return {
        "message": "Employee deactivated successfully",
        "employee_id": employee.id,
        "is_active": employee.is_active
    }