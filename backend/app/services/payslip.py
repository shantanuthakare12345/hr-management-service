from io import BytesIO
from calendar import month_name
from decimal import Decimal
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.units import mm

from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle
)

from num2words import num2words


# =====================================
# FORMAT CURRENCY
# =====================================

def format_currency(amount):

    return f"INR {Decimal(str(amount)):,.2f}"


# =====================================
# FORMAT DATE
# =====================================

def format_date(value):

    if not value:
        return "-"

    return value.strftime("%d-%m-%Y")


# =====================================
# FORMAT PAYMENT METHOD
# =====================================

def format_payment_method(method):

    methods = {
        "BANK_TRANSFER": "Bank Transfer",
        "CASH": "Cash",
        "CHEQUE": "Cheque"
    }

    return methods.get(method, method or "-")


# =====================================
# CONVERT SALARY AMOUNT INTO WORDS
# =====================================

def amount_to_words(amount):

    amount = Decimal(str(amount)).quantize(
        Decimal("0.01")
    )

    rupees = int(amount)

    paise = int(
        (amount - rupees) * 100
    )

    words = num2words(
        rupees,
        lang="en_IN"
    ).title()

    result = f"Rupees {words}"

    if paise > 0:

        paise_words = num2words(
            paise,
            lang="en_IN"
        ).title()

        result += f" and {paise_words} Paise"

    return result + " Only"


# =====================================
# GENERATE PAYSLIP PDF
# =====================================

