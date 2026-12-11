import api from "./axios";
export const getAdminDashboard = async () => {
    const token = sessionStorage.getItem("access_token");
    const response = await api.get("/dashboard/admin", {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });
    return response.data;
};
