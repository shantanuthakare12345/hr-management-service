import logging

from pathlib import Path
from uuid import uuid4
from io import BytesIO
from datetime import date, timedelta
from math import ceil

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    UploadFile,
    File
)

from fastapi.responses import FileResponse

from sqlalchemy import or_, func
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from PIL import (
    Image,
    ImageOps,
    UnidentifiedImageError
)

from app.database import SessionLocal

from app.models.employee import Employee
from app.models.department import Department
from app.models.user import User

from app.schemas.employee import (
    EmployeeCreate,
    EmployeeUpdate,
    EmployeeResponse,
    EmployeePaginatedResponse,
    EmployeeProfileResponse,
    EmployeeProfileUpdate,
    EmployeeProfileUpdateResponse,
    EmployeePhotoResponse,
    EmployeeBirthdaySettings,
    EmployeeBirthdaySettingsResponse,

    # People Directory schemas

    EmployeeDirectoryResponse,
    EmployeeDirectorySummary,
    DirectoryDepartmentResponse,
    EmployeeDirectoryFilters,
    EmployeeDirectoryPaginatedResponse,

    # Birthday schemas

    EmployeeBirthdayResponse,
    EmployeeBirthdayDashboardResponse
)

from app.services.security import require_role


router = APIRouter(
    prefix="/employees",
    tags=["Employees"]
)

logger = logging.getLogger(__name__)


# =====================================
# PROFILE PHOTO CONFIGURATION
# =====================================

BASE_DIR = Path(__file__).resolve().parents[2]

PHOTO_DIR = BASE_DIR / "uploads" / "profile_photos"

PHOTO_DIR.mkdir(
    parents=True,
    exist_ok=True
)

MAX_FILE_SIZE = 5 * 1024 * 1024

MAX_IMAGE_PIXELS = 20_000_000

ALLOWED_IMAGE_TYPES = {
    "JPEG",
    "PNG",
    "WEBP"
}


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
# GET LOGGED-IN EMPLOYEE
# =====================================

def get_current_employee(
    current_user,
    db: Session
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
            detail="Active employee profile not found"
        )

    return employee


# =====================================
# GET PROFILE PHOTO URL
# =====================================

def get_profile_photo_url(employee):

    if not employee.profile_photo:

        return None

    return (
        "/employees/me/photo"
        f"?v={employee.profile_photo}"
    )


# =====================================
# SAFE PROFILE PHOTO PATH
# =====================================

def get_photo_path(filename):

    if not filename:

        return None

    if Path(filename).name != filename:

        return None

    if not filename.endswith(".jpg"):

        return None

    photo_path = (
        PHOTO_DIR / filename
    ).resolve()

    if photo_path.parent != PHOTO_DIR.resolve():

        return None

    return photo_path


# =====================================
# REMOVE OLD PROFILE PHOTO
# =====================================

def remove_photo_file(filename):

    photo_path = get_photo_path(filename)

    if photo_path and photo_path.is_file():

        try:

            photo_path.unlink()

        except OSError:

            logger.exception(
                "Unable to remove profile photo file"
            )


# =====================================
# BUILD EMPLOYEE PROFILE RESPONSE
# =====================================

def build_employee_profile(employee):

    full_name = " ".join(
        filter(
            None,
            [
                employee.first_name,
                employee.last_name
            ]
        )
    )

    return {

        "id": employee.id,

        "employee_code": employee.employee_code,

        "name": full_name,

        "first_name": employee.first_name,

        "last_name": employee.last_name,

        "email": employee.email,

        "personal_email": employee.personal_email,

        "phone": employee.phone,

        "address": employee.address,

        "emergency_contact_name":
            employee.emergency_contact_name,

        "emergency_contact_phone":
            employee.emergency_contact_phone,

        "date_of_birth": employee.date_of_birth,

        "designation": employee.designation,

        "department_id": employee.department_id,

        "department": employee.department_name,

        "joining_date": employee.joining_date,

        "is_active": employee.is_active,

        "profile_photo":
            get_profile_photo_url(employee),

        "show_birthday": employee.show_birthday
    }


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

    if user.role != "EMPLOYEE":

        raise HTTPException(
            status_code=400,
            detail="Only EMPLOYEE users can be linked"
        )

    if not user.is_active:

        raise HTTPException(
            status_code=400,
            detail="Cannot link an inactive user account"
        )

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
# NEW: PEOPLE DIRECTORY BASE QUERY
# =====================================

