import api from "./axios";
/* =====================================
   AUTHORIZATION HEADERS
===================================== */
const getAuthHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
});
/* =====================================
   GET ALL ACTIVE DEPARTMENTS
   EXISTING FUNCTION - PRESERVED
===================================== */
export const getDepartments = async () => {
    const response = await api.get("/departments/", {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   GET DEPARTMENTS FOR MANAGEMENT
   SEARCH + FILTER + PAGINATION
===================================== */
export const getDepartmentsManagement = async (page = 1, pageSize = 10, search = "", statusFilter = "all") => {
    const params = {
        page,
        limit: pageSize,
    };
    if (search.trim()) {
        params.search = search.trim();
    }
    if (statusFilter === "active") {
        params.is_active = true;
    }
    else if (statusFilter === "inactive") {
        params.is_active = false;
    }
    const response = await api.get("/departments/management", {
        params,
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   GET DEPARTMENT BY ID
===================================== */
export const getDepartmentById = async (departmentId) => {
    const response = await api.get(`/departments/${departmentId}`, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   CREATE DEPARTMENT
===================================== */
export const createDepartment = async (departmentData) => {
    const response = await api.post("/departments/", departmentData, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   UPDATE DEPARTMENT
===================================== */
export const updateDepartment = async (departmentId, departmentData) => {
    const response = await api.put(`/departments/${departmentId}`, departmentData, {
        headers: getAuthHeaders(),
    });
    return response.data;
};
/* =====================================
   ACTIVATE / DEACTIVATE DEPARTMENT
===================================== */
export const changeDepartmentStatus = async (departmentId, isActive) => {
    return updateDepartment(departmentId, {
        is_active: isActive,
    });
};
