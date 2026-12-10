
import api from "./axios";

/* =====================================
   EMPLOYEE INTERFACE
===================================== */

export interface Employee {
  id: number;
  employee_code: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  joining_date: string | null;
  designation: string | null;
  department_id: number | null;
  department_name: string | null;
  is_active: boolean;
}

/* =====================================
   EMPLOYEE LIST RESPONSE
===================================== */

export interface EmployeeListResponse {
  total_employees: number;
  current_page: number;
  page_size: number;
  total_pages: number;
  employees: Employee[];
}

/* =====================================
   EMPLOYEE STATUS FILTER TYPE
===================================== */

export type EmployeeStatusFilter =
  | "all"
  | "active"
  | "inactive";

/* =====================================
   GET EMPLOYEES

   SUPPORTS:
   1. PAGINATION
   2. SERVER-SIDE SEARCH
   3. ACTIVE / INACTIVE FILTER
===================================== */

export const getEmployees = async (
  page: number = 1,
  pageSize: number = 10,
  search: string = "",
  statusFilter: EmployeeStatusFilter = "all"
): Promise<EmployeeListResponse> => {

  const token = sessionStorage.getItem("access_token");

  // =====================================
  // BUILD API QUERY PARAMETERS
  // =====================================

  const params: {
    page: number;
    limit: number;
    search?: string;
    is_active?: boolean;
  } = {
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
  } else if (statusFilter === "inactive") {
    params.is_active = false;
  }

  // =====================================
  // CALL FASTAPI BACKEND
  // =====================================

  const response = await api.get<EmployeeListResponse>(
    "/employees/",
    {
      params,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};

/* =====================================
   CREATE EMPLOYEE
===================================== */

export interface CreateEmployeeData {
  employee_code: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  joining_date: string;
  designation: string;
  department_id: number;
}

export const createEmployee = async (
  employeeData: CreateEmployeeData
) => {
  const response = await api.post(
    "/employees/",
    employeeData,
    {
      headers: {
        Authorization: `Bearer ${sessionStorage.getItem(
          "access_token"
        )}`,
      },
    }
  );

  return response.data;
};

/* =====================================
   UPDATE EMPLOYEE
===================================== */

export interface UpdateEmployeeData {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  joining_date?: string | null;
  designation?: string | null;
  department_id?: number | null;
  is_active?: boolean;
}

export const updateEmployee = async (
  employeeId: number,
  employeeData: UpdateEmployeeData
) => {
  const response = await api.put(
    `/employees/${employeeId}`,
    employeeData,
    {
      headers: {
        Authorization: `Bearer ${sessionStorage.getItem(
          "access_token"
        )}`,
      },
    }
  );

  return response.data;
};

/* =====================================
   ACTIVATE / DEACTIVATE EMPLOYEE
===================================== */

export const changeEmployeeStatus = async (
  employeeId: number,
  isActive: boolean
): Promise<Employee> => {

  const response = await api.put<Employee>(
    `/employees/${employeeId}`,
    {
      is_active: isActive,
    },
    {
      headers: {
        Authorization: `Bearer ${sessionStorage.getItem(
          "access_token"
        )}`,
      },
    }
  );

  return response.data;
};


/* =====================================
   GET EMPLOYEE BY ID
===================================== */

export const getEmployeeById = async (
  employeeId: number
): Promise<Employee> => {

  const token = sessionStorage.getItem("access_token");

  const response = await api.get<Employee>(
    `/employees/${employeeId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};
