
import api from "./axios";

export interface AdminDashboardData {
  admin_id: number;
  total_employees: number;
  active_employees: number;
  inactive_employees: number;
  total_departments: number;
  total_leaves: number;
  pending_leaves: number;
  approved_leaves: number;
  attendance_date: string;
  total_attendance_records: number;
  present_today: number;
  late_arrivals_today: number;
  not_checked_in_today: number;
  total_payrolls: number;
  approved_payrolls: number;
  draft_payrolls: number;
  total_approved_net_salary: string;
}

export const getAdminDashboard = async (): Promise<AdminDashboardData> => {
  const token = sessionStorage.getItem("access_token");

  const response = await api.get<AdminDashboardData>(
    "/dashboard/admin",
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};
