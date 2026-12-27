import { ENV } from "../constants/env";
import {
  localFetchMe,
  localLogin,
  localRegister,
  localUpdateProfile,
} from "../local/auth.local";
import type { PickedImage, User, WeightUnit } from "../types";
import { appendImageToFormData } from "../utils/image";
import { api } from "./api";

export interface AuthResponse {
  token: string;
  user: User;
}

export async function loginRequest(email: string, password: string): Promise<AuthResponse> {
  if (ENV.isLocalMode) {
    return localLogin(email, password);
  }
  const { data } = await api.post<AuthResponse>("/auth/login", { email, password });
  return data;
}

export async function sendRegisterOtpRequest(payload: {
  name: string;
  email: string;
  password: string;
  fitnessGoal?: string;
  weightUnit?: WeightUnit;
}): Promise<{ message: string }> {
  if (ENV.isLocalMode) {
    throw new Error("OTP registration is only used in web mode.");
  }
  const { data } = await api.post<{ message: string }>("/auth/register/send-otp", payload);
  return data;
}

export async function verifyRegisterOtpRequest(
  email: string,
  otp: string
): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/auth/register/verify", { email, otp });
  return data;
}

export async function registerRequest(payload: {
  name: string;
  email: string;
  password: string;
  fitnessGoal?: string;
  weightUnit?: WeightUnit;
}): Promise<AuthResponse> {
  if (ENV.isLocalMode) {
    return localRegister(payload);
  }
  const { data } = await api.post<{ message: string }>("/auth/register/send-otp", payload);
  throw new Error(data.message);
}

export async function forgotPasswordRequest(email: string): Promise<{ message: string }> {
  if (ENV.isLocalMode) {
    throw new Error(
      "Email password reset requires EXPO_PUBLIC_DATA_MODE=web (Nodemailer SMTP). Local mode runs offline on this device."
    );
  }
  const { data } = await api.post<{ message: string }>("/auth/forgot-password", { email });
  return data;
}

export async function verifyResetOtpRequest(
  email: string,
  otp: string
): Promise<{ valid: boolean; message: string }> {
  if (ENV.isLocalMode) {
    throw new Error("Email OTP verification requires EXPO_PUBLIC_DATA_MODE=web.");
  }
  const { data } = await api.post<{ valid: boolean; message: string }>(
    "/auth/verify-reset-otp",
    { email, otp }
  );
  return data;
}

export async function resetPasswordRequest(
  email: string,
  otp: string,
  newPassword: string
): Promise<{ message: string }> {
  if (ENV.isLocalMode) {
    throw new Error("Email password reset requires EXPO_PUBLIC_DATA_MODE=web.");
  }
  const { data } = await api.post<{ message: string }>("/auth/reset-password", {
    email,
    otp,
    newPassword,
  });
  return data;
}

export async function sendDeleteAccountOtpRequest(): Promise<{ message: string }> {
  if (ENV.isLocalMode) {
    throw new Error("Account deletion with OTP requires EXPO_PUBLIC_DATA_MODE=web.");
  }
  const { data } = await api.post<{ message: string }>("/auth/delete-account/send-otp");
  return data;
}

export async function confirmDeleteAccountRequest(
  otp: string
): Promise<{ message: string }> {
  const { data } = await api.delete<{ message: string }>("/auth/delete-account", {
    data: { otp },
  });
  return data;
}

export async function fetchMeRequest(): Promise<User> {
  if (ENV.isLocalMode) {
    return localFetchMe();
  }
  const { data } = await api.get<{ user: User }>("/auth/me");
  return data.user;
}

export async function updateProfileRequest(payload: {
  name?: string;
  fitnessGoal?: string;
  weightUnit?: WeightUnit;
  dailyCalorieGoal?: number;
  dailyProteinGoal?: number;
  dailyFiberGoal?: number;
  avatar?: PickedImage | null;
}): Promise<User> {
  if (ENV.isLocalMode) {
    return localUpdateProfile(payload);
  }
  const formData = new FormData();
  if (payload.name !== undefined) formData.append("name", payload.name);
  if (payload.fitnessGoal !== undefined) formData.append("fitnessGoal", payload.fitnessGoal);
  if (payload.weightUnit !== undefined) formData.append("weightUnit", payload.weightUnit);
  if (payload.dailyCalorieGoal !== undefined) {
    formData.append("dailyCalorieGoal", String(payload.dailyCalorieGoal));
  }
  if (payload.dailyProteinGoal !== undefined) {
    formData.append("dailyProteinGoal", String(payload.dailyProteinGoal));
  }
  if (payload.dailyFiberGoal !== undefined) {
    formData.append("dailyFiberGoal", String(payload.dailyFiberGoal));
  }
  if (payload.avatar) appendImageToFormData(formData, "avatar", payload.avatar);

  const { data } = await api.patch<{ user: User }>("/auth/profile", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.user;
}
