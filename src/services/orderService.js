import api from "./api";

export const getOrders = async (params = {}) => {
  const response = await api.get("/orders", { params });
  return response.data;
};

export const getActiveOrders = async () => {
  const response = await api.get("/orders/active");
  return response.data;
};

export const getOrderSummary = async () => {
  const response = await api.get("/orders/summary");
  return response.data;
};

export const getOrderById = async (id) => {
  const response = await api.get(`/orders/${id}`);
  return response.data;
};

export const createOrder = async (data) => {
  const response = await api.post("/orders", data);
  return response.data;
};

export const updateOrder = async (id, data) => {
  const response = await api.put(`/orders/${id}`, data);
  return response.data;
};

export const payOrder = async (id, data) => {
  const response = await api.post(`/orders/${id}/pay`, data);
  return response.data;
};

export const cancelOrder = async (id) => {
  const response = await api.patch(`/orders/${id}/cancel`);
  return response.data;
};

export const getTables = async () => {
  const response = await api.get("/tables");
  return response.data;
};

export const createTable = async (data) => {
  const response = await api.post("/tables", data);
  return response.data;
};

export const deleteTable = async (id) => {
  const response = await api.delete(`/tables/${id}`);
  return response.data;
};

export const getSettings = async () => {
  const response = await api.get("/settings");
  return response.data;
};

export const updateSettings = async (data) => {
  const response = await api.put("/settings", data);
  return response.data;
};
