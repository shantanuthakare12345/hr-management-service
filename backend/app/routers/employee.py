import logging

from pathlib import Path
from uuid import uuid4
from io import BytesIO

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    UploadFile,
    File
)

from fastapi.responses import FileResponse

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
    EmployeeBirthdaySettingsResponse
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

# Internal server protection.
# Frontend automatically compresses photos.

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

        # Official email

        "email": employee.email,

        # Personal information

        "personal_email": employee.personal_email,

        "phone": employee.phone,

        "address": employee.address,

        "emergency_contact_name":
            employee.emergency_contact_name,

        "emergency_contact_phone":
            employee.emergency_contact_phone,

        "date_of_birth": employee.date_of_birth,

        # Employment information

        "designation": employee.designation,

        "department_id": employee.department_id,

        "department": employee.department_name,

        "joining_date": employee.joining_date,

        "is_active": employee.is_active,

        # Profile photo

        "profile_photo": get_profile_photo_url(
            employee
        ),

        # Birthday privacy settings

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

    # Get authenticated employee

    employee = get_current_employee(
        current_user,
        db
    )

    # Only fields submitted by employee

    update_data = profile_data.model_dump(
        exclude_unset=True
    )

    # Reject empty update request

    if not update_data:

        raise HTTPException(
            status_code=400,
            detail="No profile changes provided"
        )

    # Allowed employee-editable fields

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

    # Additional backend protection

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

    # Update allowed personal information

    for field, value in update_data.items():

        setattr(
            employee,
            field,
            value
        )

    # Save changes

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

    # Read optimized image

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

    # Internal server protection

    if len(file_content) > MAX_FILE_SIZE:

        logger.warning(
            "Optimized profile photo exceeds server limit"
        )

        raise HTTPException(
            status_code=413,
            detail=(
                "Optimized image exceeds the server upload limit. "
                "Please try another image."
            )
        )

    # Ensure upload folder exists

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

    # Generate unique filename

    filename = (
        f"employee_{employee.id}_"
        f"{uuid4().hex}.jpg"
    )

    file_path = PHOTO_DIR / filename

    # Validate and optimize image

    try:

        with Image.open(
            BytesIO(file_content)
        ) as image:

            # Validate actual image format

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

            # Handle transparent PNG or WebP images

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

            # Save optimized photo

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

    # Save photo filename in MySQL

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

    # Delete previous photo after successful update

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

        logger.warning(
            "Profile photo not found for employee ID: %s",
            employee.id
        )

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

    # Employee must have a date of birth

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

    # Search employees

    if search:

        search_term = f"%{search}%"

        query = query.filter(

            (
                Employee.first_name.ilike(search_term)
            ) |

            (
                Employee.last_name.ilike(search_term)
            ) |

            (
                Employee.employee_code.ilike(search_term)
            ) |

            (
                Employee.email.ilike(search_term)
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

    # Validate mandatory fields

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

    # Validate active status

    if (
        "is_active" in update_data
        and update_data["is_active"] is None
    ):

        raise HTTPException(
            status_code=400,
            detail="Employee status cannot be empty"
        )

    # Validate user account link

    if (
        "user_id" in update_data
        and update_data["user_id"] is not None
    ):

        validate_user_link(

            user_id=update_data["user_id"],

            employee_id=employee_id,

            db=db
        )

    # Validate duplicate official email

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

    # Validate department

    if "department_id" in update_data:

        validate_department(
            update_data["department_id"],
            db
        )

    # Disable birthday visibility if DOB is removed

    if (
        "date_of_birth" in update_data
        and update_data["date_of_birth"] is None
    ):

        employee.show_birthday = False

    # Update employee information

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

        "message": "Employee deactivated successfully",

        "employee_id": employee.id,

        "is_active": employee.is_active
    }