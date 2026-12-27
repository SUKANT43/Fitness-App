import { ENV } from "../constants/env";
import {
  localCreateExercise,
  localDeleteExercise,
  localFetchExercises,
  localFetchExerciseStats,
  localUpdateExercise,
} from "../local/exercise.local";
import type { Exercise, ExerciseStats, PickedImage } from "../types";
import { appendImageToFormData } from "../utils/image";
import { api } from "./api";

export interface ExerciseFormPayload {
  name: string;
  muscleGroup: string;
  workoutKind: string;
  description?: string;
  targetSets?: number;
  targetReps?: string;
  color?: string;
  keepImageUrls?: string[];
  newImages?: PickedImage[];
}

export async function fetchExercises(params?: {
  muscleGroup?: string;
  workoutKind?: string;
}): Promise<Exercise[]> {
  if (ENV.isLocalMode) {
    return localFetchExercises(params);
  }
  const { data } = await api.get<{ exercises: Exercise[] }>("/exercises", { params });
  return data.exercises;
}

export async function fetchExerciseStats(): Promise<ExerciseStats> {
  if (ENV.isLocalMode) {
    return localFetchExerciseStats();
  }
  const { data } = await api.get<ExerciseStats>("/exercises/stats");
  return data;
}

export async function createExercise(payload: ExerciseFormPayload): Promise<Exercise> {
  if (ENV.isLocalMode) {
    return localCreateExercise(payload);
  }
  const formData = new FormData();
  formData.append("name", payload.name);
  formData.append("muscleGroup", payload.muscleGroup);
  formData.append("workoutKind", payload.workoutKind);
  if (payload.description) formData.append("description", payload.description);
  if (payload.targetSets) formData.append("targetSets", String(payload.targetSets));
  if (payload.targetReps) formData.append("targetReps", payload.targetReps);
  if (payload.color) formData.append("color", payload.color);
  for (const img of payload.newImages || []) {
    appendImageToFormData(formData, "images", img);
  }

  const { data } = await api.post<{ exercise: Exercise }>("/exercises", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.exercise;
}

export async function updateExercise(
  id: string,
  payload: Partial<ExerciseFormPayload>
): Promise<Exercise> {
  if (ENV.isLocalMode) {
    return localUpdateExercise(id, payload);
  }
  const formData = new FormData();
  if (payload.name !== undefined) formData.append("name", payload.name);
  if (payload.muscleGroup !== undefined) formData.append("muscleGroup", payload.muscleGroup);
  if (payload.workoutKind !== undefined) formData.append("workoutKind", payload.workoutKind);
  if (payload.description !== undefined) formData.append("description", payload.description);
  if (payload.targetSets !== undefined) formData.append("targetSets", String(payload.targetSets));
  if (payload.targetReps !== undefined) formData.append("targetReps", payload.targetReps);
  if (payload.color !== undefined) formData.append("color", payload.color);
  if (payload.keepImageUrls !== undefined) {
    formData.append("keepImageUrls", JSON.stringify(payload.keepImageUrls));
  }
  for (const img of payload.newImages || []) {
    appendImageToFormData(formData, "images", img);
  }

  const { data } = await api.patch<{ exercise: Exercise }>(`/exercises/${id}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.exercise;
}

export async function deleteExercise(id: string): Promise<void> {
  if (ENV.isLocalMode) {
    return localDeleteExercise(id);
  }
  await api.delete(`/exercises/${id}`);
}