def get_directory_query(db: Session):

    # Current application supports one company.
    # Company ID filtering must be added before
    # introducing multiple companies.

    return (
        db.query(Employee)
        .filter(
            Employee.is_active == True
        )
    )


# =====================================
# NEW: HR EMPLOYEE IDENTIFICATION
# =====================================

def get_hr_condition():

    hr_departments = [

        "hr",

        "human resources",

        "human resource",

        "human resources department",

        "hr department",

        "human resource department"

    ]

    return or_(

        # Check employee department

        Employee.department.has(

            func.lower(
                func.trim(
                    Department.department_name
                )
            ).in_(hr_departments)

        ),

        # Check linked HR user account

        Employee.user_id.in_(

            db_hr_users_query()

        )

    )


# =====================================
# NEW: HR USER QUERY
# =====================================

def db_hr_users_query():

    from sqlalchemy import select

    return (

        select(User.id)

        .where(

            User.role == "HR",

            User.is_active == True

        )

    )


# =====================================
# NEW: GET HR EMPLOYEE IDS
# =====================================

def get_hr_employee_ids(db: Session):

    records = (

        db.query(Employee.id)

        .filter(

            Employee.is_active == True,

            get_hr_condition()

        )

        .all()

    )

    return {

        record[0]

        for record in records

    }


# =====================================
# NEW: DIRECTORY PROFILE PHOTO URL
# =====================================

def get_directory_photo_url(employee):

    if not employee.profile_photo:

        return None

    return (
        f"/employees/directory/{employee.id}/photo"
    )


# =====================================
# NEW: CALCULATE NEXT BIRTHDAY
# =====================================

def get_next_birthday(
    birth_date,
    today
):

    year = today.year

    while True:

        try:

            birthday = date(

                year,

                birth_date.month,

                birth_date.day

            )

        except ValueError:

            # February 29 birthdays are observed
            # on February 28 in non-leap years.

            birthday = date(
                year,
                2,
                28
            )

        if birthday >= today:

            return birthday

        year += 1


# =====================================
# NEW: BUILD DIRECTORY EMPLOYEE RESPONSE
# =====================================

def build_directory_employee(
    employee,
    hr_employee_ids,
    today
):

    birthday_day = None

    birthday_month = None

    is_birthday_today = False

    # Respect employee birthday privacy

    if (
        employee.show_birthday
        and employee.date_of_birth
    ):

        birthday_day = (
            employee.date_of_birth.day
        )

        birthday_month = (
            employee.date_of_birth.month
        )

        next_birthday = get_next_birthday(

            employee.date_of_birth,

            today

        )

        is_birthday_today = (
            next_birthday == today
        )

    return EmployeeDirectoryResponse(

        id=employee.id,

        employee_code=employee.employee_code,

        name=(

            f"{employee.first_name} "

            f"{employee.last_name}"

        ).strip(),

        first_name=employee.first_name,

        last_name=employee.last_name,

        email=employee.email,

        # Do not expose personal phone numbers.
        # A separate work_phone field can be
        # implemented in the future.

        work_phone=None,

        designation=employee.designation,

        department_id=employee.department_id,

        department_name=employee.department_name,

        profile_photo=get_directory_photo_url(
            employee
        ),

        is_hr=employee.id in hr_employee_ids,

        birthday_day=birthday_day,

        birthday_month=birthday_month,

        is_birthday_today=is_birthday_today

    )


# =====================================
# NEW: DIRECTORY SUMMARY
# =====================================

def get_directory_summary(db: Session):

    total_employees = (

        db.query(
            func.count(Employee.id)
        )

        .filter(
            Employee.is_active == True
        )

        .scalar()

    ) or 0

    total_hr = (

        db.query(
            func.count(Employee.id)
        )

        .filter(

            Employee.is_active == True,

            get_hr_condition()

        )

        .scalar()

    ) or 0

    total_departments = (

        db.query(

            func.count(

                func.distinct(
                    Employee.department_id
                )

            )

        )

        .filter(

            Employee.is_active == True,

            Employee.department_id.isnot(None)

        )

        .scalar()

    ) or 0

    return EmployeeDirectorySummary(

        total_employees=total_employees,

        total_hr=total_hr,

        total_departments=total_departments

    )


