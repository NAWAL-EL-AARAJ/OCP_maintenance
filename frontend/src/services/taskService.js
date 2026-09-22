import api from "./api";

export const getTasks = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.machine_id) params.append("machine_id", filters.machine_id);
  if (filters.statut) params.append("statut", filters.statut);

  const response = await api.get(`/tasks/?${params.toString()}`);
  return response.data;
};

export const createTask = async (data) => {
  const response = await api.post("/tasks/", data);
  return response.data;
};

export const updateTask = async (id, data) => {
  const response = await api.put(`/tasks/${id}`, data);
  return response.data;
};

export const deleteTask = async (id) => {
  await api.delete(`/tasks/${id}`);
};
