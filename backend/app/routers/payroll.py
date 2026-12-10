from datetime import date, timedelta
from calendar import monthrange
from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse

from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.employee import Employee
from app.models.payroll import Payroll

from app.schemas.payroll import (
    PayrollCreate,
    PayrollResponse,
    AttendanceDeductionRequest,
    AttendanceDeductionResponse,
    PayrollPaymentRequest
)

from app.routers.attendance import (
    get_monthly_attendance_summary,
    is_working_day
)

from app.services.security import require_role
from app.services.payslip import generate_payslip_pdf


router = APIRouter(
    prefix="/payrolls",
    tags=["Payroll Management"]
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
# 1. CALCULATE ATTENDANCE DEDUCTION
# HR / ADMIN ONLY
# =====================================

@router.post(
    "/calculate-deduction",
    response_model=AttendanceDeductionResponse
)
def calculate_attendance_deduction(
    deduction_data: AttendanceDeductionRequest,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):

    # GET EMPLOYEE

    employee = (
        db.query(Employee)
        .filter(
            Employee.id == deduction_data.employee_id,
            Employee.is_active == True
        )
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found or inactive"
        )

    if not employee.joining_date:
        raise HTTPException(
            status_code=400,
            detail="Employee joining date is required"
        )

    month = deduction_data.payroll_month
    year = deduction_data.payroll_year

    first_day = date(year, month, 1)

    last_day = date(
        year,
        month,
        monthrange(year, month)[1]
    )

    today = date.today()

    # PREVENT FUTURE MONTH CALCULATION

    if first_day > today:
        raise HTTPException(
            status_code=400,
            detail="Cannot calculate deductions for a future month"
        )

    # VALIDATE EMPLOYEE JOINING DATE

    if employee.joining_date > min(last_day, today):
        raise HTTPException(
            status_code=400,
            detail="Employee has not joined during the selected period"
        )

    # CALCULATE TOTAL MONTHLY WORKING DAYS

    total_working_days = 0

    current_date = first_day

    while current_date <= last_day:

        if is_working_day(current_date):
            total_working_days += 1

        current_date += timedelta(days=1)

    if total_working_days == 0:
        raise HTTPException(
            status_code=400,
            detail="No working days found"
        )

    # REUSE MONTHLY ATTENDANCE SUMMARY

    attendance_summary = get_monthly_attendance_summary(
        month=month,
        year=year,
        db=db,
        current_user=current_user
    )

    # FIND SELECTED EMPLOYEE SUMMARY

    employee_summary = next(
        (
            record
            for record in attendance_summary
            if record["employee_id"] == employee.id
        ),
        None
    )

    if employee_summary is None:
        raise HTTPException(
            status_code=404,
            detail="Employee attendance summary not found"
        )

    present_days = employee_summary["present_days"]

    absent_days = employee_summary["absent_days"]

    half_days = employee_summary["half_days"]

    # CALCULATE LOSS OF PAY DAYS

    loss_of_pay_days = (
        Decimal(absent_days)
        + Decimal(half_days) / Decimal("2")
    )

    if loss_of_pay_days > Decimal(total_working_days):
        raise HTTPException(
            status_code=400,
            detail="Loss of pay days exceed monthly working days"
        )

    # CALCULATE PER DAY SALARY

    per_day_salary = (
        deduction_data.basic_salary
        / Decimal(total_working_days)
    )

    # CALCULATE ATTENDANCE DEDUCTION

    attendance_deduction = (
        per_day_salary * loss_of_pay_days
    ).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )

    # RETURN CALCULATION RESULT

    return AttendanceDeductionResponse(
        employee_id=employee.id,
        payroll_month=month,
        payroll_year=year,
        basic_salary=deduction_data.basic_salary,
        total_working_days=total_working_days,
        present_days=present_days,
        absent_days=absent_days,
        half_days=half_days,
        loss_of_pay_days=loss_of_pay_days,
        per_day_salary=per_day_salary.quantize(
            Decimal("0.01"),
            rounding=ROUND_HALF_UP
        ),
        attendance_deduction=attendance_deduction
    )


# =====================================
# 2. CREATE MONTHLY PAYROLL
# HR / ADMIN ONLY
# =====================================

