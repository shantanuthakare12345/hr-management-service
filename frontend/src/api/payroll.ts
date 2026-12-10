import api from "./axios";

/* =====================================
   PAYMENT METHOD TYPE
===================================== */

export type PaymentMethod =
  | "BANK_TRANSFER"
  | "CASH"
  | "CHEQUE";

/* =====================================
   PAYROLL RESPONSE
===================================== */

export interface Payroll {
  id: number;
  employee_id: number;
  payroll_month: number;
  payroll_year: number;

  basic_salary: number | string;
  allowances: number | string;
  attendance_deduction: number | string;
  other_deductions: number | string;

  gross_salary: number | string;
  net_salary: number | string;

  status: string;
  notes: string | null;
  generated_by: number | null;
  created_at: string;

  // PAYMENT DETAILS

  payment_date: string | null;
  payment_method: PaymentMethod | null;
  payment_reference: string | null;
  paid_by: number | null;
}

/* =====================================
   CREATE PAYROLL DATA
===================================== */

export interface CreatePayrollData {
  employee_id: number;
  payroll_month: number;
  payroll_year: number;

  basic_salary: number;
  allowances: number;
  attendance_deduction: number;
  other_deductions: number;

  notes?: string;
}

/* =====================================
   ATTENDANCE DEDUCTION REQUEST
===================================== */

export interface AttendanceDeductionRequest {
  employee_id: number;
  payroll_month: number;
  payroll_year: number;
  basic_salary: number;
}

/* =====================================
   ATTENDANCE DEDUCTION RESPONSE
===================================== */

export interface AttendanceDeductionResponse {
  employee_id: number;
  payroll_month: number;
  payroll_year: number;

  basic_salary: number | string;

  total_working_days: number;
  present_days: number;
  absent_days: number;
  half_days: number;

  loss_of_pay_days: number | string;
  per_day_salary: number | string;

  attendance_deduction: number | string;
}

/* =====================================
   PAYROLL PAYMENT REQUEST
===================================== */

export interface PayrollPaymentData {
  payment_date: string;
  payment_method: PaymentMethod;
  payment_reference?: string | null;
}

/* =====================================
   AUTHORIZATION
===================================== */

const getAuthHeaders = () => ({
  Authorization: `Bearer ${sessionStorage.getItem(
    "access_token"
  )}`,
});

/* =====================================
   CALCULATE ATTENDANCE DEDUCTION
   ADMIN / HR
===================================== */

export const calculateAttendanceDeduction = async (
  deductionData: AttendanceDeductionRequest
): Promise<AttendanceDeductionResponse> => {

  const response =
    await api.post<AttendanceDeductionResponse>(
      "/payrolls/calculate-deduction",
      deductionData,
      {
        headers: getAuthHeaders(),
      }
    );

  return response.data;
};

/* =====================================
   CREATE MONTHLY PAYROLL
   ADMIN / HR
===================================== */

