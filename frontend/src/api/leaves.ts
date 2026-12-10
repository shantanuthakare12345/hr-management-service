
import api from "./axios";

/* =====================================
   LEAVE STATUS
===================================== */

export type LeaveStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

/* =====================================
   LEAVE RESPONSE INTERFACE
===================================== */

export interface Leave {
  id: number;
  employee_id: number;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string | null;
  status: LeaveStatus;
  reviewed_by: number | null;
  review_comment: string | null;
  created_at: string;
}

/* =====================================
   CREATE LEAVE REQUEST
===================================== */

export interface CreateLeaveData {
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string;
}

const getAuthHeaders = () => ({
  Authorization: `Bearer ${sessionStorage.getItem(
    "access_token"
  )}`,
});

/* =====================================
   APPLY FOR LEAVE
===================================== */

export const applyForLeave = async (
  employeeId: number,
  leaveData: CreateLeaveData
): Promise<Leave> => {
  const response = await api.post<Leave>(
    "/leaves/",
    leaveData,
    {
      params: {
        employee_id: employeeId,
      },
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   GET ALL LEAVE REQUESTS
   ADMIN / HR ONLY
===================================== */

export const getAllLeaves = async (
  status?: LeaveStatus
): Promise<Leave[]> => {
  const response = await api.get<Leave[]>(
    "/leaves/",
    {
      params: status ? { status } : {},
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   GET MY LEAVE REQUESTS
   EMPLOYEE ONLY
===================================== */

export const getMyLeaves = async (): Promise<Leave[]> => {
  const response = await api.get<Leave[]>(
    "/leaves/my",
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   CANCEL MY PENDING LEAVE
   EMPLOYEE ONLY
===================================== */

export const cancelMyLeave = async (
  leaveId: number
): Promise<Leave> => {
  const response = await api.put<Leave>(
    `/leaves/my/${leaveId}/cancel`,
    {},
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   REVIEW LEAVE
   ADMIN / HR ONLY
===================================== */

export interface ReviewLeaveData {
  status: "APPROVED" | "REJECTED";
  review_comment?: string;
}

export const reviewLeave = async (
  leaveId: number,
  reviewData: ReviewLeaveData
): Promise<Leave> => {
  const response = await api.put<Leave>(
    `/leaves/${leaveId}/review`,
    reviewData,
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};


/* =====================================
   CANCEL APPROVED LEAVE
   ADMIN / HR ONLY
===================================== */

export const cancelApprovedLeave = async (
  leaveId: number
): Promise<Leave> => {
  const response = await api.put<Leave>(
    `/leaves/${leaveId}/cancel-approved`,
    {},
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};
