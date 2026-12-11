import api from "./axios";
/* =====================================
   AUTHORIZATION HEADERS
===================================== */
const getAuthHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
});
/* =====================================
   GET ALL LEAVE BALANCES
   ADMIN / HR ONLY
===================================== */
export const getAllLeaveBalances = async () => {
    const response = await api.get("/leave-balances/", {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   GET MY LEAVE BALANCES
   EMPLOYEE ONLY
===================================== */
export const getMyLeaveBalances = async () => {
    const response = await api.get("/leave-balances/my", {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   CREATE LEAVE BALANCE
   ADMIN / HR ONLY
===================================== */
export const createLeaveBalance = async (balanceData) => {
    const response = await api.post("/leave-balances/", balanceData, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   UPDATE LEAVE BALANCE
   ADMIN / HR ONLY
===================================== */
export const updateLeaveBalance = async (balanceId, balanceData) => {
    const response = await api.put(`/leave-balances/${balanceId}`, balanceData, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   DELETE LEAVE BALANCE
   ADMIN / HR ONLY
===================================== */
export const deleteLeaveBalance = async (balanceId) => {
    await api.delete(`/leave-balances/${balanceId}`, {
        headers: getAuthHeaders(),
    });
};
