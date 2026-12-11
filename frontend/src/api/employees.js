import api from "./axios";
/* =====================================
   GET EMPLOYEES

   SUPPORTS:
   1. PAGINATION
   2. SERVER-SIDE SEARCH
   3. ACTIVE / INACTIVE FILTER
===================================== */
export const getEmployees = async (page = 1, pageSize = 10, search = "", statusFilter = "all") => {
    const token = sessionStorage.getItem("access_token");
    // =====================================
    // BUILD API QUERY PARAMETERS
    // =====================================
    const params = {
        page,
        limit: pageSize,
    };
    // =====================================
    // SERVER-SIDE SEARCH
    // =====================================
    if (search.trim()) {
        params.search = search.trim();
    }
    // =====================================
    // ACTIVE / INACTIVE STATUS FILTER
    // =====================================
    if (statusFilter === "active") {
        params.is_active = true;
    }
    else if (statusFilter === "inactive") {
        params.is_active = false;
    }
    // =====================================
    // CALL FASTAPI BACKEND
    // =====================================
    const response = await api.get("/employees/", {
        params,
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });
    return response.data;
};
export const createEmployee = async (employeeData) => {
    const response = await api.post("/employees/", employeeData, {
        headers: {
            Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
        },
    });
    return response.data;
};
export const updateEmployee = async (employeeId, employeeData) => {
    const response = await api.put(`/employees/${employeeId}`, employeeData, {
        headers: {
            Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
        },
    });
    return response.data;
};
/* =====================================
   ACTIVATE / DEACTIVATE EMPLOYEE
===================================== */
export const changeEmployeeStatus = async (employeeId, isActive) => {
    const response = await api.put(`/employees/${employeeId}`, {
        is_active: isActive,
    }, {
        headers: {
            Authorization: `Bearer ${sessionStorage.getItem("access_token")}`,
        },
    });
    return response.data;
};
/* =====================================
   GET EMPLOYEE BY ID
===================================== */
export const getEmployeeById = async (employeeId) => {
    const token = sessionStorage.getItem("access_token");
    const response = await api.get(`/employees/${employeeId}`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });
    return response.data;
};
