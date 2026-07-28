import api from "./api";

export const getReports = async () => {
  const response = await api.get("/reports/");
  return response.data;
};

export const renameReport = async (id, nom) => {
  const response = await api.put(`/reports/${id}`, { nom });
  return response.data;
};

export const deleteReport = async (id) => {
  await api.delete(`/reports/${id}`);
};

export const downloadReport = async (id) => {
  const response = await api.get(`/reports/${id}/download`, {
    responseType: "blob",
  });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `rapport_${id}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
};