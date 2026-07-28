import api from "./api";

export const createPrediction = async (data) => {
  const response = await api.post("/predictions/", data);
  return response.data;
};

export const getPredictions = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.machine_id) params.append("machine_id", filters.machine_id);
  if (filters.etat) params.append("etat", filters.etat);
  if (filters.mois) params.append("mois", filters.mois);
  if (filters.annee) params.append("annee", filters.annee);

  const response = await api.get(`/predictions/?${params.toString()}`);
  return response.data;
};

export const getPrediction = async (id) => {
  const response = await api.get(`/predictions/${id}`);
  return response.data;
};