# =====================================
# GET LOGGED-IN EMPLOYEE PROFILE
# =====================================

@router.get(
    "/me",
    response_model=EmployeeProfileResponse
)
def get_my_profile(

    db: Session = Depends(get_db),

    current_user=Depends(
        require_role("EMPLOYEE")
    )

):

    employee = get_current_employee(
        current_user,
        db
    )

    return build_employee_profile(employee)


# =====================================
# UPDATE LOGGED-IN EMPLOYEE PROFILE
# =====================================

@router.put(
    "/me",
    response_model=EmployeeProfileUpdateResponse
)
def update_my_profile(

    profile_data: EmployeeProfileUpdate,

    db: Session = Depends(get_db),

    current_user=Depends(
        require_role("EMPLOYEE")
    )

):

    employee = get_current_employee(
        current_user,
        db
    )

    update_data = profile_data.model_dump(
        exclude_unset=True
    )

    if not update_data:

        raise HTTPException(
            status_code=400,
            detail="No profile changes provided"
        )

    allowed_fields = {

        "first_name",

        "last_name",

        "personal_email",

        "phone",

        "address",

        "emergency_contact_name",

        "emergency_contact_phone",

        "date_of_birth"

    }

    restricted_fields = (

        set(update_data.keys()) - allowed_fields

    )

    if restricted_fields:

        raise HTTPException(
            status_code=403,
            detail="You cannot modify restricted fields"
        )

    # Disable birthday visibility if DOB is removed

    if (
        "date_of_birth" in update_data
        and update_data["date_of_birth"] is None
    ):

        employee.show_birthday = False

    for field, value in update_data.items():

        setattr(
            employee,
            field,
            value
        )

    try:

        db.commit()

    except IntegrityError:

        db.rollback()

        logger.exception(
            "Employee profile update conflict"
        )

        raise HTTPException(
            status_code=409,
            detail="Unable to save profile information"
        )

    except Exception:

        db.rollback()

        logger.exception(
            "Employee profile update failed"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to update employee profile"
        )

    db.refresh(employee)

    return {

        "message": "Profile updated successfully",

        "profile": build_employee_profile(
            employee
        )

    }


# =====================================
# UPLOAD EMPLOYEE PROFILE PHOTO
# =====================================

