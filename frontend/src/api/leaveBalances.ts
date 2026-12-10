
import api from "./axios";

/* =====================================
   LEAVE BALANCE INTERFACE
===================================== */

export interface LeaveBalance {
  id: number;
  employee_id: number;
  leave_type: string;
  year: number;
  annual_allowance: number;
  leaves_taken: number;
  remaining_balance: number;
}

/* =====================================
   CREATE LEAVE BALANCE DATA
===================================== */

export interface CreateLeaveBalanceData {
  employee_id: number;
  leave_type: string;
  year: number;
  annual_allowance: number;
}

/* =====================================
   UPDATE LEAVE BALANCE DATA
===================================== */

export interface UpdateLeaveBalanceData {
  annual_allowance: number;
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
   GET ALL LEAVE BALANCES
   ADMIN / HR ONLY
===================================== */

export const getAllLeaveBalances = async ():
  Promise<LeaveBalance[]> => {

  const response = await api.get<LeaveBalance[]>(
    "/leave-balances/",
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   GET MY LEAVE BALANCES
   EMPLOYEE ONLY
===================================== */

export const getMyLeaveBalances = async ():
  Promise<LeaveBalance[]> => {

  const response = await api.get<LeaveBalance[]>(
    "/leave-balances/my",
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   CREATE LEAVE BALANCE
   ADMIN / HR ONLY
===================================== */

export const createLeaveBalance = async (
  balanceData: CreateLeaveBalanceData
): Promise<LeaveBalance> => {

  const response = await api.post<LeaveBalance>(
    "/leave-balances/",
    balanceData,
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   UPDATE LEAVE BALANCE
   ADMIN / HR ONLY
===================================== */

export const updateLeaveBalance = async (
  balanceId: number,
  balanceData: UpdateLeaveBalanceData
): Promise<LeaveBalance> => {

  const response = await api.put<LeaveBalance>(
    `/leave-balances/${balanceId}`,
    balanceData,
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

/* =====================================
   DELETE LEAVE BALANCE
   ADMIN / HR ONLY
===================================== */

export const deleteLeaveBalance = async (
  balanceId: number
): Promise<void> => {

  await api.delete(
    `/leave-balances/${balanceId}`,
    {
      headers: getAuthHeaders(),
    }
  );
};
