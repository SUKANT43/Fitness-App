import { ENV } from "../constants/env";
import {
  localCreateChallenge,
  localDeleteChallenge,
  localDeleteDailyLog,
  localFetchChallengeDetail,
  localFetchChallenges,
  localSaveDailyLog,
  localUpdateChallenge,
} from "../local/challenge.local";
import type {
  AttendanceStatus,
  Challenge,
  DailyLog,
  PickedImage,
} from "../types";
import { appendImageToFormData } from "../utils/image";
import { api } from "./api";

export interface ChallengePayload {
  name: string;
  description?: string;
  workoutKind?: string;
  startDate: string;
  endDate: string;
  startWeight?: number | null;
  aimedWeight: number;
  exerciseIds?: string[];
  color?: string;
}

export interface DailyLogPayload {
  status: AttendanceStatus;
  workoutKind?: string;
  muscleGroups?: string[];
  exerciseIds?: string[];
  weight?: number | null;
  note?: string;
  keepPhotoUrls?: string[];
  newPhotos?: PickedImage[];
  keepVideoUrls?: string[];
  newVideos?: PickedImage[];
}

export async function fetchChallenges(): Promise<Challenge[]> {
  if (ENV.isLocalMode) {
    return localFetchChallenges();
  }
  const { data } = await api.get<{ challenges: Challenge[] }>("/challenges");
  return data.challenges;
}

export async function fetchChallengeDetail(
  id: string
): Promise<{ challenge: Challenge; logs: DailyLog[] }> {
  if (ENV.isLocalMode) {
    return localFetchChallengeDetail(id);
  }
  const { data } = await api.get<{ challenge: Challenge; logs: DailyLog[] }>(
    `/challenges/${id}`
  );
  return data;
}

export async function createChallenge(payload: ChallengePayload): Promise<Challenge> {
  if (ENV.isLocalMode) {
    return localCreateChallenge(payload);
  }
  const { data } = await api.post<{ challenge: Challenge }>("/challenges", payload);
  return data.challenge;
}

export async function updateChallenge(
  id: string,
  payload: Partial<ChallengePayload>
): Promise<Challenge> {
  if (ENV.isLocalMode) {
    return localUpdateChallenge(id, payload);
  }
  const { data } = await api.patch<{ challenge: Challenge }>(`/challenges/${id}`, payload);
  return data.challenge;
}

export async function deleteChallenge(id: string): Promise<void> {
  if (ENV.isLocalMode) {
    return localDeleteChallenge(id);
  }
  await api.delete(`/challenges/${id}`);
}

export async function saveDailyLog(
  challengeId: string,
  date: string,
  payload: DailyLogPayload
): Promise<DailyLog> {
  if (ENV.isLocalMode) {
    return localSaveDailyLog(challengeId, date, payload);
  }
  const formData = new FormData();
  formData.append("status", payload.status);
  if (payload.workoutKind !== undefined) formData.append("workoutKind", payload.workoutKind);
  if (payload.muscleGroups !== undefined) {
    formData.append("muscleGroups", JSON.stringify(payload.muscleGroups));
  }
  if (payload.exerciseIds !== undefined) {
    formData.append("exerciseIds", JSON.stringify(payload.exerciseIds));
  }
  if (payload.weight !== undefined && payload.weight !== null) {
    formData.append("weight", String(payload.weight));
  }
  if (payload.note !== undefined) formData.append("note", payload.note);
  if (payload.keepPhotoUrls !== undefined) {
    formData.append("keepPhotoUrls", JSON.stringify(payload.keepPhotoUrls));
  }
  for (const img of payload.newPhotos || []) {
    appendImageToFormData(formData, "photos", img);
  }
  if (payload.keepVideoUrls !== undefined) {
    formData.append("keepVideoUrls", JSON.stringify(payload.keepVideoUrls));
  }
  for (const vid of payload.newVideos || []) {
    appendImageToFormData(formData, "videos", vid);
  }

  const { data } = await api.put<{ log: DailyLog }>(
    `/daily-logs/challenge/${challengeId}/${date}`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return data.log;
}

export async function deleteDailyLog(id: string): Promise<void> {
  if (ENV.isLocalMode) {
    return localDeleteDailyLog(id);
  }
  await api.delete(`/daily-logs/${id}`);
}