@router.post(
    "/me/photo",
    response_model=EmployeePhotoResponse
)
def upload_my_profile_photo(

    file: UploadFile = File(...),

    db: Session = Depends(get_db),

    current_user=Depends(
        require_role("EMPLOYEE")
    )

):

    employee = get_current_employee(
        current_user,
        db
    )

    logger.info(

        "Profile photo upload requested for employee ID: %s",

        employee.id

    )

    # =====================================
    # READ UPLOADED IMAGE
    # =====================================

    try:

        file_content = file.file.read(
            MAX_FILE_SIZE + 1
        )

    except Exception:

        logger.exception(
            "Unable to read uploaded profile photo"
        )

        raise HTTPException(
            status_code=400,
            detail="Unable to read uploaded image"
        )

    finally:

        file.file.close()

    if not file_content:

        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty"
        )

    if len(file_content) > MAX_FILE_SIZE:

        raise HTTPException(
            status_code=413,
            detail=(
                "Optimized image exceeds the server "
                "upload limit. Please try another image."
            )
        )

    # =====================================
    # VERIFY STORAGE DIRECTORY
    # =====================================

    try:

        PHOTO_DIR.mkdir(
            parents=True,
            exist_ok=True
        )

    except OSError:

        logger.exception(
            "Unable to access profile photo directory"
        )

        raise HTTPException(
            status_code=500,
            detail="Profile photo storage is unavailable"
        )

    # Generate unique file name

    filename = (

        f"employee_{employee.id}_"

        f"{uuid4().hex}.jpg"

    )

    file_path = PHOTO_DIR / filename

    # =====================================
    # OPTIMIZE PROFILE IMAGE
    # =====================================

    try:

        with Image.open(
            BytesIO(file_content)
        ) as image:

            if image.format not in ALLOWED_IMAGE_TYPES:

                raise HTTPException(
                    status_code=400,
                    detail=(
                        "Only JPG, PNG and WEBP "
                        "images are supported"
                    )
                )

            width, height = image.size

            if width * height > MAX_IMAGE_PIXELS:

                raise HTTPException(
                    status_code=400,
                    detail="Image resolution is too large"
                )

            # Correct image orientation

            image = ImageOps.exif_transpose(image)

            # Handle transparent images

            if (

                image.mode in ("RGBA", "LA")

                or "transparency" in image.info

            ):

                rgba_image = image.convert("RGBA")

                background = Image.new(

                    "RGB",

                    rgba_image.size,

                    (255, 255, 255)

                )

                background.paste(

                    rgba_image,

                    mask=rgba_image.getchannel("A")

                )

                image = background

            else:

                image = image.convert("RGB")

            # Resize while maintaining aspect ratio

            image.thumbnail(

                (500, 500),

                Image.Resampling.LANCZOS

            )

            # Save optimized JPEG

            image.save(

                file_path,

                format="JPEG",

                quality=90,

                optimize=True

            )

    except HTTPException:

        remove_photo_file(filename)

        raise

    except (

        UnidentifiedImageError,

        Image.DecompressionBombError,

        ValueError

    ):

        remove_photo_file(filename)

        logger.exception(
            "Invalid or unsupported profile photo"
        )

        raise HTTPException(
            status_code=400,
            detail="Invalid or unsupported image file"
        )

    except OSError:

        remove_photo_file(filename)

        logger.exception(
            "Profile photo processing or storage failed"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to process or store profile photo"
        )

    except Exception:

        remove_photo_file(filename)

        logger.exception(
            "Unexpected profile photo processing error"
        )

        raise HTTPException(
            status_code=500,
            detail="Unexpected error while processing profile photo"
        )

    # =====================================
    # SAVE PHOTO REFERENCE IN DATABASE
    # =====================================

    old_photo = employee.profile_photo

    employee.profile_photo = filename

    try:

        db.commit()

    except Exception:

        db.rollback()

        remove_photo_file(filename)

        logger.exception(
            "Unable to save profile photo in database"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to save profile photo"
        )

    db.refresh(employee)

    # Remove previous photo

    remove_photo_file(old_photo)

    logger.info(

        "Profile photo successfully saved for employee ID: %s",

        employee.id

    )

    return {

        "message":
            "Profile photo uploaded successfully",

        "profile_photo":
            get_profile_photo_url(employee)

    }


# =====================================
# GET EMPLOYEE PROFILE PHOTO
# =====================================

@router.get("/me/photo")
def get_my_profile_photo(

    db: Session = Depends(get_db),

    current_user=Depends(
        require_role("EMPLOYEE")
    )

):

    employee = get_current_employee(
        current_user,
        db
    )

    photo_path = get_photo_path(
        employee.profile_photo
    )

    if not photo_path or not photo_path.is_file():

        raise HTTPException(
            status_code=404,
            detail="Profile photo not found"
        )

    return FileResponse(

        path=photo_path,

        media_type="image/jpeg",

        headers={

            "Cache-Control": "private, no-store",

            "X-Content-Type-Options": "nosniff"

        }

    )


# =====================================
# DELETE EMPLOYEE PROFILE PHOTO
# =====================================

@router.delete(
    "/me/photo",
    response_model=EmployeePhotoResponse
)
def delete_my_profile_photo(

    db: Session = Depends(get_db),

    current_user=Depends(
        require_role("EMPLOYEE")
    )

):

    employee = get_current_employee(
        current_user,
        db
    )

    if not employee.profile_photo:

        raise HTTPException(
            status_code=404,
            detail="Profile photo not found"
        )

    old_photo = employee.profile_photo

    employee.profile_photo = None

    try:

        db.commit()

    except Exception:

        db.rollback()

        logger.exception(
            "Unable to delete employee profile photo"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to delete profile photo"
        )

    remove_photo_file(old_photo)

    return {

        "message":
            "Profile photo removed successfully",

        "profile_photo": None

    }


