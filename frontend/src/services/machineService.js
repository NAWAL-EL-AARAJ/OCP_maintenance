import api from "./api";

export const getMachines = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.etat) params.append("etat", filters.etat);
  if (filters.type) params.append("type", filters.type);
  if (filters.site) params.append("site", filters.site);

  const response = await api.get(`/machines/?${params.toString()}`);
  return response.data;
};

export const getMachine = async (id) => {
  const response = await api.get(`/machines/${id}`);
  return response.data;
};

export const createMachine = async (data) => {
  const response = await api.post("/machines/", data);
  return response.data;
};

export const updateMachine = async (id, data) => {
  const response = await api.put(`/machines/${id}`, data);
  return response.data;
};

export const deleteMachine = async (id) => {
  await api.delete(`/machines/${id}`);
};