@router.post(
    "/",
    response_model=PayrollResponse,
    status_code=201
)
def create_payroll(
    payroll_data: PayrollCreate,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):

    # GET EMPLOYEE

    employee = (
        db.query(Employee)
        .filter(
            Employee.id == payroll_data.employee_id,
            Employee.is_active == True
        )
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found or inactive"
        )

    # PREVENT DUPLICATE PAYROLL

    existing_payroll = (
        db.query(Payroll)
        .filter(
            Payroll.employee_id == payroll_data.employee_id,
            Payroll.payroll_month == payroll_data.payroll_month,
            Payroll.payroll_year == payroll_data.payroll_year
        )
        .first()
    )

    if existing_payroll:
        raise HTTPException(
            status_code=409,
            detail="Payroll already exists for this employee and month"
        )

    # CALCULATE GROSS SALARY

    gross_salary = (
        payroll_data.basic_salary
        + payroll_data.allowances
    )

    # CALCULATE TOTAL DEDUCTIONS

    total_deductions = (
        payroll_data.attendance_deduction
        + payroll_data.other_deductions
    )

    if total_deductions > gross_salary:
        raise HTTPException(
            status_code=400,
            detail="Total deductions cannot exceed gross salary"
        )

    # CALCULATE NET SALARY

    net_salary = gross_salary - total_deductions

    # CREATE PAYROLL RECORD

    new_payroll = Payroll(
        employee_id=payroll_data.employee_id,
        payroll_month=payroll_data.payroll_month,
        payroll_year=payroll_data.payroll_year,
        basic_salary=payroll_data.basic_salary,
        allowances=payroll_data.allowances,
        attendance_deduction=payroll_data.attendance_deduction,
        other_deductions=payroll_data.other_deductions,
        gross_salary=gross_salary,
        net_salary=net_salary,
        status="DRAFT",
        notes=payroll_data.notes,
        generated_by=current_user.id
    )

    try:

        db.add(new_payroll)
        db.commit()
        db.refresh(new_payroll)

    except Exception:

        db.rollback()
        raise

    return new_payroll


# =====================================
# 3. GET ALL PAYROLL RECORDS
# HR / ADMIN ONLY
# =====================================

@router.get(
    "/",
    response_model=list[PayrollResponse]
)
def get_all_payrolls(
    employee_id: int | None = None,
    payroll_month: int | None = None,
    payroll_year: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):

    query = db.query(Payroll)

    # FILTER BY EMPLOYEE

    if employee_id is not None:

        query = query.filter(
            Payroll.employee_id == employee_id
        )

    # FILTER BY MONTH

    if payroll_month is not None:

        if payroll_month < 1 or payroll_month > 12:
            raise HTTPException(
                status_code=400,
                detail="Payroll month must be between 1 and 12"
            )

        query = query.filter(
            Payroll.payroll_month == payroll_month
        )

    # FILTER BY YEAR

    if payroll_year is not None:

        if payroll_year < 2000 or payroll_year > 2100:
            raise HTTPException(
                status_code=400,
                detail="Payroll year must be between 2000 and 2100"
            )

        query = query.filter(
            Payroll.payroll_year == payroll_year
        )

    # RETURN SORTED PAYROLL RECORDS

    return query.order_by(
        Payroll.payroll_year.desc(),
        Payroll.payroll_month.desc(),
        Payroll.employee_id
    ).all()


# =====================================
# 4. APPROVE PAYROLL
# HR / ADMIN ONLY
# =====================================

@router.put(
    "/{payroll_id}/approve",
    response_model=PayrollResponse
)
def approve_payroll(
    payroll_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):

    payroll = (
        db.query(Payroll)
        .filter(Payroll.id == payroll_id)
        .first()
    )

    if not payroll:
        raise HTTPException(
            status_code=404,
            detail="Payroll record not found"
        )

    # ONLY DRAFT PAYROLL CAN BE APPROVED

    if payroll.status != "DRAFT":
        raise HTTPException(
            status_code=400,
            detail="Only draft payroll records can be approved"
        )

    payroll.status = "APPROVED"

    try:

        db.commit()
        db.refresh(payroll)

    except Exception:

        db.rollback()
        raise

    return payroll


# =====================================
# 5. MARK PAYROLL AS PAID
# HR / ADMIN ONLY
# =====================================

@router.put(
    "/{payroll_id}/pay",
    response_model=PayrollResponse
)
def mark_payroll_as_paid(
    payroll_id: int,
    payment_data: PayrollPaymentRequest,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR")
    )
):

    # GET PAYROLL RECORD

    payroll = (
        db.query(Payroll)
        .filter(Payroll.id == payroll_id)
        .with_for_update()
        .first()
    )

    if not payroll:
        raise HTTPException(
            status_code=404,
            detail="Payroll record not found"
        )

    # PREVENT DUPLICATE PAYMENT

    if payroll.status == "PAID":
        raise HTTPException(
            status_code=400,
            detail="This payroll has already been paid"
        )

    # ONLY APPROVED PAYROLL CAN BE PAID

    if payroll.status != "APPROVED":
        raise HTTPException(
            status_code=400,
            detail="Only approved payroll can be marked as paid"
        )

    # VALIDATE PAYMENT DATE

    if payment_data.payment_date > date.today():
        raise HTTPException(
            status_code=400,
            detail="Payment date cannot be in the future"
        )

    if payment_data.payment_date < payroll.created_at.date():
        raise HTTPException(
            status_code=400,
            detail="Payment date cannot be before payroll creation"
        )

    # VALIDATE PAYMENT REFERENCE

    payment_reference = (
        payment_data.payment_reference or ""
    ).strip()

    if (
        payment_data.payment_method in [
            "BANK_TRANSFER",
            "CHEQUE"
        ]
        and not payment_reference
    ):

        raise HTTPException(
            status_code=400,
            detail="Payment reference is required for bank transfer or cheque"
        )

    # SAVE PAYMENT DETAILS

    payroll.payment_date = payment_data.payment_date

    payroll.payment_method = payment_data.payment_method

    payroll.payment_reference = payment_reference or None

    payroll.paid_by = current_user.id

    payroll.status = "PAID"

    # COMMIT DATABASE CHANGES

    try:

        db.commit()
        db.refresh(payroll)

    except Exception:

        db.rollback()
        raise

    return payroll