export const createPayroll = async (
  payrollData: CreatePayrollData
): Promise<Payroll> => {

  const response = await api.post<Payroll>(
    "/payrolls/",
    payrollData,
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   GET ALL PAYROLL RECORDS
   ADMIN / HR
===================================== */

export const getAllPayrolls = async (
  employeeId?: number,
  month?: number,
  year?: number
): Promise<Payroll[]> => {

  const response = await api.get<Payroll[]>(
    "/payrolls/",
    {
      params: {
        employee_id: employeeId,
        payroll_month: month,
        payroll_year: year,
      },
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   APPROVE PAYROLL
   ADMIN / HR
===================================== */

export const approvePayroll = async (
  payrollId: number
): Promise<Payroll> => {

  const response = await api.put<Payroll>(
    `/payrolls/${payrollId}/approve`,
    {},
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   MARK PAYROLL AS PAID
   ADMIN / HR
===================================== */

export const markPayrollAsPaid = async (
  payrollId: number,
  paymentData: PayrollPaymentData
): Promise<Payroll> => {

  const response = await api.put<Payroll>(
    `/payrolls/${payrollId}/pay`,
    paymentData,
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   EMPLOYEE VIEW OWN PAYROLL
===================================== */

export const getMyPayrolls =
  async (): Promise<Payroll[]> => {

    const response = await api.get<Payroll[]>(
      "/payrolls/my",
      {
        headers: getAuthHeaders(),
      }
    );

    return response.data;
  };

/* =====================================
   DOWNLOAD SALARY PAYSLIP PDF - NEW
   ADMIN / HR / EMPLOYEE
===================================== */

export const downloadPayslip = async (
  payrollId: number,
  employeeId?: number,
  month?: number,
  year?: number
): Promise<void> => {

  try {

    // VALIDATE ACCESS TOKEN

    const token =
      sessionStorage.getItem("access_token");

    if (!token) {

      throw new Error(
        "Your session has expired. Please log in again."
      );

    }

    // CALL PAYSLIP DOWNLOAD API

    const response = await api.get<Blob>(
      `/payrolls/${payrollId}/payslip`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/pdf",
        },

        responseType: "blob",
      }
    );

    // VALIDATE PDF RESPONSE

    const contentType = String(
      response.headers["content-type"] || ""
    );

    if (
      !contentType.toLowerCase().includes(
        "application/pdf"
      ) ||
      !(response.data instanceof Blob) ||
      response.data.size === 0
    ) {

      throw new Error(
        "The server did not return a valid PDF."
      );

    }

    // GENERATE DEFAULT FILE NAME

    let filename = `Payslip_${payrollId}.pdf`;

    if (
      employeeId !== undefined &&
      month !== undefined &&
      year !== undefined
    ) {

      filename =
        `Payslip_EMP${employeeId}_` +
        `${year}_` +
        `${String(month).padStart(2, "0")}.pdf`;

    }

    // READ FILE NAME FROM BACKEND IF AVAILABLE

    const contentDisposition =
      response.headers["content-disposition"];

    if (
      typeof contentDisposition === "string"
    ) {

      const filenameMatch =
        contentDisposition.match(
          /filename="?([^";]+)"?/i
        );

      if (filenameMatch?.[1]) {

        filename = filenameMatch[1]
          .replace(/[\\/:*?"<>|]/g, "_");

      }

    }

    // CREATE PDF BLOB

    const pdfBlob = new Blob(
      [response.data],
      {
        type: "application/pdf",
      }
    );

    // CREATE TEMPORARY DOWNLOAD URL

    const downloadUrl =
      window.URL.createObjectURL(pdfBlob);

    const link =
      document.createElement("a");

    try {

      link.href = downloadUrl;

      link.download = filename;

      document.body.appendChild(link);

      // START PDF DOWNLOAD

      link.click();

    } finally {

      // REMOVE TEMPORARY DOWNLOAD LINK

      link.remove();

      // RELEASE TEMPORARY URL

      window.setTimeout(() => {

        window.URL.revokeObjectURL(
          downloadUrl
        );

      }, 1000);

    }

  } catch (err: unknown) {

    // HANDLE API ERRORS

    const apiError = err as {
      response?: {
        status?: number;
        data?: Blob | {
          detail?: string;
        };
      };
    };

    let errorMessage =
      err instanceof Error
        ? err.message
        : "Unable to download payslip. Please try again.";

    const responseData =
      apiError.response?.data;

    // HANDLE BLOB ERROR RESPONSE

    if (responseData instanceof Blob) {

      try {

        const errorText =
          await responseData.text();

        const errorJson =
          JSON.parse(errorText);

        if (
          typeof errorJson.detail === "string"
        ) {

          errorMessage = errorJson.detail;

        }

      } catch {

        errorMessage =
          "Unable to download payslip. Please try again.";

      }

    } else if (
      typeof responseData?.detail === "string"
    ) {

      errorMessage = responseData.detail;

    }

    // HANDLE EXPIRED SESSION

    if (apiError.response?.status === 401) {

      errorMessage =
        "Your session has expired. Please log in again.";

    }

    throw new Error(errorMessage);

  }

};