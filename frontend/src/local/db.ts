import * as SQLite from "expo-sqlite";
import { getStoredToken } from "../utils/storage";

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function generateLocalId(prefix = "loc"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export async function getLocalDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync("pulsefit_local.db");
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          passwordHash TEXT NOT NULL,
          avatarUrl TEXT DEFAULT '',
          fitnessGoal TEXT DEFAULT 'Build strength & stay consistent',
          weightUnit TEXT DEFAULT 'kg',
          dailyCalorieGoal REAL DEFAULT 2200,
          dailyProteinGoal REAL DEFAULT 120,
          dailyFiberGoal REAL DEFAULT 30,
          createdAt TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS exercises (
          id TEXT PRIMARY KEY,
          userId TEXT NOT NULL,
          name TEXT NOT NULL,
          muscleGroup TEXT NOT NULL,
          workoutKind TEXT NOT NULL DEFAULT 'Strength',
          description TEXT DEFAULT '',
          targetSets INTEGER DEFAULT 3,
          targetReps TEXT DEFAULT '10-12',
          imagesJson TEXT DEFAULT '[]',
          color TEXT DEFAULT '#10b981',
          createdAt TEXT NOT NULL,
          updatedAt TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS challenges (
          id TEXT PRIMARY KEY,
          userId TEXT NOT NULL,
          name TEXT NOT NULL,
          description TEXT DEFAULT '',
          workoutKind TEXT DEFAULT 'Strength',
          startDate TEXT NOT NULL,
          endDate TEXT NOT NULL,
          startWeight REAL,
          aimedWeight REAL NOT NULL,
          exerciseIdsJson TEXT DEFAULT '[]',
          color TEXT DEFAULT '#6366f1',
          createdAt TEXT NOT NULL,
          updatedAt TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS daily_logs (
          id TEXT PRIMARY KEY,
          userId TEXT NOT NULL,
          challengeId TEXT NOT NULL,
          date TEXT NOT NULL,
          status TEXT NOT NULL,
          workoutKind TEXT DEFAULT '',
          muscleGroupsJson TEXT DEFAULT '[]',
          exerciseIdsJson TEXT DEFAULT '[]',
          weight REAL,
          photosJson TEXT DEFAULT '[]',
          videosJson TEXT DEFAULT '[]',
          note TEXT DEFAULT '',
          createdAt TEXT NOT NULL,
          updatedAt TEXT NOT NULL,
          UNIQUE(challengeId, date)
        );

        CREATE TABLE IF NOT EXISTS food_logs (
          id TEXT PRIMARY KEY,
          userId TEXT NOT NULL,
          date TEXT NOT NULL,
          name TEXT NOT NULL,
          mealType TEXT DEFAULT 'lunch',
          quantity REAL NOT NULL,
          unit TEXT DEFAULT 'g',
          calories REAL NOT NULL,
          protein REAL NOT NULL,
          fiber REAL NOT NULL,
          ingredientsJson TEXT DEFAULT '[]',
          imagesJson TEXT DEFAULT '[]',
          note TEXT DEFAULT '',
          createdAt TEXT NOT NULL,
          updatedAt TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS recipes (
          id TEXT PRIMARY KEY,
          userId TEXT NOT NULL,
          name TEXT NOT NULL,
          mealType TEXT DEFAULT 'lunch',
          quantity REAL NOT NULL,
          unit TEXT DEFAULT 'g',
          calories REAL NOT NULL,
          protein REAL NOT NULL,
          fiber REAL NOT NULL,
          ingredientsJson TEXT DEFAULT '[]',
          imagesJson TEXT DEFAULT '[]',
          note TEXT DEFAULT '',
          createdAt TEXT NOT NULL,
          updatedAt TEXT NOT NULL
        );
      `);
      // Safe idempotent migration for existing local DBs created before daily log videos
      await db.execAsync("ALTER TABLE daily_logs ADD COLUMN videosJson TEXT DEFAULT '[]';").catch(() => {});
      return db;
    })();
  }
  return dbPromise;
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function requireLocalUserId(): Promise<string> {
  const token = await getStoredToken();
  if (!token || !token.startsWith("local:")) {
    throw new Error("Please sign in to access local data.");
  }
  return token.slice("local:".length);
}