# =====================================
# 6. EMPLOYEE VIEW OWN PAYROLL RECORDS
# APPROVED AND PAID ONLY
# =====================================

@router.get(
    "/my",
    response_model=list[PayrollResponse]
)
def get_my_payrolls(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("EMPLOYEE")
    )
):

    # FIND LOGGED-IN EMPLOYEE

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
            detail="No active employee record linked to this account"
        )

    # RETURN ONLY OWN APPROVED AND PAID PAYROLLS

    return (
        db.query(Payroll)
        .filter(
            Payroll.employee_id == employee.id,

            Payroll.status.in_([
                "APPROVED",
                "PAID"
            ])
        )
        .order_by(
            Payroll.payroll_year.desc(),
            Payroll.payroll_month.desc()
        )
        .all()
    )


# =====================================
# 7. DOWNLOAD SALARY PAYSLIP PDF
# ADMIN / HR / EMPLOYEE
# =====================================

@router.get(
    "/{payroll_id}/payslip",
    response_class=StreamingResponse,
    responses={
        200: {
            "content": {
                "application/pdf": {}
            },
            "description": "Salary payslip PDF"
        }
    }
)
def download_payslip(
    payroll_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_role("ADMIN", "HR", "EMPLOYEE")
    )
):

    # =====================================
    # VALIDATE USER ROLE
    # =====================================

    role = current_user.role

    # SUPPORT STRING-BASED ENUM ROLES

    role = getattr(role, "value", role)

    if role not in ["ADMIN", "HR", "EMPLOYEE"]:

        raise HTTPException(
            status_code=403,
            detail="You are not authorized to download payslips"
        )

    # =====================================
    # PREPARE PAYROLL QUERY
    # =====================================

    payroll_query = (
        db.query(Payroll)
        .filter(
            Payroll.id == payroll_id
        )
    )

    # =====================================
    # EMPLOYEE OWNERSHIP VALIDATION
    # =====================================

    if role == "EMPLOYEE":

        logged_in_employee = (
            db.query(Employee)
            .filter(
                Employee.user_id == current_user.id,
                Employee.is_active == True
            )
            .first()
        )

        if not logged_in_employee:

            raise HTTPException(
                status_code=404,
                detail="No active employee record linked to this account"
            )

        # EMPLOYEE CAN ONLY ACCESS OWN PAYROLL

        payroll_query = payroll_query.filter(
            Payroll.employee_id == logged_in_employee.id
        )

    # =====================================
    # GET AUTHORIZED PAYROLL RECORD
    # =====================================

    payroll = payroll_query.first()

    if not payroll:

        raise HTTPException(
            status_code=404,
            detail="Payroll record not found"
        )

    # =====================================
    # VALIDATE PAYROLL STATUS
    # =====================================

    if payroll.status not in ["APPROVED", "PAID"]:

        raise HTTPException(
            status_code=400,
            detail="Payslips are available only for approved or paid payrolls"
        )

    # =====================================
    # GET EMPLOYEE INFORMATION
    # =====================================

    employee = (
        db.query(Employee)
        .filter(
            Employee.id == payroll.employee_id
        )
        .first()
    )

    if not employee:

        raise HTTPException(
            status_code=404,
            detail="Employee record not found"
        )

    # =====================================
    # GENERATE PAYSLIP PDF IN MEMORY
    # =====================================

    pdf_buffer = generate_payslip_pdf(
        employee=employee,
        payroll=payroll
    )

    # =====================================
    # CREATE SAFE PDF FILE NAME
    # =====================================

    filename = (
        f"Payslip_EMP{employee.id}_"
        f"{payroll.payroll_year}_"
        f"{payroll.payroll_month:02d}.pdf"
    )

    # =====================================
    # STREAM PDF CONTENT
    # =====================================

    def stream_pdf():

        try:

            while True:

                chunk = pdf_buffer.read(8192)

                if not chunk:
                    break

                yield chunk

        finally:

            pdf_buffer.close()

    # =====================================
    # RETURN DOWNLOADABLE PDF RESPONSE
    # =====================================

    return StreamingResponse(
        stream_pdf(),
        media_type="application/pdf",
        headers={
            "Content-Disposition":
                f'attachment; filename="{filename}"',

            "Cache-Control":
                "no-store, private",

            "X-Content-Type-Options":
                "nosniff"
        }
    )