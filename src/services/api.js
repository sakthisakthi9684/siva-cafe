import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "https://siva-cafe-backend.onrender.com/api"
});

export default api;
