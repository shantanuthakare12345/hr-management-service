
from pydantic import BaseModel


class DepartmentCreate(BaseModel):
    department_code: str
    department_name: str
    description: str | None = None


class DepartmentUpdate(BaseModel):
    department_name: str | None = None
    description: str | None = None
    is_active: bool | None = None


class DepartmentResponse(BaseModel):
    id: int
    department_code: str
    department_name: str
    description: str | None
    is_active: bool

    class Config:
        from_attributes = True
