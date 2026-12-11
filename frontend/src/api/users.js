import api from "./axios";
// =====================================
// 1. GET ALL USERS
// =====================================
export const getUsers = async () => {
    const response = await api.get("/users/");
    return response.data;
};
// =====================================
// 2. GET USER BY ID
// =====================================
export const getUserById = async (userId) => {
    const response = await api.get(`/users/${userId}`);
    return response.data;
};
// =====================================
// 3. CREATE NEW USER
// =====================================
export const createUser = async (data) => {
    const response = await api.post("/users/", data);
    return response.data;
};
// =====================================
// 4. UPDATE USER INFORMATION
// =====================================
export const updateUser = async (userId, data) => {
    const response = await api.put(`/users/${userId}`, data);
    return response.data;
};
// =====================================
// 5. UPDATE USER STATUS
// =====================================
export const updateUserStatus = async (userId, data) => {
    const response = await api.patch(`/users/${userId}/status`, data);
    return response.data;
};
// =====================================
// 6. UPDATE USER ROLE
// =====================================
export const updateUserRole = async (userId, data) => {
    const response = await api.patch(`/users/${userId}/role`, data);
    return response.data;
};
// =====================================
// 7. RESET USER PASSWORD
// =====================================
export const resetUserPassword = async (userId, data) => {
    const response = await api.put(`/users/${userId}/reset-password`, data);
    return response.data;
};
