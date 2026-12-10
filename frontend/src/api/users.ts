import api from "./axios";

// =====================================
// USER ROLE TYPE
// =====================================

export type UserRole = "ADMIN" | "HR" | "EMPLOYEE";

// =====================================
// USER INTERFACE
// =====================================

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
}

// =====================================
// CREATE USER REQUEST
// =====================================

export interface UserCreate {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

// =====================================
// UPDATE USER REQUEST
// =====================================

export interface UserUpdate {
  name: string;
  email: string;
}

// =====================================
// UPDATE USER STATUS REQUEST
// =====================================

export interface UserStatusUpdate {
  is_active: boolean;
}

// =====================================
// UPDATE USER ROLE REQUEST
// =====================================

export interface UserRoleUpdate {
  role: UserRole;
}

// =====================================
// RESET PASSWORD REQUEST
// =====================================

export interface UserPasswordReset {
  new_password: string;
}

// =====================================
// RESET PASSWORD RESPONSE
// =====================================

export interface PasswordResetResponse {
  message: string;
  user_id: number;
}

// =====================================
// 1. GET ALL USERS
// =====================================

export const getUsers = async (): Promise<User[]> => {
  const response = await api.get<User[]>("/users/");

  return response.data;
};

// =====================================
// 2. GET USER BY ID
// =====================================

export const getUserById = async (
  userId: number
): Promise<User> => {
  const response = await api.get<User>(
    `/users/${userId}`
  );

  return response.data;
};

// =====================================
// 3. CREATE NEW USER
// =====================================

export const createUser = async (
  data: UserCreate
): Promise<User> => {
  const response = await api.post<User>(
    "/users/",
    data
  );

  return response.data;
};

// =====================================
// 4. UPDATE USER INFORMATION
// =====================================

export const updateUser = async (
  userId: number,
  data: UserUpdate
): Promise<User> => {
  const response = await api.put<User>(
    `/users/${userId}`,
    data
  );

  return response.data;
};

// =====================================
// 5. UPDATE USER STATUS
// =====================================

export const updateUserStatus = async (
  userId: number,
  data: UserStatusUpdate
): Promise<User> => {
  const response = await api.patch<User>(
    `/users/${userId}/status`,
    data
  );

  return response.data;
};

// =====================================
// 6. UPDATE USER ROLE
// =====================================

export const updateUserRole = async (
  userId: number,
  data: UserRoleUpdate
): Promise<User> => {
  const response = await api.patch<User>(
    `/users/${userId}/role`,
    data
  );

  return response.data;
};

// =====================================
// 7. RESET USER PASSWORD
// =====================================

export const resetUserPassword = async (
  userId: number,
  data: UserPasswordReset
): Promise<PasswordResetResponse> => {
  const response =
    await api.put<PasswordResetResponse>(
      `/users/${userId}/reset-password`,
      data
    );

  return response.data;
};