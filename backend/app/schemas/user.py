from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    ConfigDict,
    field_validator
)

from typing import Literal


# =====================================
# USER ROLE TYPE
# =====================================

UserRole = Literal[
    "ADMIN",
    "HR",
    "EMPLOYEE"
]


# =====================================
# PASSWORD VALIDATION
# =====================================

def validate_password(value: str) -> str:

    if len(value) < 8:
        raise ValueError(
            "Password must contain at least 8 characters"
        )

    if len(value.encode("utf-8")) > 72:
        raise ValueError(
            "Password must not exceed 72 bytes"
        )

    if not value.strip():
        raise ValueError(
            "Password cannot be blank"
        )

    return value


# =====================================
# CREATE USER
# =====================================

class UserCreate(BaseModel):

    name: str = Field(
        min_length=2,
        max_length=100
    )

    email: EmailStr = Field(
        max_length=150
    )

    password: str

    role: UserRole

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value):

        if isinstance(value, str):
            return value.strip()

        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value):

        return value.lower()

    @field_validator("password")
    @classmethod
    def check_password(cls, value):

        return validate_password(value)


# =====================================
# LOGIN USER
# EXISTING FUNCTIONALITY
# =====================================

class UserLogin(BaseModel):

    email: EmailStr
    password: str


# =====================================
# USER RESPONSE
# =====================================

class UserResponse(BaseModel):

    id: int
    name: str
    email: EmailStr
    role: str
    is_active: bool

    model_config = ConfigDict(
        from_attributes=True
    )


# =====================================
# UPDATE USER INFORMATION - NEW
# =====================================

class UserUpdate(BaseModel):

    name: str = Field(
        min_length=2,
        max_length=100
    )

    email: EmailStr = Field(
        max_length=150
    )

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value):

        if isinstance(value, str):
            return value.strip()

        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value):

        return value.lower()


# =====================================
# UPDATE USER STATUS
# =====================================

class UserStatusUpdate(BaseModel):

    is_active: bool


# =====================================
# UPDATE USER ROLE
# =====================================

class UserRoleUpdate(BaseModel):

    role: UserRole


# =====================================
# RESET USER PASSWORD - NEW
# =====================================

class UserPasswordReset(BaseModel):

    new_password: str

    @field_validator("new_password")
    @classmethod
    def check_password(cls, value):

        return validate_password(value)