import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import {
  Plus,
  Wallet,
  CheckCircle,
  RefreshCw,
  Calculator,
  CreditCard,
  Eye,
} from "lucide-react";

import {
  createPayroll,
  getAllPayrolls,
  approvePayroll,
  calculateAttendanceDeduction,
  markPayrollAsPaid,
  type PaymentMethod,
  type Payroll as PayrollRecord,
  type AttendanceDeductionResponse,
} from "../../api/payroll";

import {
  getEmployees,
  type Employee,
} from "../../api/employees";

import "./Payroll.css";

/* =====================================
   CONSTANTS
===================================== */

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const getDefaultForm = () => ({
  employee_id: "",
  payroll_month: String(new Date().getMonth() + 1),
  payroll_year: String(new Date().getFullYear()),
  basic_salary: "",
  allowances: "0",
  attendance_deduction: "0",
  other_deductions: "0",
  notes: "",
});

/* =====================================
   GET LOCAL DATE
===================================== */

const localDate = () => {
  const now = new Date();

  return `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
};

/* =====================================
   FORMAT PAYMENT METHOD
===================================== */

const paymentMethodLabel = (
  method: string | null
) => {
  if (method === "BANK_TRANSFER") {
    return "Bank Transfer";
  }

  if (method === "CASH") {
    return "Cash";
  }

  if (method === "CHEQUE") {
    return "Cheque";
  }

  return method || "-";
};

/* =====================================
   PAYROLL COMPONENT
===================================== */

export default function Payroll() {

  // STATE MANAGEMENT

  const [records, setRecords] =
    useState<PayrollRecord[]>([]);

  const [employees, setEmployees] =
    useState<Employee[]>([]);

  const [formData, setFormData] =
    useState(getDefaultForm);

  const [showForm, setShowForm] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [calculating, setCalculating] =
    useState(false);

  const [deductionResult, setDeductionResult] =
    useState<AttendanceDeductionResponse | null>(
      null
    );

  const [error, setError] = useState("");

  const [message, setMessage] = useState("");

  const [employeeError, setEmployeeError] =
    useState("");

  const requestId = useRef(0);

  // PAYMENT STATES - NEW

  const [paymentRecord, setPaymentRecord] =
    useState<PayrollRecord | null>(null);

  const [paymentDate, setPaymentDate] =
    useState(localDate);

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("BANK_TRANSFER");

  const [paymentReference, setPaymentReference] =
    useState("");

  const [paymentError, setPaymentError] =
    useState("");

  const paymentLock = useRef(false);

  // FILTERS

  const [month, setMonth] = useState(
    new Date().getMonth() + 1
  );

  const [year, setYear] = useState(
    new Date().getFullYear()
  );

  const [employeeId, setEmployeeId] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState("all");

  /* =====================================
     FORMAT CURRENCY
  ===================================== */

  const formatCurrency = (
    value: number | string
  ) => {
    return Number(value).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  /* =====================================
     API ERROR HANDLING
  ===================================== */

  const getErrorMessage = (err: unknown) => {

    const apiError = err as {
      response?: {
        data?: {
          detail?: string;
        };
      };
    };

    const detail =
      apiError.response?.data?.detail;

    return typeof detail === "string"
      ? detail
      : "Something went wrong. Please try again.";
  };

  /* =====================================
     LOAD EMPLOYEES
  ===================================== */

  useEffect(() => {

    const loadEmployees = async () => {

      try {

        const firstPage =
          await getEmployees(1, 10);

        const allEmployees = [
          ...firstPage.employees,
        ];

        for (
          let page = 2;
          page <= firstPage.total_pages;
          page++
        ) {

          const response =
            await getEmployees(page, 10);

          allEmployees.push(
            ...response.employees
          );
        }

        setEmployees(allEmployees);

      } catch (err) {

        setEmployeeError(
          getErrorMessage(err)
        );
      }
    };

    void loadEmployees();

  }, []);

  /* =====================================
     LOAD PAYROLL RECORDS
  ===================================== */

  const loadPayrolls = async (
    selectedEmployee: string,
    selectedMonth: number,
    selectedYear: number
  ) => {

    const currentRequest =
      ++requestId.current;

    setLoading(true);
    setError("");

    try {

      const response = await getAllPayrolls(
        selectedEmployee
          ? Number(selectedEmployee)
          : undefined,
        selectedMonth,
        selectedYear
      );

      if (
        currentRequest === requestId.current
      ) {
        setRecords(response);
      }

    } catch (err) {

      if (
        currentRequest === requestId.current
      ) {
        setRecords([]);
        setError(getErrorMessage(err));
      }

    } finally {

      if (
        currentRequest === requestId.current
      ) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {

    void loadPayrolls(
      employeeId,
      month,
      year
    );

  }, [employeeId, month, year]);

  /* =====================================
     GET EMPLOYEE NAME
  ===================================== */

  const getEmployeeName = (id: number) => {

    const employee = employees.find(
      (item) => item.id === id
    );

    return employee
      ? `${employee.first_name} ${employee.last_name}`
      : `Employee #${id}`;
  };

  /* =====================================
     FILTER PAYROLL RECORDS
  ===================================== */

  const filteredRecords = records.filter(
    (record) =>
      statusFilter === "all" ||
      record.status === statusFilter
  );

  /* =====================================
     PAYROLL SUMMARY
  ===================================== */

  const draftCount = filteredRecords.filter(
    (record) => record.status === "DRAFT"
  ).length;

  const approvedCount = filteredRecords.filter(
    (record) => record.status === "APPROVED"
  ).length;

  const paidCount = filteredRecords.filter(
    (record) => record.status === "PAID"
  ).length;

  const totalGrossSalary =
    filteredRecords.reduce(
      (total, record) =>
        total + Number(record.gross_salary),
      0
    );

  const totalDeductions =
    filteredRecords.reduce(
      (total, record) =>
        total +
        Number(record.attendance_deduction) +
        Number(record.other_deductions),
      0
    );

  const totalNetSalary =
    filteredRecords.reduce(
      (total, record) =>
        total + Number(record.net_salary),
      0
    );

  /* =====================================
     LIVE SALARY PREVIEW
  ===================================== */

  const basicSalary =
    Number(formData.basic_salary);

  const allowances =
    Number(formData.allowances);

  const attendanceDeduction =
    Number(formData.attendance_deduction);

  const otherDeductions =
    Number(formData.other_deductions);

  const grossSalary =
    basicSalary + allowances;

  const deductions =
    attendanceDeduction + otherDeductions;

  const netSalary =
    grossSalary - deductions;

  /* =====================================
     UPDATE PAYROLL FORM
  ===================================== */

  const updateForm = (
    field: keyof typeof formData,
    value: string
  ) => {

    const affectsDeduction = [
      "employee_id",
      "payroll_month",
      "payroll_year",
      "basic_salary",
    ].includes(field);

    if (affectsDeduction) {

      setDeductionResult(null);

      setFormData((previous) => ({
        ...previous,
        [field]: value,
        attendance_deduction: "0",
      }));

    } else {

      setFormData((previous) => ({
        ...previous,
        [field]: value,
      }));
    }

    setMessage("");
    setError("");
  };

  /* =====================================
     CALCULATE ATTENDANCE DEDUCTION
  ===================================== */

  const handleCalculateDeduction =
    async () => {

      setError("");
      setMessage("");
      setDeductionResult(null);

      if (!formData.employee_id) {

        setError(
          "Please select an employee."
        );

        return;
      }

      if (
        !formData.basic_salary.trim() ||
        !Number.isFinite(basicSalary) ||
        basicSalary <= 0
      ) {

        setError(
          "Please enter a valid basic salary."
        );

        return;
      }

      const selectedYear =
        Number(formData.payroll_year);

      if (
        !Number.isInteger(selectedYear) ||
        selectedYear < 2000 ||
        selectedYear > 2100
      ) {

        setError(
          "Please enter a valid payroll year."
        );

        return;
      }

      setCalculating(true);

      setFormData((previous) => ({
        ...previous,
        attendance_deduction: "0",
      }));

      try {

        const response =
          await calculateAttendanceDeduction({

            employee_id:
              Number(formData.employee_id),

            payroll_month:
              Number(formData.payroll_month),

            payroll_year: selectedYear,

            basic_salary: basicSalary,
          });

        setDeductionResult(response);

        setFormData((previous) => ({
          ...previous,

          attendance_deduction: Number(
            response.attendance_deduction
          ).toFixed(2),
        }));

        setMessage(
          "Suggested attendance deduction calculated successfully."
        );

      } catch (err) {

        setError(getErrorMessage(err));

      } finally {

        setCalculating(false);
      }
    };

  /* =====================================
     OPEN PAYROLL FORM
  ===================================== */

  const handleCreate = () => {

    setFormData({
      ...getDefaultForm(),
      employee_id: employeeId,
      payroll_month: String(month),
      payroll_year: String(year),
    });

    setDeductionResult(null);
    setPaymentRecord(null);
    setShowForm(true);
    setError("");
    setMessage("");
  };

  /* =====================================
     CANCEL PAYROLL FORM
  ===================================== */

  const handleCancel = () => {

    setShowForm(false);
    setFormData(getDefaultForm());
    setDeductionResult(null);
    setError("");
    setMessage("");
  };

  /* =====================================
     GENERATE PAYROLL
  ===================================== */

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {

    event.preventDefault();

    if (saving || calculating) return;

    setError("");
    setMessage("");

    if (!formData.employee_id) {

      setError(
        "Please select an employee."
      );

      return;
    }

    const amounts = [
      basicSalary,
      allowances,
      attendanceDeduction,
      otherDeductions,
    ];

    if (
      !formData.basic_salary.trim() ||
      amounts.some(
        (amount) =>
          !Number.isFinite(amount) ||
          amount < 0
      )
    ) {

      setError(
        "Please enter valid salary amounts."
      );

      return;
    }

    if (deductions > grossSalary) {

      setError(
        "Total deductions cannot exceed gross salary."
      );

      return;
    }

    const payrollData = {

      employee_id:
        Number(formData.employee_id),

      payroll_month:
        Number(formData.payroll_month),

      payroll_year:
        Number(formData.payroll_year),

      basic_salary: basicSalary,

      allowances,

      attendance_deduction:
        attendanceDeduction,

      other_deductions:
        otherDeductions,

      notes:
        formData.notes.trim() || undefined,
    };

    if (
      !window.confirm(
        "Generate payroll with the entered salary and deductions?"
      )
    ) {
      return;
    }

    setSaving(true);

    try {

      await createPayroll(payrollData);

      setMessage(
        "Payroll generated successfully."
      );

      setShowForm(false);
      setDeductionResult(null);
      setFormData(getDefaultForm());

      setEmployeeId("");
      setStatusFilter("all");

      setMonth(payrollData.payroll_month);
      setYear(payrollData.payroll_year);

      await loadPayrolls(
        "",
        payrollData.payroll_month,
        payrollData.payroll_year
      );

    } catch (err) {

      setError(getErrorMessage(err));

    } finally {

      setSaving(false);
    }
  };

  /* =====================================
     APPROVE PAYROLL
  ===================================== */

  const handleApprove = async (
    payrollId: number
  ) => {

    const confirmed = window.confirm(
      "Are you sure you want to approve this payroll?"
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {

      await approvePayroll(payrollId);

      setMessage(
        "Payroll approved successfully."
      );

      await loadPayrolls(
        employeeId,
        month,
        year
      );

    } catch (err) {

      setError(getErrorMessage(err));

    } finally {

      setSaving(false);
    }
  };

  /* =====================================
     OPEN PAYMENT FORM - NEW
  ===================================== */

  const openPayment = (
    record: PayrollRecord
  ) => {

    if (
      record.status !== "APPROVED" &&
      record.status !== "PAID"
    ) {
      return;
    }

    setPaymentRecord(record);

    setPaymentDate(
      record.payment_date || localDate()
    );

    setPaymentMethod(
      record.payment_method || "BANK_TRANSFER"
    );

    setPaymentReference(
      record.payment_reference || ""
    );

    setPaymentError("");
    setError("");
    setMessage("");
  };

  /* =====================================
     CANCEL PAYMENT FORM
  ===================================== */

  const handleCancelPayment = () => {

    if (paymentLock.current) return;

    setPaymentRecord(null);
    setPaymentDate(localDate());
    setPaymentMethod("BANK_TRANSFER");
    setPaymentReference("");
    setPaymentError("");
  };

  /* =====================================
     MARK PAYROLL AS PAID - NEW
  ===================================== */

  const handlePayment = async (
    event: FormEvent<HTMLFormElement>
  ) => {

    event.preventDefault();

    if (
      paymentLock.current ||
      saving ||
      !paymentRecord ||
      paymentRecord.status !== "APPROVED"
    ) {
      return;
    }

    setPaymentError("");
    setError("");
    setMessage("");

    // VALIDATE PAYMENT DATE

    if (!paymentDate) {

      setPaymentError(
        "Please select a payment date."
      );

      return;
    }

    if (paymentDate > localDate()) {

      setPaymentError(
        "Payment date cannot be in the future."
      );

      return;
    }

    if (
      paymentDate <
      paymentRecord.created_at.slice(0, 10)
    ) {

      setPaymentError(
        "Payment date cannot be before payroll creation."
      );

      return;
    }

    // VALIDATE PAYMENT REFERENCE

    if (
      paymentMethod !== "CASH" &&
      !paymentReference.trim()
    ) {

      setPaymentError(
        "Payment reference is required for bank transfer or cheque."
      );

      return;
    }

    if (paymentReference.trim().length > 100) {

      setPaymentError(
        "Payment reference cannot exceed 100 characters."
      );

      return;
    }

    // CONFIRM PAYMENT

    const confirmed = window.confirm(
      `Confirm that ${formatCurrency(
        paymentRecord.net_salary
      )} has already been paid to ${getEmployeeName(
        paymentRecord.employee_id
      )}? This action only records the payment.`
    );

    if (!confirmed) return;

    paymentLock.current = true;
    setSaving(true);

    try {

      await markPayrollAsPaid(
        paymentRecord.id,
        {
          payment_date: paymentDate,

          payment_method: paymentMethod,

          payment_reference:
            paymentReference.trim() || null,
        }
      );

      setMessage(
        "Salary payment recorded successfully."
      );

      setPaymentRecord(null);
      setPaymentDate(localDate());
      setPaymentMethod("BANK_TRANSFER");
      setPaymentReference("");
      setPaymentError("");

      setStatusFilter("all");

      await loadPayrolls(
        employeeId,
        month,
        year
      );

    } catch (err) {

      setPaymentError(
        getErrorMessage(err)
      );

    } finally {

      paymentLock.current = false;
      setSaving(false);
    }
  };

  /* =====================================
     RESET FILTERS
  ===================================== */

  const handleReset = () => {

    const today = new Date();

    setMonth(today.getMonth() + 1);
    setYear(today.getFullYear());
    setEmployeeId("");
    setStatusFilter("all");
  };

  /* =====================================
     PAGE UI
  ===================================== */

  return (

    <div className="payroll-page">

      {/* PAGE HEADER */}

      <div className="payroll-header">

        <div>

          <h1>Payroll Management</h1>

          <p>
            Generate and manage monthly employee salaries
          </p>

        </div>

        <button
          className="payroll-primary-btn"
          onClick={handleCreate}
          disabled={
            saving ||
            showForm ||
            !!paymentRecord
          }
        >

          <Plus size={18} />

          Generate Payroll

        </button>

      </div>

      {/* SUCCESS MESSAGE */}

      {message && (

        <div className="payroll-success">
          {message}
        </div>

      )}

      {/* ERROR MESSAGE */}

      {error && (

        <div className="payroll-error">
          {error}
        </div>

      )}

      {employeeError && (

        <div className="payroll-error">

          Unable to load employees:{" "}
          {employeeError}

        </div>

      )}

      {/* PAYROLL SUMMARY CARDS */}

      <div className="payroll-summary">

        <div className="payroll-card">

          <span>Total Payroll Records</span>

          <h2>{filteredRecords.length}</h2>

        </div>

        <div className="payroll-card draft">

          <span>Draft Payrolls</span>

          <h2>{draftCount}</h2>

        </div>

        <div className="payroll-card approved">

          <span>Approved Payrolls</span>

          <h2>{approvedCount}</h2>

        </div>

        {/* PAID PAYROLL CARD - NEW */}

        <div className="payroll-card paid">

          <span>Paid Payrolls</span>

          <h2>{paidCount}</h2>

        </div>

        <div className="payroll-card gross">

          <span>Total Gross Salary</span>

          <h2>
            {formatCurrency(totalGrossSalary)}
          </h2>

        </div>

        <div className="payroll-card deductions">

          <span>Total Deductions</span>

          <h2>
            {formatCurrency(totalDeductions)}
          </h2>

        </div>

        <div className="payroll-card net">

          <span>Total Net Salary</span>

          <h2>
            {formatCurrency(totalNetSalary)}
          </h2>

        </div>

      </div>

      {/* GENERATE PAYROLL FORM */}

      {showForm && (

        <div className="payroll-form-card">

          <h2>

            <Wallet size={22} />

            Generate Monthly Payroll

          </h2>

          <form onSubmit={handleSubmit}>

            <fieldset
              disabled={saving || calculating}
              style={{
                border: 0,
                padding: 0,
                margin: 0,
                minWidth: 0,
              }}
            >

              <div className="payroll-form-grid">

                {/* EMPLOYEE */}

                <div className="payroll-form-group">

                  <label htmlFor="payrollEmployee">
                    Employee
                  </label>

                  <select
                    id="payrollEmployee"
                    required
                    value={formData.employee_id}
                    onChange={(e) =>
                      updateForm(
                        "employee_id",
                        e.target.value
                      )
                    }
                  >

                    <option value="">
                      Select Employee
                    </option>

                    {employees
                      .filter(
                        (employee) =>
                          employee.is_active
                      )
                      .map((employee) => (

                        <option
                          key={employee.id}
                          value={employee.id}
                        >

                          {employee.employee_code} -{" "}
                          {employee.first_name}{" "}
                          {employee.last_name}

                        </option>

                      ))}

                  </select>

                </div>

                {/* PAYROLL MONTH */}

                <div className="payroll-form-group">

                  <label htmlFor="payrollMonth">
                    Payroll Month
                  </label>

                  <select
                    id="payrollMonth"
                    value={formData.payroll_month}
                    onChange={(e) =>
                      updateForm(
                        "payroll_month",
                        e.target.value
                      )
                    }
                  >

                    {months.map((item, index) => (

                      <option
                        key={item}
                        value={index + 1}
                      >

                        {item}

                      </option>

                    ))}

                  </select>

                </div>

                {/* PAYROLL YEAR */}

                <div className="payroll-form-group">

                  <label htmlFor="payrollYear">
                    Payroll Year
                  </label>

                  <input
                    id="payrollYear"
                    type="number"
                    min="2000"
                    max="2100"
                    step="1"
                    required
                    value={formData.payroll_year}
                    onChange={(e) =>
                      updateForm(
                        "payroll_year",
                        e.target.value
                      )
                    }
                  />

                </div>

                {/* BASIC SALARY */}

                <div className="payroll-form-group">

                  <label htmlFor="basicSalary">
                    Basic Salary (₹)
                  </label>

                  <input
                    id="basicSalary"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formData.basic_salary}
                    onChange={(e) =>
                      updateForm(
                        "basic_salary",
                        e.target.value
                      )
                    }
                  />

                </div>

                {/* ALLOWANCES */}

                <div className="payroll-form-group">

                  <label htmlFor="allowances">
                    Allowances (₹)
                  </label>

                  <input
                    id="allowances"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formData.allowances}
                    onChange={(e) =>
                      updateForm(
                        "allowances",
                        e.target.value
                      )
                    }
                  />

                </div>

                {/* OTHER DEDUCTIONS */}

                <div className="payroll-form-group">

                  <label htmlFor="otherDeductions">
                    Other Deductions (₹)
                  </label>

                  <input
                    id="otherDeductions"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formData.other_deductions}
                    onChange={(e) =>
                      updateForm(
                        "other_deductions",
                        e.target.value
                      )
                    }
                  />

                </div>

              </div>

              {/* ATTENDANCE DEDUCTION */}

              <div className="payroll-deduction-section">

                <div className="payroll-deduction-header">

                  <div>

                    <h3>
                      Attendance-Based Deduction
                    </h3>

                    <p>
                      Calculate suggested deductions from
                      monthly attendance records.
                    </p>

                  </div>

                  <button
                    type="button"
                    className="payroll-primary-btn"
                    onClick={handleCalculateDeduction}
                    disabled={calculating || saving}
                  >

                    <Calculator size={18} />

                    {calculating
                      ? "Calculating..."
                      : "Calculate Deduction"}

                  </button>

                </div>

                {/* ATTENDANCE BREAKDOWN */}

                {deductionResult && (

                  <div className="payroll-deduction-result">

                    <div className="payroll-deduction-grid">

                      <div className="payroll-deduction-item">

                        <span>Working Days</span>

                        <h3>
                          {deductionResult.total_working_days}
                        </h3>

                      </div>

                      <div className="payroll-deduction-item">

                        <span>Present Days</span>

                        <h3 className="payroll-green">
                          {deductionResult.present_days}
                        </h3>

                      </div>

                      <div className="payroll-deduction-item">

                        <span>Absent Days</span>

                        <h3 className="payroll-red">
                          {deductionResult.absent_days}
                        </h3>

                      </div>

                      <div className="payroll-deduction-item">

                        <span>Half Days</span>

                        <h3>
                          {deductionResult.half_days}
                        </h3>

                      </div>

                      <div className="payroll-deduction-item">

                        <span>Loss of Pay Days</span>

                        <h3>
                          {deductionResult.loss_of_pay_days}
                        </h3>

                      </div>

                      <div className="payroll-deduction-item">

                        <span>Per Day Salary</span>

                        <h3>
                          {formatCurrency(
                            deductionResult.per_day_salary
                          )}
                        </h3>

                      </div>

                    </div>

                    {/* CALCULATED DEDUCTION */}

                    <div className="payroll-calculated-deduction">

                      <span>
                        Suggested Attendance Deduction
                      </span>

                      <h2 className="payroll-red">

                        {formatCurrency(
                          deductionResult.attendance_deduction
                        )}

                      </h2>

                      {Number(
                        deductionResult.attendance_deduction
                      ) !== attendanceDeduction && (

                        <p>
                          Suggested amount manually adjusted.
                        </p>

                      )}

                    </div>

                    <p>
                      Review this provisional deduction before
                      generating payroll.
                    </p>

                  </div>

                )}

                {/* ATTENDANCE DEDUCTION INPUT */}

                <div className="payroll-form-group">

                  <label htmlFor="attendanceDeduction">
                    Attendance Deduction (₹)
                  </label>

                  <input
                    id="attendanceDeduction"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formData.attendance_deduction}
                    onChange={(e) =>
                      updateForm(
                        "attendance_deduction",
                        e.target.value
                      )
                    }
                  />

                </div>

              </div>

              {/* NOTES */}

              <div className="payroll-form-group">

                <label htmlFor="payrollNotes">
                  Notes
                </label>

                <textarea
                  id="payrollNotes"
                  rows={3}
                  placeholder="Enter payroll notes"
                  value={formData.notes}
                  onChange={(e) =>
                    updateForm(
                      "notes",
                      e.target.value
                    )
                  }
                />

              </div>

              {/* LIVE SALARY PREVIEW */}

              <div className="payroll-preview">

                <div>

                  <span>Gross Salary</span>

                  <h3>
                    {formatCurrency(grossSalary)}
                  </h3>

                </div>

                <div>

                  <span>Total Deductions</span>

                  <h3 className="payroll-red">
                    {formatCurrency(deductions)}
                  </h3>

                </div>

                <div>

                  <span>Net Salary</span>

                  <h3
                    className={
                      netSalary < 0
                        ? "payroll-red"
                        : "payroll-green"
                    }
                  >

                    {formatCurrency(netSalary)}

                  </h3>

                </div>

              </div>

              {/* FORM ACTIONS */}

              <div className="payroll-form-actions">

                <button
                  type="button"
                  className="payroll-secondary-btn"
                  onClick={handleCancel}
                  disabled={saving || calculating}
                >

                  Cancel

                </button>

                <button
                  type="submit"
                  className="payroll-primary-btn"
                  disabled={
                    saving ||
                    calculating ||
                    netSalary < 0
                  }
                >

                  {saving
                    ? "Generating..."
                    : "Generate Payroll"}

                </button>

              </div>

            </fieldset>

          </form>

        </div>

      )}

      {/* =====================================
          PAYMENT FORM - NEW
      ====================================== */}

      {paymentRecord && (

        <div className="payroll-form-card payroll-payment-card">

          <h2>

            <CreditCard size={22} />

            {paymentRecord.status === "PAID"
              ? "Salary Payment Details"
              : "Record Salary Payment"}

          </h2>

          {/* SELECTED EMPLOYEE DETAILS */}

          <div className="payroll-payment-summary">

            <div>

              <span>Employee</span>

              <h3>
                {getEmployeeName(
                  paymentRecord.employee_id
                )}
              </h3>

            </div>

            <div>

              <span>Payroll Period</span>

              <h3>

                {months[
                  paymentRecord.payroll_month - 1
                ]}{" "}

                {paymentRecord.payroll_year}

              </h3>

            </div>

            <div>

              <span>Net Salary</span>

              <h3 className="payroll-green">

                {formatCurrency(
                  paymentRecord.net_salary
                )}

              </h3>

            </div>

          </div>

          {/* PAID PAYROLL DETAILS */}

          {paymentRecord.status === "PAID" ? (

            <>

              <div className="payroll-form-grid">

                <div className="payroll-form-group">

                  <label>Payment Status</label>

                  <div>

                    <span className="payroll-status paid">
                      PAID
                    </span>

                  </div>

                </div>

                <div className="payroll-form-group">

                  <label>Payment Date</label>

                  <span>
                    {paymentRecord.payment_date || "-"}
                  </span>

                </div>

                <div className="payroll-form-group">

                  <label>Payment Method</label>

                  <span>

                    {paymentMethodLabel(
                      paymentRecord.payment_method
                    )}

                  </span>

                </div>

                <div className="payroll-form-group">

                  <label>Payment Reference</label>

                  <span>
                    {paymentRecord.payment_reference || "-"}
                  </span>

                </div>

                <div className="payroll-form-group">

                  <label>Paid By (User ID)</label>

                  <span>
                    {paymentRecord.paid_by ?? "-"}
                  </span>

                </div>

              </div>

              <div className="payroll-form-actions">

                <button
                  type="button"
                  className="payroll-secondary-btn"
                  onClick={handleCancelPayment}
                >

                  Close

                </button>

              </div>

            </>

          ) : (

            /* RECORD PAYMENT FORM */

            <form onSubmit={handlePayment}>

              <p className="payroll-payment-note">

                Record a salary payment already completed
                outside this application. This action does
                not transfer money.

              </p>

              {paymentError && (

                <div
                  className="payroll-error"
                  role="alert"
                >

                  {paymentError}

                </div>

              )}

              <fieldset
                disabled={saving}
                style={{
                  border: 0,
                  padding: 0,
                  margin: 0,
                  minWidth: 0,
                }}
              >

                <div className="payroll-form-grid">

                  {/* PAYMENT DATE */}

                  <div className="payroll-form-group">

                    <label htmlFor="paymentDate">
                      Payment Date *
                    </label>

                    <input
                      id="paymentDate"
                      type="date"
                      required
                      min={paymentRecord.created_at.slice(
                        0,
                        10
                      )}
                      max={localDate()}
                      value={paymentDate}
                      onChange={(e) =>
                        setPaymentDate(e.target.value)
                      }
                    />

                  </div>

                  {/* PAYMENT METHOD */}

                  <div className="payroll-form-group">

                    <label htmlFor="paymentMethod">
                      Payment Method *
                    </label>

                    <select
                      id="paymentMethod"
                      value={paymentMethod}
                      onChange={(e) =>
                        setPaymentMethod(
                          e.target.value as PaymentMethod
                        )
                      }
                    >

                      <option value="BANK_TRANSFER">
                        Bank Transfer
                      </option>

                      <option value="CASH">
                        Cash
                      </option>

                      <option value="CHEQUE">
                        Cheque
                      </option>

                    </select>

                  </div>

                  {/* PAYMENT REFERENCE */}

                  <div className="payroll-form-group">

                    <label htmlFor="paymentReference">

                      Payment Reference{" "}

                      {paymentMethod !== "CASH"
                        ? "*"
                        : "(Optional)"}

                    </label>

                    <input
                      id="paymentReference"
                      type="text"
                      maxLength={100}
                      required={paymentMethod !== "CASH"}
                      placeholder="Enter transaction reference"
                      value={paymentReference}
                      onChange={(e) =>
                        setPaymentReference(e.target.value)
                      }
                    />

                  </div>

                </div>

                {/* PAYMENT FORM ACTIONS */}

                <div className="payroll-form-actions">

                  <button
                    type="button"
                    className="payroll-secondary-btn"
                    onClick={handleCancelPayment}
                    disabled={saving}
                  >

                    Cancel

                  </button>

                  <button
                    type="submit"
                    className="payroll-primary-btn"
                    disabled={saving}
                  >

                    <CheckCircle size={18} />

                    {saving
                      ? "Recording..."
                      : "Mark as Paid"}

                  </button>

                </div>

              </fieldset>

            </form>

          )}

        </div>

      )}

      {/* =====================================
          PAYROLL RECORDS
      ====================================== */}

      <div className="payroll-content">

        <h2>Payroll Records</h2>

        {/* FILTERS */}

        <div className="payroll-toolbar">

          {/* MONTH FILTER */}

          <select
            aria-label="Filter by month"
            disabled={saving || !!paymentRecord}
            value={month}
            onChange={(e) =>
              setMonth(Number(e.target.value))
            }
          >

            {months.map((item, index) => (

              <option
                key={item}
                value={index + 1}
              >

                {item}

              </option>

            ))}

          </select>

          {/* YEAR FILTER */}

          <select
            aria-label="Filter by year"
            disabled={saving || !!paymentRecord}
            value={year}
            onChange={(e) =>
              setYear(Number(e.target.value))
            }
          >

            {Array.from(
              { length: 101 },
              (_, index) => 2000 + index
            ).map((item) => (

              <option
                key={item}
                value={item}
              >

                {item}

              </option>

            ))}

          </select>

          {/* EMPLOYEE FILTER */}

          <select
            aria-label="Filter by employee"
            disabled={saving || !!paymentRecord}
            value={employeeId}
            onChange={(e) =>
              setEmployeeId(e.target.value)
            }
          >

            <option value="">
              All Employees
            </option>

            {employees.map((employee) => (

              <option
                key={employee.id}
                value={employee.id}
              >

                {employee.first_name}{" "}
                {employee.last_name}

              </option>

            ))}

          </select>

          {/* STATUS FILTER */}

          <select
            aria-label="Filter by status"
            disabled={saving || !!paymentRecord}
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value)
            }
          >

            <option value="all">
              All Status
            </option>

            <option value="DRAFT">
              Draft
            </option>

            <option value="APPROVED">
              Approved
            </option>

            <option value="PAID">
              Paid
            </option>

          </select>

          {/* RESET FILTERS */}

          <button
            className="payroll-secondary-btn"
            onClick={handleReset}
            disabled={saving || !!paymentRecord}
          >

            Reset

          </button>

          {/* REFRESH RECORDS */}

          <button
            className="payroll-primary-btn"
            disabled={
              loading ||
              saving ||
              !!paymentRecord
            }
            onClick={() =>
              void loadPayrolls(
                employeeId,
                month,
                year
              )
            }
          >

            <RefreshCw size={16} />

            Refresh

          </button>

        </div>

        {/* PAYROLL TABLE */}

        {loading ? (

          <p>Loading payroll records...</p>

        ) : (

          <div className="payroll-table-wrapper">

            <table className="payroll-table">

              <thead>

                <tr>

                  <th>Employee</th>

                  <th>Month</th>

                  <th>Basic Salary</th>

                  <th>Allowances</th>

                  <th>Gross Salary</th>

                  <th>Attendance Deduction</th>

                  <th>Other Deductions</th>

                  <th>Net Salary</th>

                  <th>Status</th>

                  <th>Actions</th>

                </tr>

              </thead>

              <tbody>

                {filteredRecords.map((record) => (

                  <tr key={record.id}>

                    <td>

                      {getEmployeeName(
                        record.employee_id
                      )}

                    </td>

                    <td>

                      {months[
                        record.payroll_month - 1
                      ]}{" "}

                      {record.payroll_year}

                    </td>

                    <td>

                      {formatCurrency(
                        record.basic_salary
                      )}

                    </td>

                    <td>

                      {formatCurrency(
                        record.allowances
                      )}

                    </td>

                    <td>

                      {formatCurrency(
                        record.gross_salary
                      )}

                    </td>

                    <td className="payroll-red">

                      {formatCurrency(
                        record.attendance_deduction
                      )}

                    </td>

                    <td className="payroll-red">

                      {formatCurrency(
                        record.other_deductions
                      )}

                    </td>

                    <td className="payroll-green">

                      {formatCurrency(
                        record.net_salary
                      )}

                    </td>

                    {/* PAYROLL STATUS */}

                    <td>

                      <span
                        className={`payroll-status ${
                          record.status.toLowerCase()
                        }`}
                      >

                        {record.status}

                      </span>

                    </td>

                    {/* PAYROLL ACTIONS */}

                    <td>

                      {record.status === "DRAFT" ? (

                        <button
                          className="payroll-approve-btn"
                          disabled={
                            saving ||
                            showForm ||
                            !!paymentRecord
                          }
                          onClick={() =>
                            void handleApprove(record.id)
                          }
                        >

                          <CheckCircle size={15} />

                          Approve

                        </button>

                      ) : record.status === "APPROVED" ? (

                        <button
                          type="button"
                          className="payroll-primary-btn payroll-pay-btn"
                          disabled={
                            saving ||
                            showForm ||
                            !!paymentRecord
                          }
                          onClick={() =>
                            openPayment(record)
                          }
                        >

                          <CreditCard size={15} />

                          Mark as Paid

                        </button>

                      ) : record.status === "PAID" ? (

                        <button
                          type="button"
                          className="payroll-secondary-btn payroll-view-btn"
                          disabled={
                            saving ||
                            showForm ||
                            !!paymentRecord
                          }
                          onClick={() =>
                            openPayment(record)
                          }
                        >

                          <Eye size={15} />

                          View Details

                        </button>

                      ) : (

                        <span>-</span>

                      )}

                    </td>

                  </tr>

                ))}

                {/* EMPTY TABLE MESSAGE */}

                {filteredRecords.length === 0 && (

                  <tr>

                    <td
                      colSpan={10}
                      className="payroll-empty"
                    >

                      No payroll records found.

                    </td>

                  </tr>

                )}

              </tbody>

            </table>

          </div>

        )}

      </div>

    </div>
  );
}