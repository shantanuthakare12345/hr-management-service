import api from "./axios";
// AUTHORIZATION
const getAuthHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
});
// EMPLOYEE CHECK-IN
export const checkIn = async () => {
    const response = await api.post("/attendance/check-in", {}, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
// EMPLOYEE CHECK-OUT
export const checkOut = async () => {
    const response = await api.put("/attendance/check-out", {}, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
// GET MY ATTENDANCE - EMPLOYEE
export const getMyAttendance = async (fromDate, toDate) => {
    const response = await api.get("/attendance/my", {
        params: {
            from_date: fromDate,
            to_date: toDate,
        },
        headers: getAuthHeaders(),
    });
    return response.data;
};
// GET ALL ATTENDANCE - ADMIN / HR
export const getAllAttendance = async (employeeId, attendanceDate) => {
    const response = await api.get("/attendance/", {
        params: {
            employee_id: employeeId,
            attendance_date: attendanceDate,
        },
        headers: getAuthHeaders(),
    });
    return response.data;
};
// GET MONTHLY SUMMARY - ADMIN / HR
export const getMonthlyAttendanceSummary = async (month, year) => {
    const response = await api.get("/attendance/summary/monthly", {
        params: {
            month,
            year,
        },
        headers: getAuthHeaders(),
    });
    return response.data;
};
