import api from "./api";

export const login = async (email, password) => {
  const response = await api.post("/auth/login", { email, password });
  return response.data; // { access_token, token_type, role }
};

export const getMe = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};