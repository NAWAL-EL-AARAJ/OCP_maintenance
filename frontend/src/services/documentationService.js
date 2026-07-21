import api from "./api";

export const getDocumentationList = async () => {
  const response = await api.get("/documentation/");
  return response.data;
};

export const createDocumentation = async (data) => {
  const response = await api.post("/documentation/", data);
  return response.data;
};

export const updateDocumentation = async (id, data) => {
  const response = await api.put(`/documentation/${id}`, data);
  return response.data;
};

export const deleteDocumentation = async (id) => {
  await api.delete(`/documentation/${id}`);
};