# =====================================
# UPDATE BIRTHDAY VISIBILITY
# =====================================

@router.put(
    "/me/birthday-settings",
    response_model=EmployeeBirthdaySettingsResponse
)
def update_my_birthday_settings(

    settings: EmployeeBirthdaySettings,

    db: Session = Depends(get_db),

    current_user=Depends(
        require_role("EMPLOYEE")
    )

):

    employee = get_current_employee(
        current_user,
        db
    )

    if (

        settings.show_birthday

        and employee.date_of_birth is None

    ):

        raise HTTPException(
            status_code=400,
            detail=(
                "Please add your date of birth "
                "in My Profile before enabling "
                "birthday visibility."
            )
        )

    employee.show_birthday = (
        settings.show_birthday
    )

    try:

        db.commit()

    except Exception:

        db.rollback()

        logger.exception(
            "Unable to update birthday settings"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to update birthday settings"
        )

    db.refresh(employee)

    return {

        "message":
            "Birthday settings updated successfully",

        "show_birthday":
            employee.show_birthday

    }


# =====================================
# NEW: GET PEOPLE DIRECTORY
# =====================================

@router.get(
    "/directory",
    response_model=EmployeeDirectoryPaginatedResponse
)
def get_people_directory(

    search: str = Query(
        default="",
        max_length=150
    ),

    department_id: int | None = Query(
        default=None,
        gt=0
    ),

    designation: str | None = Query(
        default=None,
        max_length=100
    ),

    hr_only: bool = False,

    page: int = Query(
        default=1,
        ge=1
    ),

    page_size: int = Query(
        default=20,
        ge=1,
        le=20
    ),

    db: Session = Depends(get_db),

    current_user=Depends(
        require_role("EMPLOYEE")
    )

):

    # Verify logged-in employee

    get_current_employee(
        current_user,
        db
    )

    query = get_directory_query(db)

    # =====================================
    # SEARCH EMPLOYEES
    # =====================================

    search = search.strip()

    if search:

        search_value = f"%{search}%"

        query = query.outerjoin(

            Department,

            Employee.department_id == Department.id

        )

        query = query.filter(

            or_(

                Employee.employee_code.ilike(
                    search_value
                ),

                Employee.first_name.ilike(
                    search_value
                ),

                Employee.last_name.ilike(
                    search_value
                ),

                func.concat(

                    Employee.first_name,

                    " ",

                    Employee.last_name

                ).ilike(search_value),

                Employee.email.ilike(
                    search_value
                ),

                Employee.designation.ilike(
                    search_value
                ),

                Department.department_name.ilike(
                    search_value
                )

            )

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

            Employee.designation == designation.strip()

        )

    # =====================================
    # FILTER HR MEMBERS
    # =====================================

    if hr_only:

        query = query.filter(
            get_hr_condition()
        )

    # =====================================
    # COUNT FILTERED EMPLOYEES
    # =====================================

    total_records = query.count()

    total_pages = ceil(
        total_records / page_size
    )

    # =====================================
    # GET 20 EMPLOYEES PER REQUEST
    # =====================================

    employees = (

        query

        .order_by(

            Employee.first_name.asc(),

            Employee.last_name.asc(),

            Employee.id.asc()

        )

        .offset(

            (page - 1) * page_size

        )

        .limit(page_size)

        .all()

    )

    hr_employee_ids = get_hr_employee_ids(db)

    today = date.today()

    employee_records = [

        build_directory_employee(

            employee,

            hr_employee_ids,

            today

        )

        for employee in employees

    ]

    # =====================================
    # RETURN DIRECTORY RESPONSE
    # =====================================

    return EmployeeDirectoryPaginatedResponse(

        total_records=total_records,

        current_page=page,

        page_size=page_size,

        total_pages=total_pages,

        has_more=page < total_pages,

        summary=get_directory_summary(db),

        employees=employee_records

    )


# =====================================
# NEW: GET DIRECTORY FILTER OPTIONS
# =====================================

