import api from "./api";

export const getProducts = async (includeUnavailable = false) => {
  const response = await api.get("/products", {
    params: includeUnavailable ? { includeUnavailable: "true" } : undefined
  });
  return response.data;
};

export const createProduct = async (data) => {
  const response = await api.post("/products", data);
  return response.data;
};

export const updateProduct = async (id, data) => {
  const response = await api.put(`/products/${id}`, data);
  return response.data;
};

export const toggleProductStatus = async (id) => {
  const response = await api.patch(`/products/${id}/status`);
  return response.data;
};

export const deleteProduct = async (id, permanent = false) => {
  const response = await api.delete(`/products/${id}`, {
    params: permanent ? { permanent: "true" } : undefined
  });
  return response.data;
};

export const getCategories = async () => {
  const response = await api.get("/categories");
  return response.data;
};

export const createCategory = async (data) => {
  const response = await api.post("/categories", data);
  return response.data;
};

export const updateCategory = async (id, data) => {
  const response = await api.put(`/categories/${id}`, data);
  return response.data;
};

export const deleteCategory = async (id) => {
  const response = await api.delete(`/categories/${id}`);
  return response.data;
};