def generate_payslip_pdf(employee, payroll):

    # CREATE PDF IN MEMORY

    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title="Salary Payslip",
        author="HR Management System"
    )

    elements = []

    # =====================================
    # COLORS
    # =====================================

    primary_color = colors.HexColor("#1E3A8A")

    light_blue = colors.HexColor("#EFF6FF")

    light_gray = colors.HexColor("#F8FAFC")

    border_color = colors.HexColor("#CBD5E1")

    green_color = colors.HexColor("#15803D")

    light_green = colors.HexColor("#F0FDF4")

    text_color = colors.HexColor("#334155")

    # =====================================
    # TEXT STYLES
    # =====================================

    styles = getSampleStyleSheet()

    company_style = ParagraphStyle(
        "CompanyTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=19,
        leading=24,
        textColor=primary_color,
        alignment=TA_CENTER
    )

    title_style = ParagraphStyle(
        "PayslipTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=15,
        leading=20,
        alignment=TA_CENTER,
        textColor=text_color
    )

    subtitle_style = ParagraphStyle(
        "PayslipSubtitle",
        parent=styles["Normal"],
        fontSize=11,
        leading=16,
        alignment=TA_CENTER,
        textColor=text_color
    )

    normal_style = ParagraphStyle(
        "PayslipNormal",
        parent=styles["Normal"],
        fontSize=10,
        leading=15,
        textColor=text_color,
        splitLongWords=True
    )

    footer_style = ParagraphStyle(
        "PayslipFooter",
        parent=styles["Normal"],
        fontSize=9,
        leading=14,
        alignment=TA_CENTER,
        textColor=colors.HexColor("#64748B")
    )

    # SAFE TEXT FOR PDF PARAGRAPHS

    def safe_text(value):

        return Paragraph(
            escape(str(value)),
            normal_style
        )

    # =====================================
    # EMPLOYEE AND PAYROLL INFORMATION
    # =====================================

    employee_name = (
        f"{employee.first_name} "
        f"{employee.last_name}"
    )

    employee_code = employee.employee_code

    payroll_period = (
        f"{month_name[payroll.payroll_month]} "
        f"{payroll.payroll_year}"
    )

    total_deductions = (
        payroll.attendance_deduction
        + payroll.other_deductions
    )

    payment_status = (
        "Paid"
        if payroll.status == "PAID"
        else "Pending Payment"
    )

    # =====================================
    # COMPANY HEADER
    # =====================================

    elements.append(
        Paragraph(
            "HR MANAGEMENT SYSTEM",
            company_style
        )
    )

    elements.append(Spacer(1, 8))

    elements.append(
        Paragraph(
            "SALARY PAYSLIP",
            title_style
        )
    )

    elements.append(
        Paragraph(
            payroll_period,
            subtitle_style
        )
    )

    elements.append(Spacer(1, 22))

    # =====================================
    # EMPLOYEE DETAILS TABLE
    # =====================================

    employee_data = [

        [
            "Employee Name",
            safe_text(employee_name),
            "Employee Code",
            safe_text(employee_code)
        ],

        [
            "Payroll Period",
            payroll_period,
            "Payroll Status",
            payroll.status
        ],

        [
            "Payment Date",
            format_date(payroll.payment_date),
            "Payment Method",
            format_payment_method(
                payroll.payment_method
            )
        ]

    ]

    employee_table = Table(
        employee_data,
        colWidths=[
            33 * mm,
            54 * mm,
            33 * mm,
            54 * mm
        ]
    )

    employee_table.setStyle(
        TableStyle([

            (
                "BACKGROUND",
                (0, 0),
                (-1, -1),
                light_gray
            ),

            (
                "FONTNAME",
                (0, 0),
                (-1, -1),
                "Helvetica"
            ),

            (
                "FONTNAME",
                (0, 0),
                (0, -1),
                "Helvetica-Bold"
            ),

            (
                "FONTNAME",
                (2, 0),
                (2, -1),
                "Helvetica-Bold"
            ),

            (
                "FONTSIZE",
                (0, 0),
                (-1, -1),
                9
            ),

            (
                "VALIGN",
                (0, 0),
                (-1, -1),
                "MIDDLE"
            ),

            (
                "GRID",
                (0, 0),
                (-1, -1),
                0.5,
                border_color
            ),

            (
                "TOPPADDING",
                (0, 0),
                (-1, -1),
                12
            ),

            (
                "BOTTOMPADDING",
                (0, 0),
                (-1, -1),
                12
            )

        ])
    )

    elements.append(employee_table)

    elements.append(Spacer(1, 22))

    # =====================================
    # EARNINGS AND DEDUCTIONS TABLE
    # =====================================

    salary_data = [

        [
            "Earnings",
            "Amount",
            "Deductions",
            "Amount"
        ],

        [
            "Basic Salary",
            format_currency(
                payroll.basic_salary
            ),
            "Attendance Deduction",
            format_currency(
                payroll.attendance_deduction
            )
        ],

        [
            "Allowances",
            format_currency(
                payroll.allowances
            ),
            "Other Deductions",
            format_currency(
                payroll.other_deductions
            )
        ],

        [
            "Gross Salary",
            format_currency(
                payroll.gross_salary
            ),
            "Total Deductions",
            format_currency(
                total_deductions
            )
        ]

    ]

    salary_table = Table(
        salary_data,
        colWidths=[
            47 * mm,
            40 * mm,
            47 * mm,
            40 * mm
        ]
    )

    salary_table.setStyle(
        TableStyle([

            # HEADER

            (
                "BACKGROUND",
                (0, 0),
                (-1, 0),
                primary_color
            ),

            (
                "TEXTCOLOR",
                (0, 0),
                (-1, 0),
                colors.white
            ),

            (
                "FONTNAME",
                (0, 0),
                (-1, 0),
                "Helvetica-Bold"
            ),

            # TABLE BODY

            (
                "FONTNAME",
                (0, 1),
                (-1, -1),
                "Helvetica"
            ),

            (
                "FONTSIZE",
                (0, 0),
                (-1, -1),
                9
            ),

            (
                "ROWBACKGROUNDS",
                (0, 1),
                (-1, -2),
                [
                    colors.white,
                    light_gray
                ]
            ),

            # TOTAL ROW

            (
                "BACKGROUND",
                (0, -1),
                (-1, -1),
                light_blue
            ),

            (
                "FONTNAME",
                (0, -1),
                (-1, -1),
                "Helvetica-Bold"
            ),

            # ALIGNMENT

            (
                "ALIGN",
                (1, 0),
                (1, -1),
                "RIGHT"
            ),

            (
                "ALIGN",
                (3, 0),
                (3, -1),
                "RIGHT"
            ),

            (
                "VALIGN",
                (0, 0),
                (-1, -1),
                "MIDDLE"
            ),

            (
                "GRID",
                (0, 0),
                (-1, -1),
                0.5,
                border_color
            ),

            (
                "TOPPADDING",
                (0, 0),
                (-1, -1),
                14
            ),

            (
                "BOTTOMPADDING",
                (0, 0),
                (-1, -1),
                14
            )

        ])
    )

    elements.append(salary_table)

    elements.append(Spacer(1, 20))

    # =====================================
    # NET SALARY
    # =====================================

    net_salary_data = [

        [
            "NET SALARY",
            format_currency(
                payroll.net_salary
            )
        ]

    ]

    net_salary_table = Table(
        net_salary_data,
        colWidths=[
            87 * mm,
            87 * mm
        ]
    )

    net_salary_table.setStyle(
        TableStyle([

            (
                "BACKGROUND",
                (0, 0),
                (-1, -1),
                light_green
            ),

            (
                "TEXTCOLOR",
                (0, 0),
                (-1, -1),
                green_color
            ),

            (
                "FONTNAME",
                (0, 0),
                (-1, -1),
                "Helvetica-Bold"
            ),

            (
                "FONTSIZE",
                (0, 0),
                (-1, -1),
                16
            ),

            (
                "ALIGN",
                (1, 0),
                (1, -1),
                "RIGHT"
            ),

            (
                "BOX",
                (0, 0),
                (-1, -1),
                1,
                green_color
            ),

            (
                "TOPPADDING",
                (0, 0),
                (-1, -1),
                18
            ),

            (
                "BOTTOMPADDING",
                (0, 0),
                (-1, -1),
                18
            )

        ])
    )

    elements.append(net_salary_table)

    elements.append(Spacer(1, 10))

    # =====================================
    # SALARY AMOUNT IN WORDS
    # =====================================

    elements.append(
        Paragraph(
            "<b>Amount in Words:</b> "
            + escape(
                amount_to_words(
                    payroll.net_salary
                )
            ),
            normal_style
        )
    )

    elements.append(Spacer(1, 24))

    # =====================================
    # PAYMENT INFORMATION
    # =====================================

    elements.append(
        Paragraph(
            "<b>Payment Information</b>",
            normal_style
        )
    )

    elements.append(Spacer(1, 10))

    payment_data = [

        [
            "Payment Status",
            payment_status
        ],

        [
            "Payment Date",
            format_date(
                payroll.payment_date
            )
        ],

        [
            "Payment Method",
            format_payment_method(
                payroll.payment_method
            )
        ],

        [
            "Payment Reference",
            safe_text(
                payroll.payment_reference or "-"
            )
        ]

    ]

    payment_table = Table(
        payment_data,
        colWidths=[
            55 * mm,
            119 * mm
        ]
    )

    payment_table.setStyle(
        TableStyle([

            (
                "BACKGROUND",
                (0, 0),
                (-1, -1),
                light_gray
            ),

            (
                "FONTNAME",
                (0, 0),
                (0, -1),
                "Helvetica-Bold"
            ),

            (
                "FONTSIZE",
                (0, 0),
                (-1, -1),
                10
            ),

            (
                "VALIGN",
                (0, 0),
                (-1, -1),
                "MIDDLE"
            ),

            (
                "GRID",
                (0, 0),
                (-1, -1),
                0.5,
                border_color
            ),

            (
                "TOPPADDING",
                (0, 0),
                (-1, -1),
                10
            ),

            (
                "BOTTOMPADDING",
                (0, 0),
                (-1, -1),
                10
            )

        ])
    )

    elements.append(payment_table)

    elements.append(Spacer(1, 20))

    # =====================================
    # PENDING PAYMENT MESSAGE
    # =====================================

    if payroll.status == "APPROVED":

        elements.append(
            Paragraph(
                "<b>Note:</b> Salary has been "
                "approved. Payment is currently pending.",
                normal_style
            )
        )

        elements.append(Spacer(1, 15))

    # =====================================
    # PAYSLIP FOOTER
    # =====================================

    elements.append(Spacer(1, 18))

    elements.append(
        Paragraph(
            "This is a system-generated payslip "
            "and does not require a signature.",
            footer_style
        )
    )

    elements.append(Spacer(1, 5))

    elements.append(
        Paragraph(
            "Generated by HR Management System",
            footer_style
        )
    )

    # =====================================
    # BUILD AND RETURN PDF
    # =====================================

    document.build(elements)

    buffer.seek(0)

    return buffer