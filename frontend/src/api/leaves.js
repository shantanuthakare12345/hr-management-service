import api from "./axios";
const getAuthHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
});
/* =====================================
   APPLY FOR LEAVE
===================================== */
export const applyForLeave = async (employeeId, leaveData) => {
    const response = await api.post("/leaves/", leaveData, {
        params: {
            employee_id: employeeId,
        },
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   GET ALL LEAVE REQUESTS
   ADMIN / HR ONLY
===================================== */
export const getAllLeaves = async (status) => {
    const response = await api.get("/leaves/", {
        params: status ? { status } : {},
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   GET MY LEAVE REQUESTS
   EMPLOYEE ONLY
===================================== */
export const getMyLeaves = async () => {
    const response = await api.get("/leaves/my", {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   CANCEL MY PENDING LEAVE
   EMPLOYEE ONLY
===================================== */
export const cancelMyLeave = async (leaveId) => {
    const response = await api.put(`/leaves/my/${leaveId}/cancel`, {}, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
export const reviewLeave = async (leaveId, reviewData) => {
    const response = await api.put(`/leaves/${leaveId}/review`, reviewData, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   CANCEL APPROVED LEAVE
   ADMIN / HR ONLY
===================================== */
export const cancelApprovedLeave = async (leaveId) => {
    const response = await api.put(`/leaves/${leaveId}/cancel-approved`, {}, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
