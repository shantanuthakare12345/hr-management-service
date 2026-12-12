from datetime import date

from pydantic import (
    BaseModel,
    EmailStr,
    ConfigDict,
    Field,
    field_validator
)


# =====================================
# DATE OF BIRTH VALIDATION
# =====================================

def validate_birth_date(value):

    if value is not None and value > date.today():

        raise ValueError(
            "Date of birth cannot be a future date"
        )

    return value


# =====================================
# CREATE EMPLOYEE - ADMIN / HR
# =====================================

class EmployeeCreate(BaseModel):

    employee_code: str

    first_name: str
    last_name: str

    # Official email

    email: EmailStr

    # Personal information

    personal_email: EmailStr | None = None

    phone: str | None = None

    address: str | None = None

    emergency_contact_name: str | None = None

    emergency_contact_phone: str | None = None

    date_of_birth: date | None = None

    # Employment information

    joining_date: date | None = None

    designation: str | None = None

    department_id: int | None = None

    @field_validator("date_of_birth")
    @classmethod
    def validate_date_of_birth(cls, value):

        return validate_birth_date(value)


# =====================================
# UPDATE EMPLOYEE - ADMIN / HR
# =====================================

class EmployeeUpdate(BaseModel):

    first_name: str | None = None

    last_name: str | None = None

    email: EmailStr | None = None

    personal_email: EmailStr | None = None

    phone: str | None = None

    address: str | None = None

    emergency_contact_name: str | None = None

    emergency_contact_phone: str | None = None

    date_of_birth: date | None = None

    joining_date: date | None = None

    designation: str | None = None

    department_id: int | None = None

    is_active: bool | None = None

    user_id: int | None = None

    @field_validator("date_of_birth")
    @classmethod
    def validate_date_of_birth(cls, value):

        return validate_birth_date(value)


# =====================================
# EMPLOYEE RESPONSE - ADMIN / HR
# =====================================

class EmployeeResponse(BaseModel):

    id: int

    employee_code: str

    first_name: str

    last_name: str

    email: EmailStr

    personal_email: EmailStr | None = None

    phone: str | None = None

    address: str | None = None

    emergency_contact_name: str | None = None

    emergency_contact_phone: str | None = None

    date_of_birth: date | None = None

    joining_date: date | None = None

    designation: str | None = None

    department_id: int | None = None

    department_name: str | None = None

    user_id: int | None = None

    is_active: bool

    profile_photo: str | None = None

    show_birthday: bool = False

    model_config = ConfigDict(
        from_attributes=True
    )


# =====================================
# EMPLOYEE PAGINATED RESPONSE
# =====================================

class EmployeePaginatedResponse(BaseModel):

    total_employees: int

    current_page: int

    page_size: int

    total_pages: int

    employees: list[EmployeeResponse]


# =====================================
# LOGGED-IN EMPLOYEE PROFILE RESPONSE
# =====================================

class EmployeeProfileResponse(BaseModel):

    id: int

    employee_code: str

    name: str

    first_name: str

    last_name: str

    # Official email

    email: EmailStr

    # Personal information

    personal_email: EmailStr | None = None

    phone: str | None = None

    address: str | None = None

    emergency_contact_name: str | None = None

    emergency_contact_phone: str | None = None

    date_of_birth: date | None = None

    # Employment information

    designation: str | None = None

    department_id: int | None = None

    department: str | None = None

    joining_date: date | None = None

    is_active: bool

    # Profile photo and privacy

    profile_photo: str | None = None

    show_birthday: bool = False


# =====================================
# EMPLOYEE SELF PROFILE UPDATE
# =====================================

class EmployeeProfileUpdate(BaseModel):

    # Reject fields that employees
    # are not allowed to update

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    # Editable personal information

    first_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=100
    )

    last_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=100
    )

    personal_email: EmailStr | None = Field(
        default=None,
        max_length=150
    )

    phone: str | None = Field(
        default=None,
        max_length=20
    )

    address: str | None = Field(
        default=None,
        max_length=2000
    )

    emergency_contact_name: str | None = Field(
        default=None,
        max_length=100
    )

    emergency_contact_phone: str | None = Field(
        default=None,
        max_length=20
    )

    date_of_birth: date | None = None

    @field_validator("date_of_birth")
    @classmethod
    def validate_date_of_birth(cls, value):
        return validate_birth_date(value)

    # =====================================
    # VALIDATE EMPLOYEE NAME
    # =====================================

    @field_validator(
        "first_name",
        "last_name"
    )
    @classmethod
    def validate_name(cls, value):

        if value is None or not value.strip():

            raise ValueError(
                "Name cannot be empty"
            )

        return value.strip()

    # =====================================
    # CONVERT EMPTY OPTIONAL FIELDS TO NULL
    # =====================================

    @field_validator(
        "personal_email",
        "phone",
        "address",
        "emergency_contact_name",
        "emergency_contact_phone",
        mode="before"
    )
    @classmethod
    def normalize_optional_fields(cls, value):

        if isinstance(value, str):

            value = value.strip()

            if not value:
                return None

        return value


# =====================================
# EMPLOYEE PROFILE UPDATE RESPONSE
# =====================================

class EmployeeProfileUpdateResponse(BaseModel):

    message: str

    profile: EmployeeProfileResponse


# =====================================
# EMPLOYEE PROFILE PHOTO RESPONSE
# =====================================

class EmployeePhotoResponse(BaseModel):

    message: str

    profile_photo: str | None = None


# =====================================
# EMPLOYEE BIRTHDAY SETTINGS
# =====================================

class EmployeeBirthdaySettings(BaseModel):

    show_birthday: bool


# =====================================
# EMPLOYEE BIRTHDAY SETTINGS RESPONSE
# =====================================

class EmployeeBirthdaySettingsResponse(BaseModel):

    message: str

    show_birthday: bool