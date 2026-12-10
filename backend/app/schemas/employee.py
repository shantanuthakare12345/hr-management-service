from datetime import date

from pydantic import BaseModel, EmailStr


class EmployeeCreate(BaseModel):
    employee_code: str
    first_name: str
    last_name: str
    email: EmailStr
    phone: str | None = None
    joining_date: date | None = None
    designation: str | None = None
    department_id: int | None = None


class EmployeeUpdate(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    joining_date: date | None = None
    designation: str | None = None
    department_id: int | None = None
    is_active: bool | None = None
    user_id: int | None = None

class EmployeeResponse(BaseModel):
    id: int
    employee_code: str
    first_name: str
    last_name: str
    email: EmailStr
    phone: str | None
    joining_date: date | None
    designation: str | None
    department_id: int | None
    department_name: str | None = None
    is_active: bool

    class Config:
        from_attributes = True


class EmployeePaginatedResponse(BaseModel):
    total_employees: int
    current_page: int
    page_size: int
    total_pages: int
    employees: list[EmployeeResponse]