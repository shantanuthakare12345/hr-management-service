import api from "./axios";
/* =====================================
   AUTHORIZATION
===================================== */
const getAuthHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
});
/* =====================================
   CALCULATE ATTENDANCE DEDUCTION
   ADMIN / HR
===================================== */
export const calculateAttendanceDeduction = async (deductionData) => {
    const response = await api.post("/payrolls/calculate-deduction", deductionData, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   CREATE MONTHLY PAYROLL
   ADMIN / HR
===================================== */
export const createPayroll = async (payrollData) => {
    const response = await api.post("/payrolls/", payrollData, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   GET ALL PAYROLL RECORDS
   ADMIN / HR
===================================== */
export const getAllPayrolls = async (employeeId, month, year) => {
    const response = await api.get("/payrolls/", {
        params: {
            employee_id: employeeId,
            payroll_month: month,
            payroll_year: year,
        },
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   APPROVE PAYROLL
   ADMIN / HR
===================================== */
export const approvePayroll = async (payrollId) => {
    const response = await api.put(`/payrolls/${payrollId}/approve`, {}, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   MARK PAYROLL AS PAID
   ADMIN / HR
===================================== */
export const markPayrollAsPaid = async (payrollId, paymentData) => {
    const response = await api.put(`/payrolls/${payrollId}/pay`, paymentData, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   EMPLOYEE VIEW OWN PAYROLL
===================================== */
export const getMyPayrolls = async () => {
    const response = await api.get("/payrolls/my", {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   DOWNLOAD SALARY PAYSLIP PDF - NEW
   ADMIN / HR / EMPLOYEE
===================================== */
export const downloadPayslip = async (payrollId, employeeId, month, year) => {
    try {
        // VALIDATE ACCESS TOKEN
        const token = sessionStorage.getItem("access_token");
        if (!token) {
            throw new Error("Your session has expired. Please log in again.");
        }
        // CALL PAYSLIP DOWNLOAD API
        const response = await api.get(`/payrolls/${payrollId}/payslip`, {
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/pdf",
            },
            responseType: "blob",
        });
        // VALIDATE PDF RESPONSE
        const contentType = String(response.headers["content-type"] || "");
        if (!contentType.toLowerCase().includes("application/pdf") ||
            !(response.data instanceof Blob) ||
            response.data.size === 0) {
            throw new Error("The server did not return a valid PDF.");
        }
        // GENERATE DEFAULT FILE NAME
        let filename = `Payslip_${payrollId}.pdf`;
        if (employeeId !== undefined &&
            month !== undefined &&
            year !== undefined) {
            filename =
                `Payslip_EMP${employeeId}_` +
                    `${year}_` +
                    `${String(month).padStart(2, "0")}.pdf`;
        }
        // READ FILE NAME FROM BACKEND IF AVAILABLE
        const contentDisposition = response.headers["content-disposition"];
        if (typeof contentDisposition === "string") {
            const filenameMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
            if (filenameMatch?.[1]) {
                filename = filenameMatch[1]
                    .replace(/[\\/:*?"<>|]/g, "_");
            }
        }
        // CREATE PDF BLOB
        const pdfBlob = new Blob([response.data], {
            type: "application/pdf",
        });
        // CREATE TEMPORARY DOWNLOAD URL
        const downloadUrl = window.URL.createObjectURL(pdfBlob);
        const link = document.createElement("a");
        try {
            link.href = downloadUrl;
            link.download = filename;
            document.body.appendChild(link);
            // START PDF DOWNLOAD
            link.click();
        }
        finally {
            // REMOVE TEMPORARY DOWNLOAD LINK
            link.remove();
            // RELEASE TEMPORARY URL
            window.setTimeout(() => {
                window.URL.revokeObjectURL(downloadUrl);
            }, 1000);
        }
    }
    catch (err) {
        // HANDLE API ERRORS
        const apiError = err;
        let errorMessage = err instanceof Error
            ? err.message
            : "Unable to download payslip. Please try again.";
        const responseData = apiError.response?.data;
        // HANDLE BLOB ERROR RESPONSE
        if (responseData instanceof Blob) {
            try {
                const errorText = await responseData.text();
                const errorJson = JSON.parse(errorText);
                if (typeof errorJson.detail === "string") {
                    errorMessage = errorJson.detail;
                }
            }
            catch {
                errorMessage =
                    "Unable to download payslip. Please try again.";
            }
        }
        else if (typeof responseData?.detail === "string") {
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
