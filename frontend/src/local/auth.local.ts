import * as Crypto from "expo-crypto";
import type { PickedImage, User, WeightUnit } from "../types";
import { generateLocalId, getLocalDb, requireLocalUserId } from "./db";

interface UserRow {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  avatarUrl: string;
  fitnessGoal: string;
  weightUnit: WeightUnit;
  dailyCalorieGoal: number;
  dailyProteinGoal: number;
  dailyFiberGoal: number;
  createdAt: string;
}

async function hashLocalPassword(password: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `pulsefit-local-auth::${password}`
  );
}

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    avatarUrl: row.avatarUrl || "",
    fitnessGoal: row.fitnessGoal || "Build strength & stay consistent",
    weightUnit: row.weightUnit === "lbs" ? "lbs" : "kg",
    dailyCalorieGoal: Number(row.dailyCalorieGoal) || 2200,
    dailyProteinGoal: Number(row.dailyProteinGoal) || 120,
    dailyFiberGoal: Number(row.dailyFiberGoal) || 30,
    createdAt: row.createdAt,
  };
}

export async function localLogin(
  email: string,
  password: string
): Promise<{ token: string; user: User }> {
  const db = await getLocalDb();
  const normalized = email.trim().toLowerCase();
  const row = await db.getFirstAsync<UserRow>(
    "SELECT * FROM users WHERE email = ?",
    [normalized]
  );
  if (!row) {
    throw new Error("Invalid email or password (local mode)");
  }
  const hash = await hashLocalPassword(password);
  if (row.passwordHash !== hash) {
    throw new Error("Invalid email or password (local mode)");
  }
  return { token: `local:${row.id}`, user: mapUser(row) };
}

export async function localRegister(payload: {
  name: string;
  email: string;
  password: string;
  fitnessGoal?: string;
  weightUnit?: WeightUnit;
}): Promise<{ token: string; user: User }> {
  const db = await getLocalDb();
  const normalized = payload.email.trim().toLowerCase();
  const existing = await db.getFirstAsync<{ id: string }>(
    "SELECT id FROM users WHERE email = ?",
    [normalized]
  );
  if (existing) {
    throw new Error("An account with this email already exists on this device.");
  }
  const id = generateLocalId("usr");
  const now = new Date().toISOString();
  const passwordHash = await hashLocalPassword(payload.password);

  await db.runAsync(
    `INSERT INTO users (id, name, email, passwordHash, avatarUrl, fitnessGoal, weightUnit, dailyCalorieGoal, dailyProteinGoal, dailyFiberGoal, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      payload.name.trim(),
      normalized,
      passwordHash,
      "",
      payload.fitnessGoal?.trim() || "Build strength & stay consistent",
      payload.weightUnit || "kg",
      2200,
      120,
      30,
      now,
    ]
  );

  const created = await db.getFirstAsync<UserRow>(
    "SELECT * FROM users WHERE id = ?",
    [id]
  );
  if (!created) throw new Error("Failed to create local user.");
  return { token: `local:${id}`, user: mapUser(created) };
}

export async function localEnsureDefaultUser(): Promise<{
  token: string;
  user: User;
}> {
  const db = await getLocalDb();
  const existing = await db.getFirstAsync<UserRow>(
    "SELECT * FROM users ORDER BY createdAt ASC LIMIT 1"
  );
  if (existing) {
    return { token: `local:${existing.id}`, user: mapUser(existing) };
  }

  const id = generateLocalId("usr");
  const now = new Date().toISOString();
  const passwordHash = await hashLocalPassword(`local-default-${id}`);

  await db.runAsync(
    `INSERT INTO users (id, name, email, passwordHash, avatarUrl, fitnessGoal, weightUnit, dailyCalorieGoal, dailyProteinGoal, dailyFiberGoal, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      "Athlete",
      "local@pulsefit.app",
      passwordHash,
      "",
      "Build strength & stay consistent",
      "kg",
      2200,
      120,
      30,
      now,
    ]
  );

  const created = await db.getFirstAsync<UserRow>(
    "SELECT * FROM users WHERE id = ?",
    [id]
  );
  if (!created) throw new Error("Failed to initialize local profile.");
  return { token: `local:${id}`, user: mapUser(created) };
}

export async function localFetchMe(): Promise<User> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const row = await db.getFirstAsync<UserRow>(
    "SELECT * FROM users WHERE id = ?",
    [userId]
  );
  if (!row) throw new Error("Local account not found.");
  return mapUser(row);
}

export async function localUpdateProfile(payload: {
  name?: string;
  fitnessGoal?: string;
  weightUnit?: WeightUnit;
  dailyCalorieGoal?: number;
  dailyProteinGoal?: number;
  dailyFiberGoal?: number;
  avatar?: PickedImage | null;
}): Promise<User> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const current = await db.getFirstAsync<UserRow>(
    "SELECT * FROM users WHERE id = ?",
    [userId]
  );
  if (!current) throw new Error("Local account not found.");

  await db.runAsync(
    `UPDATE users SET name = ?, fitnessGoal = ?, weightUnit = ?, dailyCalorieGoal = ?, dailyProteinGoal = ?, dailyFiberGoal = ?, avatarUrl = ?
     WHERE id = ?`,
    [
      payload.name ?? current.name,
      payload.fitnessGoal ?? current.fitnessGoal,
      payload.weightUnit ?? current.weightUnit,
      payload.dailyCalorieGoal ?? current.dailyCalorieGoal,
      payload.dailyProteinGoal ?? current.dailyProteinGoal,
      payload.dailyFiberGoal ?? current.dailyFiberGoal,
      payload.avatar?.uri ?? current.avatarUrl,
      userId,
    ]
  );

  const updated = await db.getFirstAsync<UserRow>(
    "SELECT * FROM users WHERE id = ?",
    [userId]
  );
  if (!updated) throw new Error("Failed to load updated profile.");
  return mapUser(updated);
}
