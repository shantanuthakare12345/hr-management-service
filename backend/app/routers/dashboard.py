
from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import SessionLocal

from app.models.employee import Employee
from app.models.department import Department
from app.models.leave import Leave
from app.models.leave_balance import LeaveBalance
from app.models.attendance import Attendance
from app.models.payroll import Payroll

from app.services.security import require_role


router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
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
# ADMIN DASHBOARD
# =====================================

@router.get("/admin")
def get_admin_dashboard(
    db: Session = Depends(get_db),
    current_user=Depends(require_role("ADMIN"))
):

    # Employee Statistics
    total_employees = db.query(
        func.count(Employee.id)
    ).scalar()

    active_employees = db.query(
        func.count(Employee.id)
    ).filter(
        Employee.is_active == True
    ).scalar()

    inactive_employees = db.query(
        func.count(Employee.id)
    ).filter(
        Employee.is_active == False
    ).scalar()

    # Department Statistics
    total_departments = db.query(
        func.count(Department.id)
    ).scalar()

    # Leave Statistics
    total_leaves = db.query(
        func.count(Leave.id)
    ).scalar()

    pending_leaves = db.query(
        func.count(Leave.id)
    ).filter(
        Leave.status == "PENDING"
    ).scalar()

    approved_leaves = db.query(
        func.count(Leave.id)
    ).filter(
        Leave.status == "APPROVED"
    ).scalar()

    # Attendance Statistics
    today = date.today()

    total_attendance_records = db.query(
        func.count(Attendance.id)
    ).scalar()

    present_today = db.query(
        func.count(Attendance.id)
    ).filter(
        Attendance.attendance_date == today,
        Attendance.status == "PRESENT"
    ).scalar()

    late_arrivals_today = db.query(
        func.count(Attendance.id)
    ).filter(
        Attendance.attendance_date == today,
        Attendance.late_arrival == True
    ).scalar()

    checked_in_today = db.query(
        func.count(func.distinct(Attendance.employee_id))
    ).join(
        Employee,
        Employee.id == Attendance.employee_id
    ).filter(
        Attendance.attendance_date == today,
        Attendance.check_in.isnot(None),
        Employee.is_active == True
    ).scalar()

    not_checked_in_today = max(
        active_employees - checked_in_today,
        0
    )

    # Payroll Statistics
    total_payrolls = db.query(
        func.count(Payroll.id)
    ).scalar()

    approved_payrolls = db.query(
        func.count(Payroll.id)
    ).filter(
        Payroll.status == "APPROVED"
    ).scalar()

    draft_payrolls = db.query(
        func.count(Payroll.id)
    ).filter(
        Payroll.status == "DRAFT"
    ).scalar()

    total_approved_net_salary = db.query(
        func.sum(Payroll.net_salary)
    ).filter(
        Payroll.status == "APPROVED"
    ).scalar()

    if total_approved_net_salary is None:
        total_approved_net_salary = Decimal("0.00")

    return {
        "admin_id": current_user.id,

        "total_employees": total_employees,
        "active_employees": active_employees,
        "inactive_employees": inactive_employees,

        "total_departments": total_departments,

        "total_leaves": total_leaves,
        "pending_leaves": pending_leaves,
        "approved_leaves": approved_leaves,

        "attendance_date": today,
        "total_attendance_records": total_attendance_records,
        "present_today": present_today,
        "late_arrivals_today": late_arrivals_today,
        "not_checked_in_today": not_checked_in_today,

        "total_payrolls": total_payrolls,
        "approved_payrolls": approved_payrolls,
        "draft_payrolls": draft_payrolls,
        "total_approved_net_salary": str(
            total_approved_net_salary
        )
    }


# =====================================
# HR DASHBOARD
# =====================================

