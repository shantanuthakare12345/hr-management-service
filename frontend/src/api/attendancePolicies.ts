import api from "./axios";

/* =====================================
   ATTENDANCE POLICY RESPONSE
===================================== */

export interface AttendancePolicy {
  id: number;
  full_day_hours: number;
  half_day_hours: number;
  check_in_deadline: string;
  grace_period_minutes: number;
  is_active: boolean;
  updated_by: number | null;
  updated_at: string;
}

/* =====================================
   CREATE POLICY DATA
===================================== */

export interface CreateAttendancePolicyData {
  full_day_hours: number;
  half_day_hours: number;
  check_in_deadline: string;
  grace_period_minutes: number;
}

/* =====================================
   UPDATE POLICY DATA
===================================== */

export interface UpdateAttendancePolicyData {
  full_day_hours?: number;
  half_day_hours?: number;
  check_in_deadline?: string;
  grace_period_minutes?: number;
  is_active?: boolean;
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
   GET ALL ATTENDANCE POLICIES
===================================== */

export const getAttendancePolicies =
  async (): Promise<AttendancePolicy[]> => {
    const response = await api.get<AttendancePolicy[]>(
      "/attendance-policies/",
      {
        headers: getAuthHeaders(),
      }
    );

    return response.data;
  };

/* =====================================
   GET ACTIVE ATTENDANCE POLICY
===================================== */

export const getActiveAttendancePolicy =
  async (): Promise<AttendancePolicy> => {
    const response = await api.get<AttendancePolicy>(
      "/attendance-policies/active",
      {
        headers: getAuthHeaders(),
      }
    );

    return response.data;
  };

/* =====================================
   CREATE ATTENDANCE POLICY
===================================== */

export const createAttendancePolicy = async (
  policyData: CreateAttendancePolicyData
): Promise<AttendancePolicy> => {
  const response = await api.post<AttendancePolicy>(
    "/attendance-policies/",
    policyData,
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   UPDATE ATTENDANCE POLICY
===================================== */

export const updateAttendancePolicy = async (
  policyId: number,
  policyData: UpdateAttendancePolicyData
): Promise<AttendancePolicy> => {
  const response = await api.put<AttendancePolicy>(
    `/attendance-policies/${policyId}`,
    policyData,
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   EMPLOYEE VIEW ACTIVE POLICY
===================================== */

export const getMyAttendancePolicy =
  async (): Promise<AttendancePolicy> => {
    const response = await api.get<AttendancePolicy>(
      "/attendance-policies/my-policy",
      {
        headers: getAuthHeaders(),
      }
    );

    return response.data;
  };