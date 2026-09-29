import api from "./api";

export const getStatistics = async () => {
  const response = await api.get("/statistics/");
  return response.data;
};

// Synthèse de la couche Gold (Big Data). { available: false, message } si le job Spark n'a pas tourné.
export const getBigDataSummary = async () => {
  const response = await api.get("/api/analytics/bigdata/summary");
  return response.data;
};
