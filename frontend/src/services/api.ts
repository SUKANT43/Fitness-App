import axios, { AxiosError } from "axios";
import { ENV } from "../constants/env";
import { getStoredToken } from "../utils/storage";

export const api = axios.create({
  baseURL: ENV.apiUrl || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 20000,
});

api.interceptors.request.use(async (config) => {
  const token = await getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getApiErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{ message?: string }>;
    if (axiosErr.response?.data?.message) {
      return axiosErr.response.data.message;
    }
    if (axiosErr.code === "ERR_NETWORK" || !axiosErr.response) {
      return "Cannot reach server. Check EXPO_PUBLIC_API_URL in frontend/.env and ensure backend is running.";
    }
    return axiosErr.message || fallback;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}