@router.get("/hr")
def get_hr_dashboard(
    db: Session = Depends(get_db),
    current_user=Depends(require_role("HR"))
):

    # Employee Statistics
    total_employees = db.query(
        func.count(Employee.id)
    ).scalar()

    active_employees = db.query(
        func.count(Employee.id)
    ).filter(
        Employee.is_active == True
    ).scalar()

    inactive_employees = db.query(
        func.count(Employee.id)
    ).filter(
        Employee.is_active == False
    ).scalar()

    # Department Statistics
    total_departments = db.query(
        func.count(Department.id)
    ).scalar()

    # Leave Statistics
    total_leaves = db.query(
        func.count(Leave.id)
    ).scalar()

    pending_leaves = db.query(
        func.count(Leave.id)
    ).filter(
        Leave.status == "PENDING"
    ).scalar()

    approved_leaves = db.query(
        func.count(Leave.id)
    ).filter(
        Leave.status == "APPROVED"
    ).scalar()

    # Attendance Statistics
    today = date.today()

    present_today = db.query(
        func.count(Attendance.id)
    ).filter(
        Attendance.attendance_date == today,
        Attendance.status == "PRESENT"
    ).scalar()

    late_arrivals_today = db.query(
        func.count(Attendance.id)
    ).filter(
        Attendance.attendance_date == today,
        Attendance.late_arrival == True
    ).scalar()

    return {
        "hr_id": current_user.id,

        "total_employees": total_employees,
        "active_employees": active_employees,
        "inactive_employees": inactive_employees,

        "total_departments": total_departments,

        "total_leaves": total_leaves,
        "pending_leaves": pending_leaves,
        "approved_leaves": approved_leaves,

        "attendance_date": today,
        "present_today": present_today,
        "late_arrivals_today": late_arrivals_today
    }


# =====================================
# EMPLOYEE DASHBOARD
# =====================================