@router.get(
    "/directory/filters",
    response_model=EmployeeDirectoryFilters
)
def get_people_directory_filters(

    db: Session = Depends(get_db),

    current_user=Depends(
        require_role("EMPLOYEE")
    )

):

    get_current_employee(
        current_user,
        db
    )

    # =====================================
    # GET EMPLOYEE DEPARTMENTS
    # =====================================

    departments = (

        db.query(Department)

        .join(

            Employee,

            Employee.department_id == Department.id

        )

        .filter(
            Employee.is_active == True
        )

        .distinct()

        .order_by(
            Department.department_name.asc()
        )

        .all()

    )

    department_list = [

        DirectoryDepartmentResponse(

            id=department.id,

            department_name=department.department_name

        )

        for department in departments

    ]

    # =====================================
    # GET EMPLOYEE DESIGNATIONS
    # =====================================

    designation_records = (

        db.query(Employee.designation)

        .filter(

            Employee.is_active == True,

            Employee.designation.isnot(None),

            func.trim(Employee.designation) != ""

        )

        .distinct()

        .order_by(
            Employee.designation.asc()
        )

        .all()

    )

    designations = [

        record[0]

        for record in designation_records

    ]

    return EmployeeDirectoryFilters(

        departments=department_list,

        designations=designations

    )


# =====================================
# NEW: GET DIRECTORY PROFILE PHOTO
# =====================================

