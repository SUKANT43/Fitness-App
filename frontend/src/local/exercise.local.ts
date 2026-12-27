import type { ExerciseFormPayload } from "../services/exercise.service";
import type { Exercise, ExerciseStats } from "../types";
import {
  generateLocalId,
  getLocalDb,
  requireLocalUserId,
  safeJsonParse,
} from "./db";

interface ExerciseRow {
  id: string;
  userId: string;
  name: string;
  muscleGroup: string;
  workoutKind: string;
  description: string;
  targetSets: number;
  targetReps: string;
  imagesJson: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

function mapExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    name: row.name,
    muscleGroup: row.muscleGroup,
    workoutKind: row.workoutKind,
    description: row.description || "",
    targetSets: Number(row.targetSets) || 3,
    targetReps: row.targetReps || "10-12",
    images: safeJsonParse<string[]>(row.imagesJson, []),
    color: row.color || "#10b981",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function localFetchExercises(params?: {
  muscleGroup?: string;
  workoutKind?: string;
}): Promise<Exercise[]> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const clauses = ["userId = ?"];
  const args: string[] = [userId];

  if (params?.muscleGroup) {
    clauses.push("LOWER(muscleGroup) = LOWER(?)");
    args.push(params.muscleGroup);
  }
  if (params?.workoutKind) {
    clauses.push("LOWER(workoutKind) = LOWER(?)");
    args.push(params.workoutKind);
  }

  const rows = await db.getAllAsync<ExerciseRow>(
    `SELECT * FROM exercises WHERE ${clauses.join(" AND ")} ORDER BY muscleGroup ASC, createdAt DESC`,
    args
  );
  return rows.map(mapExercise);
}

export async function localFetchExerciseStats(): Promise<ExerciseStats> {
  const exercises = await localFetchExercises();
  const byGroup = new Map<string, { count: number; color: string }>();
  const byKind = new Map<string, number>();

  for (const ex of exercises) {
    const g = byGroup.get(ex.muscleGroup);
    if (g) g.count += 1;
    else byGroup.set(ex.muscleGroup, { count: 1, color: ex.color || "#10b981" });
    byKind.set(ex.workoutKind, (byKind.get(ex.workoutKind) || 0) + 1);
  }

  return {
    total: exercises.length,
    byMuscleGroup: Array.from(byGroup.entries())
      .map(([label, d]) => ({ label, count: d.count, color: d.color }))
      .sort((a, b) => b.count - a.count),
    byWorkoutKind: Array.from(byKind.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count),
  };
}

export async function localCreateExercise(
  payload: ExerciseFormPayload
): Promise<Exercise> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const id = generateLocalId("ex");
  const now = new Date().toISOString();
  const images = (payload.newImages || []).slice(0, 5).map((img) => img.uri);

  await db.runAsync(
    `INSERT INTO exercises (id, userId, name, muscleGroup, workoutKind, description, targetSets, targetReps, imagesJson, color, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      userId,
      payload.name,
      payload.muscleGroup,
      payload.workoutKind,
      payload.description || "",
      payload.targetSets || 3,
      payload.targetReps || "10-12",
      JSON.stringify(images),
      payload.color || "#10b981",
      now,
      now,
    ]
  );

  const row = await db.getFirstAsync<ExerciseRow>(
    "SELECT * FROM exercises WHERE id = ?",
    [id]
  );
  if (!row) throw new Error("Failed to create local exercise.");
  return mapExercise(row);
}

export async function localUpdateExercise(
  id: string,
  payload: Partial<ExerciseFormPayload>
): Promise<Exercise> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const current = await db.getFirstAsync<ExerciseRow>(
    "SELECT * FROM exercises WHERE id = ? AND userId = ?",
    [id, userId]
  );
  if (!current) throw new Error("Exercise not found.");

  const kept =
    payload.keepImageUrls !== undefined
      ? payload.keepImageUrls
      : safeJsonParse<string[]>(current.imagesJson, []);
  const added = (payload.newImages || []).map((img) => img.uri);
  const nextImages = [...kept, ...added].slice(0, 5);
  const now = new Date().toISOString();

  await db.runAsync(
    `UPDATE exercises SET name = ?, muscleGroup = ?, workoutKind = ?, description = ?, targetSets = ?, targetReps = ?, imagesJson = ?, color = ?, updatedAt = ?
     WHERE id = ? AND userId = ?`,
    [
      payload.name ?? current.name,
      payload.muscleGroup ?? current.muscleGroup,
      payload.workoutKind ?? current.workoutKind,
      payload.description ?? current.description,
      payload.targetSets ?? current.targetSets,
      payload.targetReps ?? current.targetReps,
      JSON.stringify(nextImages),
      payload.color ?? current.color,
      now,
      id,
      userId,
    ]
  );

  const updated = await db.getFirstAsync<ExerciseRow>(
    "SELECT * FROM exercises WHERE id = ?",
    [id]
  );
  if (!updated) throw new Error("Failed to update exercise.");
  return mapExercise(updated);
}

export async function localDeleteExercise(id: string): Promise<void> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  await db.runAsync("DELETE FROM exercises WHERE id = ? AND userId = ?", [
    id,
    userId,
  ]);
}
