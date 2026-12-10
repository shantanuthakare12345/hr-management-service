
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database import engine, Base


# =====================================
# MODELS
# =====================================

from app.models.user import User
from app.models.employee import Employee
from app.models.department import Department
from app.models.leave import Leave
from app.models.leave_balance import LeaveBalance
from app.models.attendance import Attendance
from app.models.attendance_policy import AttendancePolicy
from app.models.payroll import Payroll


# =====================================
# ROUTERS
# =====================================

from app.routers.auth import router as auth_router
from app.routers.admin import router as admin_router
from app.routers.hr import router as hr_router
from app.routers.employee import router as employee_router
from app.routers.department import router as department_router
from app.routers.leave import router as leave_router

from app.routers.leave_balance import (
    router as leave_balance_router
)

from app.routers.attendance import (
    router as attendance_router
)

from app.routers.attendance_policy import (
    router as attendance_policy_router
)

from app.routers.payroll import router as payroll_router

from app.routers.dashboard import (
    router as dashboard_router
)

from app.routers.users import (
    router as users_router
)


# =====================================
# CREATE DATABASE TABLES
# =====================================

Base.metadata.create_all(bind=engine)


# =====================================
# CREATE FASTAPI APPLICATION
# =====================================

app = FastAPI(
    title="HR Management System",
    description="HR Management Application API",
    version="1.0.0"
)


# =====================================
# CORS CONFIGURATION - UPDATED
# =====================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=[
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS",
    ],
    allow_headers=[
        "Authorization",
        "Content-Type",
    ],
)


# =====================================
# REGISTER ROUTERS
# =====================================

app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(hr_router)
app.include_router(employee_router)
app.include_router(department_router)
app.include_router(leave_router)
app.include_router(leave_balance_router)
app.include_router(attendance_router)
app.include_router(attendance_policy_router)
app.include_router(payroll_router)
app.include_router(dashboard_router)
app.include_router(users_router)


# =====================================
# ROOT ENDPOINT
# =====================================

@app.get("/")
def root():
    return {
        "message": "HR Management API is running",
        "status": "success"
    }


# =====================================
# HEALTH CHECK
# =====================================

@app.get("/health")
def health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "healthy",
            "database": "connected"
        }

    except Exception as e:
        return {
            "status": "unhealthy",
            "database": "disconnected",
            "error": str(e)
        }