@router.get(
    "/directory/{employee_id}/photo"
)
def get_directory_employee_photo(

    employee_id: int,

    db: Session = Depends(get_db),

    current_user=Depends(
        require_role("EMPLOYEE")
    )

):

    # Verify authenticated employee

    get_current_employee(
        current_user,
        db
    )

    # Find active employee

    employee = (

        get_directory_query(db)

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

    # Validate stored photo path

    photo_path = get_photo_path(
        employee.profile_photo
    )

    if (

        not photo_path

        or not photo_path.is_file()

    ):

        raise HTTPException(
            status_code=404,
            detail="Profile photo not found"
        )

    return FileResponse(

        path=photo_path,

        media_type="image/jpeg",

        headers={

            "Cache-Control": "private, no-store",

            "X-Content-Type-Options": "nosniff"

        }

    )


# =====================================
# NEW: GET TODAY AND UPCOMING BIRTHDAYS
# =====================================

@router.get(
    "/birthdays",
    response_model=EmployeeBirthdayDashboardResponse
)
def get_employee_birthdays(

    days: int = Query(
        default=7,
        ge=1,
        le=366
    ),

    db: Session = Depends(get_db),

    current_user=Depends(
        require_role("EMPLOYEE")
    )

):

    get_current_employee(
        current_user,
        db
    )

    today = date.today()

    end_date = today + timedelta(
        days=days
    )

    # =====================================
    # GET EMPLOYEES WITH BIRTHDAY CONSENT
    # =====================================

    employees = (

        get_directory_query(db)

        .filter(

            Employee.show_birthday == True,

            Employee.date_of_birth.isnot(None)

        )

        .all()

    )

    today_birthdays = []

    upcoming_birthdays = []

    # =====================================
    # CALCULATE UPCOMING BIRTHDAYS
    # =====================================

    for employee in employees:

        birthday = get_next_birthday(

            employee.date_of_birth,

            today

        )

        if birthday > end_date:

            continue

        days_remaining = (

            birthday - today

        ).days

        birthday_record = EmployeeBirthdayResponse(

            id=employee.id,

            employee_code=employee.employee_code,

            name=(

                f"{employee.first_name} "

                f"{employee.last_name}"

            ).strip(),

            designation=employee.designation,

            department_name=employee.department_name,

            profile_photo=get_directory_photo_url(
                employee
            ),

            birthday_day=employee.date_of_birth.day,

            birthday_month=employee.date_of_birth.month,

            days_remaining=days_remaining,

            is_today=days_remaining == 0

        )

        # =====================================
        # TODAY'S BIRTHDAYS
        # =====================================

        if days_remaining == 0:

            today_birthdays.append(
                birthday_record
            )

        # =====================================
        # UPCOMING BIRTHDAYS
        # =====================================

        else:

            upcoming_birthdays.append(
                birthday_record
            )

    # =====================================
    # SORT TODAY'S BIRTHDAYS
    # =====================================

    today_birthdays.sort(

        key=lambda employee:
            employee.name.lower()

    )

    # =====================================
    # SORT UPCOMING BIRTHDAYS
    # =====================================

    upcoming_birthdays.sort(

        key=lambda employee: (

            employee.days_remaining,

            employee.name.lower()

        )

    )

    return EmployeeBirthdayDashboardResponse(

        today_count=len(today_birthdays),

        upcoming_count=len(upcoming_birthdays),

        today_birthdays=today_birthdays,

        upcoming_birthdays=upcoming_birthdays

    )


# =====================================
# CREATE EMPLOYEE - ADMIN / HR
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

    # Check duplicate official email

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

        personal_email=employee_data.personal_email,

        phone=employee_data.phone,

        address=employee_data.address,

        emergency_contact_name=(

            employee_data.emergency_contact_name

        ),

        emergency_contact_phone=(

            employee_data.emergency_contact_phone

        ),

        date_of_birth=employee_data.date_of_birth,

        joining_date=employee_data.joining_date,

        designation=employee_data.designation,

        department_id=employee_data.department_id,

        profile_photo=None,

        show_birthday=False,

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
# GET EMPLOYEES - ADMIN / HR
# SEARCH, FILTERS AND PAGINATION
# =====================================

@router.get(
    "/",
    response_model=EmployeePaginatedResponse
)
def get_employees(

    page: int = Query(
        1,
        ge=1
    ),

    limit: int = Query(
        10,
        ge=1,
        le=100
    ),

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

    # Search employees

    if search:

        search_term = f"%{search}%"

        query = query.filter(

            or_(

                Employee.first_name.ilike(
                    search_term
                ),

                Employee.last_name.ilike(
                    search_term
                ),

                Employee.employee_code.ilike(
                    search_term
                ),

                Employee.email.ilike(
                    search_term
                )

            )

        )

    # Department filter

    if department_id is not None:

        query = query.filter(

            Employee.department_id == department_id

        )

    # Designation filter

    if designation:

        query = query.filter(

            Employee.designation.ilike(

                f"%{designation}%"

            )

        )

    # Status filter

    if is_active is not None:

        query = query.filter(

            Employee.is_active == is_active

        )

    # Total employee count

    total_employees = query.count()

    total_pages = (

        total_employees + limit - 1

    ) // limit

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
# UPDATE EMPLOYEE - ADMIN / HR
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

    update_data = employee_data.model_dump(

        exclude_unset=True

    )

    # =====================================
    # VALIDATE MANDATORY FIELDS
    # =====================================

    for field in [

        "first_name",

        "last_name",

        "email"

    ]:

        if field in update_data:

            value = update_data[field]

            if value is None or not str(value).strip():

                raise HTTPException(
                    status_code=400,
                    detail=f"{field} cannot be empty"
                )

    # =====================================
    # VALIDATE EMPLOYEE STATUS
    # =====================================

    if (

        "is_active" in update_data

        and update_data["is_active"] is None

    ):

        raise HTTPException(
            status_code=400,
            detail="Employee status cannot be empty"
        )

    # =====================================
    # VALIDATE LINKED USER ACCOUNT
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
    # VALIDATE DUPLICATE EMAIL
    # =====================================

    if "email" in update_data:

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

        if update_data["department_id"] != employee.department_id:

            validate_department(

                update_data["department_id"],

                db

            )

    # =====================================
    # DISABLE BIRTHDAY IF DOB IS REMOVED
    # =====================================

    if (

        "date_of_birth" in update_data

        and update_data["date_of_birth"] is None

    ):

        employee.show_birthday = False

    # =====================================
    # UPDATE EMPLOYEE INFORMATION
    # =====================================

    for field, value in update_data.items():

        setattr(

            employee,

            field,

            value

        )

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
# GET EMPLOYEE BY ID - ADMIN / HR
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
# SOFT DELETE EMPLOYEE - ADMIN / HR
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

    employee.is_active = False

    db.commit()

    db.refresh(employee)

    return {

        "message":
            "Employee deactivated successfully",

        "employee_id": employee.id,

        "is_active": employee.is_active

    }