@router.get("/employee")
def get_employee_dashboard(
    db: Session = Depends(get_db),
    current_user=Depends(require_role("EMPLOYEE"))
):

    # =====================================
    # LOGGED-IN EMPLOYEE PROFILE
    # =====================================

    employee = db.query(Employee).filter(
        Employee.user_id == current_user.id
    ).first()

    if employee is None:
        return {
            "message": "No employee profile linked to this user",
            "user_id": current_user.id
        }

    # =====================================
    # PERSONAL LEAVE STATISTICS
    # =====================================

    total_leaves = db.query(
        func.count(Leave.id)
    ).filter(
        Leave.employee_id == employee.id
    ).scalar()

    pending_leaves = db.query(
        func.count(Leave.id)
    ).filter(
        Leave.employee_id == employee.id,
        Leave.status == "PENDING"
    ).scalar()

    approved_leaves = db.query(
        func.count(Leave.id)
    ).filter(
        Leave.employee_id == employee.id,
        Leave.status == "APPROVED"
    ).scalar()

    rejected_leaves = db.query(
        func.count(Leave.id)
    ).filter(
        Leave.employee_id == employee.id,
        Leave.status == "REJECTED"
    ).scalar()

    cancelled_leaves = db.query(
        func.count(Leave.id)
    ).filter(
        Leave.employee_id == employee.id,
        Leave.status == "CANCELLED"
    ).scalar()

    # =====================================
    # PERSONAL LEAVE BALANCES
    # =====================================

    current_year = date.today().year

    leave_balance_records = db.query(
        LeaveBalance
    ).filter(
        LeaveBalance.employee_id == employee.id,
        LeaveBalance.year == current_year
    ).order_by(
        LeaveBalance.leave_type
    ).all()

    leave_balances = []

    for balance in leave_balance_records:
        leave_balances.append({
            "leave_type": balance.leave_type,
            "year": balance.year,
            "annual_allowance": balance.annual_allowance,
            "leaves_taken": balance.leaves_taken,
            "remaining_balance": balance.remaining_balance
        })

    # =====================================
    # PERSONAL ATTENDANCE STATISTICS
    # =====================================

    attendance_records = db.query(
        Attendance
    ).filter(
        Attendance.employee_id == employee.id
    ).all()

    total_attendance_records = len(
        attendance_records
    )

    total_present_days = sum(
        1
        for record in attendance_records
        if record.status == "PRESENT"
    )

    total_late_arrivals = sum(
        1
        for record in attendance_records
        if record.late_arrival is True
    )

    total_working_hours = round(
        sum(
            record.working_hours
            for record in attendance_records
            if record.working_hours is not None
        ),
        2
    )

    today = date.today()

    today_attendance = next(
        (
            record
            for record in attendance_records
            if record.attendance_date == today
        ),
        None
    )

    if today_attendance is not None:
        today_attendance_data = {
            "status": today_attendance.status,
            "check_in": today_attendance.check_in,
            "check_out": today_attendance.check_out,
            "late_arrival": today_attendance.late_arrival,
            "working_hours": today_attendance.working_hours
        }
    else:
        today_attendance_data = None

    # =====================================
    # PERSONAL PAYROLL STATISTICS
    # NEW CODE - APPROVED PAYROLL ONLY
    # =====================================

    approved_payroll_records = db.query(
        Payroll
    ).filter(
        Payroll.employee_id == employee.id,
        Payroll.status == "APPROVED"
    ).order_by(
        Payroll.payroll_year.desc(),
        Payroll.payroll_month.desc()
    ).all()

    total_payroll_records = len(
        approved_payroll_records
    )

    approved_payrolls = total_payroll_records

    # Total net salary from approved payrolls
    total_approved_net_salary = sum(
        (
            payroll.net_salary
            for payroll in approved_payroll_records
        ),
        Decimal("0.00")
    )

    # Latest approved payroll
    latest_payroll = (
        approved_payroll_records[0]
        if approved_payroll_records
        else None
    )

    if latest_payroll is not None:
        latest_payroll_data = {
            "payroll_month": latest_payroll.payroll_month,
            "payroll_year": latest_payroll.payroll_year,

            "basic_salary": str(
                latest_payroll.basic_salary
            ),
            "allowances": str(
                latest_payroll.allowances
            ),
            "attendance_deduction": str(
                latest_payroll.attendance_deduction
            ),
            "other_deductions": str(
                latest_payroll.other_deductions
            ),
            "gross_salary": str(
                latest_payroll.gross_salary
            ),
            "net_salary": str(
                latest_payroll.net_salary
            ),
            "status": latest_payroll.status
        }
    else:
        latest_payroll_data = None

    # =====================================
    # RETURN EMPLOYEE DASHBOARD
    # =====================================

    return {
        "user_id": current_user.id,

        # Employee Profile
        "employee_id": employee.id,
        "employee_code": employee.employee_code,
        "full_name": (
            f"{employee.first_name} {employee.last_name}"
        ),
        "email": employee.email,
        "phone": employee.phone,
        "designation": employee.designation,
        "department_name": employee.department_name,
        "joining_date": employee.joining_date,
        "is_active": employee.is_active,

        # Leave Statistics
        "total_leaves": total_leaves,
        "pending_leaves": pending_leaves,
        "approved_leaves": approved_leaves,
        "rejected_leaves": rejected_leaves,
        "cancelled_leaves": cancelled_leaves,

        # Leave Balances
        "leave_balance_year": current_year,
        "leave_balances": leave_balances,

        # Attendance Statistics
        "total_attendance_records": total_attendance_records,
        "total_present_days": total_present_days,
        "total_late_arrivals": total_late_arrivals,
        "total_working_hours": total_working_hours,
        "attendance_date": today,
        "today_attendance": today_attendance_data,

        # Approved Payroll Statistics
        "total_payroll_records": total_payroll_records,
        "approved_payrolls": approved_payrolls,
        "total_approved_net_salary": str(
            total_approved_net_salary
        ),
        "latest_payroll": latest_payroll_data
    }
