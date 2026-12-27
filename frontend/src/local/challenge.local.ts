import type { ChallengePayload, DailyLogPayload } from "../services/challenge.service";
import type {
  AttendanceStatus,
  Challenge,
  ChallengeStats,
  DailyLog,
  DailyLogPhotoItem,
} from "../types";
import { diffDaysInclusive } from "../utils/date";
import {
  generateLocalId,
  getLocalDb,
  requireLocalUserId,
  safeJsonParse,
} from "./db";

interface ChallengeRow {
  id: string;
  userId: string;
  name: string;
  description: string;
  workoutKind: string;
  startDate: string;
  endDate: string;
  startWeight: number | null;
  aimedWeight: number;
  exerciseIdsJson: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

interface DailyLogRow {
  id: string;
  userId: string;
  challengeId: string;
  date: string;
  status: AttendanceStatus;
  workoutKind: string;
  muscleGroupsJson: string;
  exerciseIdsJson: string;
  weight: number | null;
  photosJson: string;
  videosJson?: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

/** Backwards-compatible parser supporting both legacy string[] and { url, addedAt }[] */
function parsePhotoItems(raw: string | null | undefined, fallbackIso: string): DailyLogPhotoItem[] {
  const parsed = safeJsonParse<unknown[]>(raw, []);
  const items: DailyLogPhotoItem[] = [];
  for (const entry of parsed) {
    if (typeof entry === "string" && entry) {
      items.push({ url: entry, addedAt: fallbackIso });
    } else if (
      entry &&
      typeof entry === "object" &&
      "url" in entry &&
      typeof (entry as { url?: unknown }).url === "string"
    ) {
      const obj = entry as { url: string; addedAt?: unknown };
      if (obj.url) {
        items.push({
          url: obj.url,
          addedAt:
            typeof obj.addedAt === "string" && obj.addedAt ? obj.addedAt : fallbackIso,
        });
      }
    }
  }
  return items;
}

function mapLog(row: DailyLogRow): DailyLog {
  const fallbackIso = row.updatedAt || row.createdAt || new Date().toISOString();
  const photoItems = parsePhotoItems(row.photosJson, fallbackIso);
  const videoItems = parsePhotoItems(row.videosJson, fallbackIso);
  return {
    id: row.id,
    challengeId: row.challengeId,
    date: row.date,
    status: row.status,
    workoutKind: row.workoutKind || "",
    muscleGroups: safeJsonParse<string[]>(row.muscleGroupsJson, []),
    exerciseIds: safeJsonParse<string[]>(row.exerciseIdsJson, []),
    weight: row.weight !== null && row.weight !== undefined ? Number(row.weight) : null,
    photos: photoItems.map((p) => p.url),
    photoItems,
    videos: videoItems.map((v) => v.url),
    videoItems,
    note: row.note || "",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function computeStats(challenge: ChallengeRow, logs: DailyLog[]): ChallengeStats {
  const totalDays = diffDaysInclusive(challenge.startDate, challenge.endDate);
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));

  let presentCount = 0;
  let absentCount = 0;
  let restCount = 0;
  for (const log of sorted) {
    if (log.status === "present") presentCount += 1;
    else if (log.status === "absent") absentCount += 1;
    else restCount += 1;
  }

  let currentStreak = 0;
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    if (sorted[i].status === "present" || sorted[i].status === "rest") currentStreak += 1;
    else break;
  }

  const weightPoints = sorted
    .filter((l) => typeof l.weight === "number")
    .map((l) => ({
      date: l.date,
      weight: l.weight as number,
      aimedWeight: challenge.aimedWeight,
      status: l.status,
    }));

  const latestWeight =
    weightPoints.length > 0
      ? weightPoints[weightPoints.length - 1].weight
      : challenge.startWeight;

  const photoGallery = sorted
    .flatMap((log) => {
      const items =
        log.photoItems && log.photoItems.length > 0
          ? log.photoItems
          : log.photos.map((url) => ({ url, addedAt: log.updatedAt || log.createdAt }));
      return items.map((item, idx) => ({
        id: `${log.id}-${idx}`,
        date: log.date,
        photoUrl: item.url,
        addedAt: item.addedAt,
        status: log.status,
        weight: log.weight,
        workoutKind: log.workoutKind,
        note: log.note,
      }));
    })
    .sort((a, b) => new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime());

