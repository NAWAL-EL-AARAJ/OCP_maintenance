import api from "./api";

export const getUsers = async () => {
  const response = await api.get("/users/");
  return response.data;
};

export const createUser = async (data) => {
  const response = await api.post("/users/", data);
  return response.data;
};

export const updateUser = async (id, data) => {
  const response = await api.put(`/users/${id}`, data);
  return response.data;
};

export const deleteUser = async (id) => {
  await api.delete(`/users/${id}`);
};

export const uploadPhoto = async (file) => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await api.post("/users/me/photo", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const uploadUserPhoto = async (userId, file) => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await api.post(`/users/${userId}/photo`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};