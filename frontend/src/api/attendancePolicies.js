import api from "./axios";
/* =====================================
   AUTHORIZATION
===================================== */
const getAuthHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
});
/* =====================================
   GET ALL ATTENDANCE POLICIES
===================================== */
export const getAttendancePolicies = async () => {
    const response = await api.get("/attendance-policies/", {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   GET ACTIVE ATTENDANCE POLICY
===================================== */
export const getActiveAttendancePolicy = async () => {
    const response = await api.get("/attendance-policies/active", {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   CREATE ATTENDANCE POLICY
===================================== */
export const createAttendancePolicy = async (policyData) => {
    const response = await api.post("/attendance-policies/", policyData, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   UPDATE ATTENDANCE POLICY
===================================== */
export const updateAttendancePolicy = async (policyId, policyData) => {
    const response = await api.put(`/attendance-policies/${policyId}`, policyData, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   EMPLOYEE VIEW ACTIVE POLICY
===================================== */
export const getMyAttendancePolicy = async () => {
    const response = await api.get("/attendance-policies/my-policy", {
        headers: getAuthHeaders(),
    });
    return response.data;
};