  const loggedDays = logs.length;
  return {
    totalDays,
    loggedDays,
    presentCount,
    absentCount,
    restCount,
    currentStreak,
    completionPercent: totalDays > 0 ? Math.round((loggedDays / totalDays) * 100) : 0,
    latestWeight,
    weightDeltaToGoal:
      latestWeight !== null ? Number((latestWeight - challenge.aimedWeight).toFixed(2)) : null,
    weightPoints,
    photoGallery,
  };
}

function mapChallenge(row: ChallengeRow, logs: DailyLog[]): Challenge {
  return {
    id: row.id,
    name: row.name,
    description: row.description || "",
    workoutKind: row.workoutKind || "Strength",
    startDate: row.startDate,
    endDate: row.endDate,
    startWeight: row.startWeight,
    aimedWeight: row.aimedWeight,
    exerciseIds: safeJsonParse<string[]>(row.exerciseIdsJson, []),
    color: row.color || "#6366f1",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    stats: computeStats(row, logs),
  };
}

export async function localFetchChallenges(): Promise<Challenge[]> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const rows = await db.getAllAsync<ChallengeRow>(
    "SELECT * FROM challenges WHERE userId = ? ORDER BY startDate DESC",
    [userId]
  );
  const logRows = await db.getAllAsync<DailyLogRow>(
    "SELECT * FROM daily_logs WHERE userId = ? ORDER BY date ASC",
    [userId]
  );
  const map = new Map<string, DailyLog[]>();
  for (const r of logRows) {
    const bucket = map.get(r.challengeId) || [];
    bucket.push(mapLog(r));
    map.set(r.challengeId, bucket);
  }
  return rows.map((row) => mapChallenge(row, map.get(row.id) || []));
}

export async function localFetchChallengeDetail(
  id: string
): Promise<{ challenge: Challenge; logs: DailyLog[] }> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const row = await db.getFirstAsync<ChallengeRow>(
    "SELECT * FROM challenges WHERE id = ? AND userId = ?",
    [id, userId]
  );
  if (!row) throw new Error("Challenge not found.");
  const logRows = await db.getAllAsync<DailyLogRow>(
    "SELECT * FROM daily_logs WHERE challengeId = ? AND userId = ? ORDER BY date ASC",
    [id, userId]
  );
  const logs = logRows.map(mapLog);
  return { challenge: mapChallenge(row, logs), logs };
}

export async function localCreateChallenge(
  payload: ChallengePayload
): Promise<Challenge> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const id = generateLocalId("chl");
  const now = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO challenges (id, userId, name, description, workoutKind, startDate, endDate, startWeight, aimedWeight, exerciseIdsJson, color, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      userId,
      payload.name,
      payload.description || "",
      payload.workoutKind || "Strength",
      payload.startDate,
      payload.endDate,
      payload.startWeight ?? null,
      payload.aimedWeight,
      JSON.stringify(payload.exerciseIds || []),
      payload.color || "#6366f1",
      now,
      now,
    ]
  );

  const row = await db.getFirstAsync<ChallengeRow>(
    "SELECT * FROM challenges WHERE id = ?",
    [id]
  );
  if (!row) throw new Error("Failed to create challenge.");
  return mapChallenge(row, []);
}

export async function localUpdateChallenge(
  id: string,
  payload: Partial<ChallengePayload>
): Promise<Challenge> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const current = await db.getFirstAsync<ChallengeRow>(
    "SELECT * FROM challenges WHERE id = ? AND userId = ?",
    [id, userId]
  );
  if (!current) throw new Error("Challenge not found.");
  const now = new Date().toISOString();

  await db.runAsync(
    `UPDATE challenges SET name = ?, description = ?, workoutKind = ?, startDate = ?, endDate = ?, startWeight = ?, aimedWeight = ?, exerciseIdsJson = ?, color = ?, updatedAt = ?
     WHERE id = ? AND userId = ?`,
    [
      payload.name ?? current.name,
      payload.description ?? current.description,
      payload.workoutKind ?? current.workoutKind,
      payload.startDate ?? current.startDate,
      payload.endDate ?? current.endDate,
      payload.startWeight !== undefined ? payload.startWeight : current.startWeight,
      payload.aimedWeight ?? current.aimedWeight,
      payload.exerciseIds !== undefined
        ? JSON.stringify(payload.exerciseIds)
        : current.exerciseIdsJson,
      payload.color ?? current.color,
      now,
      id,
      userId,
    ]
  );

  const detail = await localFetchChallengeDetail(id);
  return detail.challenge;
}

