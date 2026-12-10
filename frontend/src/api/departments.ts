
import api from "./axios";

/* =====================================
   DEPARTMENT DATA TYPE
===================================== */

export interface Department {
  id: number;
  department_code: string;
  department_name: string;
  description: string | null;
  is_active: boolean;
}

/* =====================================
   PAGINATED RESPONSE TYPE
===================================== */

export interface DepartmentPaginatedResponse {
  total_departments: number;
  current_page: number;
  page_size: number;
  total_pages: number;
  departments: Department[];
}

export type DepartmentStatusFilter =
  | "all"
  | "active"
  | "inactive";

export interface DepartmentCreate {
  department_code: string;
  department_name: string;
  description?: string | null;
}

export interface DepartmentUpdate {
  department_name?: string;
  description?: string | null;
  is_active?: boolean;
}

/* =====================================
   AUTHORIZATION HEADERS
===================================== */

const getAuthHeaders = () => ({
  Authorization: `Bearer ${sessionStorage.getItem(
    "access_token"
  )}`,
});

/* =====================================
   GET ALL ACTIVE DEPARTMENTS
   EXISTING FUNCTION - PRESERVED
===================================== */

export const getDepartments = async (): Promise<Department[]> => {
  const response = await api.get<Department[]>(
    "/departments/",
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   GET DEPARTMENTS FOR MANAGEMENT
   SEARCH + FILTER + PAGINATION
===================================== */

export const getDepartmentsManagement = async (
  page: number = 1,
  pageSize: number = 10,
  search: string = "",
  statusFilter: DepartmentStatusFilter = "all"
): Promise<DepartmentPaginatedResponse> => {
  const params: Record<string, string | number | boolean> = {
    page,
    limit: pageSize,
  };

  if (search.trim()) {
    params.search = search.trim();
  }

  if (statusFilter === "active") {
    params.is_active = true;
  } else if (statusFilter === "inactive") {
    params.is_active = false;
  }

  const response = await api.get<DepartmentPaginatedResponse>(
    "/departments/management",
    {
      params,
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   GET DEPARTMENT BY ID
===================================== */

export const getDepartmentById = async (
  departmentId: number
): Promise<Department> => {
  const response = await api.get<Department>(
    `/departments/${departmentId}`,
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   CREATE DEPARTMENT
===================================== */

export const createDepartment = async (
  departmentData: DepartmentCreate
): Promise<Department> => {
  const response = await api.post<Department>(
    "/departments/",
    departmentData,
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   UPDATE DEPARTMENT
===================================== */

export const updateDepartment = async (
  departmentId: number,
  departmentData: DepartmentUpdate
): Promise<Department> => {
  const response = await api.put<Department>(
    `/departments/${departmentId}`,
    departmentData,
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   ACTIVATE / DEACTIVATE DEPARTMENT
===================================== */

export const changeDepartmentStatus = async (
  departmentId: number,
  isActive: boolean
): Promise<Department> => {
  return updateDepartment(departmentId, {
    is_active: isActive,
  });
};
