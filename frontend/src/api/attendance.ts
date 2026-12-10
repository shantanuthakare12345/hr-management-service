import api from "./axios";

// ATTENDANCE RESPONSE
export interface Attendance {
  id: number;
  employee_id: number;
  attendance_date: string;
  check_in: string | null;
  check_out: string | null;
  status: string;
  late_arrival: boolean;
  notes: string | null;
  created_at: string;
  working_hours: number | null;
}

// MONTHLY ATTENDANCE SUMMARY
export interface AttendanceSummary {
  employee_id: number;
  month: number;
  year: number;
  total_records: number;
  present_days: number;
  half_days: number;
  absent_days: number;
  late_arrivals: number;
  total_working_hours: number;
}

// AUTHORIZATION
const getAuthHeaders = () => ({
  Authorization: `Bearer ${sessionStorage.getItem(
    "access_token"
  )}`,
});

// EMPLOYEE CHECK-IN
export const checkIn = async (): Promise<Attendance> => {
  const response = await api.post<Attendance>(
    "/attendance/check-in",
    {},
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

// EMPLOYEE CHECK-OUT
export const checkOut = async (): Promise<Attendance> => {
  const response = await api.put<Attendance>(
    "/attendance/check-out",
    {},
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

// GET MY ATTENDANCE - EMPLOYEE
export const getMyAttendance = async (
  fromDate?: string,
  toDate?: string
): Promise<Attendance[]> => {
  const response = await api.get<Attendance[]>(
    "/attendance/my",
    {
      params: {
        from_date: fromDate,
        to_date: toDate,
      },
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

// GET ALL ATTENDANCE - ADMIN / HR
export const getAllAttendance = async (
  employeeId?: number,
  attendanceDate?: string
): Promise<Attendance[]> => {
  const response = await api.get<Attendance[]>(
    "/attendance/",
    {
      params: {
        employee_id: employeeId,
        attendance_date: attendanceDate,
      },
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};

// GET MONTHLY SUMMARY - ADMIN / HR
export const getMonthlyAttendanceSummary = async (
  month: number,
  year: number
): Promise<AttendanceSummary[]> => {
  const response = await api.get<AttendanceSummary[]>(
    "/attendance/summary/monthly",
    {
      params: {
        month,
        year,
      },
      headers: getAuthHeaders(),
    }
  );

  return response.data;
};