export async function localDeleteChallenge(id: string): Promise<void> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  await db.runAsync("DELETE FROM daily_logs WHERE challengeId = ? AND userId = ?", [
    id,
    userId,
  ]);
  await db.runAsync("DELETE FROM challenges WHERE id = ? AND userId = ?", [
    id,
    userId,
  ]);
}

export async function localSaveDailyLog(
  challengeId: string,
  date: string,
  payload: DailyLogPayload
): Promise<DailyLog> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const existing = await db.getFirstAsync<DailyLogRow>(
    "SELECT * FROM daily_logs WHERE challengeId = ? AND date = ? AND userId = ?",
    [challengeId, date, userId]
  );
  const now = new Date().toISOString();

  const existingItems = existing
    ? parsePhotoItems(existing.photosJson, existing.updatedAt || existing.createdAt)
    : [];

  let keptItems: DailyLogPhotoItem[];
  if (payload.keepPhotoUrls !== undefined) {
    const keepSet = new Set(payload.keepPhotoUrls);
    keptItems = existingItems.filter((item) => keepSet.has(item.url));
  } else {
    keptItems = existingItems;
  }

  const addedItems: DailyLogPhotoItem[] = (payload.newPhotos || []).map((p, idx) => ({
    url: p.uri,
    // Keep strictly ordered timestamps if multiple photos are added together
    addedAt: new Date(Date.now() + idx).toISOString(),
  }));
  const nextPhotoItems = [...keptItems, ...addedItems].slice(0, 4);

  const existingVideos = existing
    ? parsePhotoItems(existing.videosJson, existing.updatedAt || existing.createdAt)
    : [];
  let keptVideos: DailyLogPhotoItem[];
  if (payload.keepVideoUrls !== undefined) {
    const keepVSet = new Set(payload.keepVideoUrls);
    keptVideos = existingVideos.filter((item) => keepVSet.has(item.url));
  } else {
    keptVideos = existingVideos;
  }
  const addedVideos: DailyLogPhotoItem[] = (payload.newVideos || []).map((v, idx) => ({
    url: v.uri,
    addedAt: new Date(Date.now() + idx).toISOString(),
  }));
  const nextVideoItems = [...keptVideos, ...addedVideos].slice(0, 2);

  if (!existing) {
    const id = generateLocalId("log");
    await db.runAsync(
      `INSERT INTO daily_logs (id, userId, challengeId, date, status, workoutKind, muscleGroupsJson, exerciseIdsJson, weight, photosJson, videosJson, note, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        userId,
        challengeId,
        date,
        payload.status,
        payload.workoutKind || "",
        JSON.stringify(payload.muscleGroups || []),
        JSON.stringify(payload.exerciseIds || []),
        payload.weight ?? null,
        JSON.stringify(nextPhotoItems),
        JSON.stringify(nextVideoItems),
        payload.note || "",
        now,
        now,
      ]
    );
    const created = await db.getFirstAsync<DailyLogRow>(
      "SELECT * FROM daily_logs WHERE id = ?",
      [id]
    );
    if (!created) throw new Error("Failed to save daily log.");
    return mapLog(created);
  }

  await db.runAsync(
    `UPDATE daily_logs SET status = ?, workoutKind = ?, muscleGroupsJson = ?, exerciseIdsJson = ?, weight = ?, photosJson = ?, videosJson = ?, note = ?, updatedAt = ?
     WHERE id = ? AND userId = ?`,
    [
      payload.status,
      payload.workoutKind ?? existing.workoutKind,
      payload.muscleGroups !== undefined
        ? JSON.stringify(payload.muscleGroups)
        : existing.muscleGroupsJson,
      payload.exerciseIds !== undefined
        ? JSON.stringify(payload.exerciseIds)
        : existing.exerciseIdsJson,
      payload.weight !== undefined ? payload.weight : existing.weight,
      JSON.stringify(nextPhotoItems),
      JSON.stringify(nextVideoItems),
      payload.note ?? existing.note,
      now,
      existing.id,
      userId,
    ]
  );

  const updated = await db.getFirstAsync<DailyLogRow>(
    "SELECT * FROM daily_logs WHERE id = ?",
    [existing.id]
  );
  if (!updated) throw new Error("Failed to update daily log.");
  return mapLog(updated);
}

export async function localDeleteDailyLog(id: string): Promise<void> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  await db.runAsync("DELETE FROM daily_logs WHERE id = ? AND userId = ?", [
    id,
    userId,
  ]);
}
