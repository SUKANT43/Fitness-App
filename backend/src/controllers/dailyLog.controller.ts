import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { Challenge } from "../models/challenge.model.js";
import {
  DailyLog,
  type IDailyLog,
  type IDailyLogPhoto,
} from "../models/dailyLog.model.js";
import {
  deleteCloudinaryImage,
  uploadImageBuffer,
} from "../services/cloudinary.service.js";
import { isValidDateString } from "../utils/date.js";
import { HttpError } from "../utils/httpError.js";

const MAX_DAILY_PHOTOS = 4;

const upsertLogSchema = z.object({
  status: z.enum(["present", "absent", "rest"]),
  workoutKind: z.string().trim().max(50).optional(),
  muscleGroups: z.union([z.string(), z.array(z.string())]).optional(),
  exerciseIds: z.union([z.string(), z.array(z.string())]).optional(),
  keepPhotoUrls: z.union([z.string(), z.array(z.string())]).optional(),
  weight: z
    .union([z.string(), z.number(), z.null()])
    .optional()
    .transform((val) => {
      if (val === undefined || val === null || val === "") return null;
      const num = Number(val);
      return Number.isFinite(num) ? num : NaN;
    })
    .refine((val) => val === null || (val >= 1 && val <= 500), {
      message: "weight must be between 1 and 500",
    }),
  note: z.string().trim().max(500).optional(),
});

function parseStringArray(raw: string | string[] | undefined): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === "string" && x.length > 0);
    }
  } catch {
    return raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function serializeLog(log: IDailyLog) {
  const fallbackTime = (log.updatedAt || log.createdAt || new Date()).toISOString();
  const photoItems = (log.photos || []).map((p) => ({
    url: p.url,
    addedAt: p.addedAt ? new Date(p.addedAt).toISOString() : fallbackTime,
  }));
  return {
    id: log._id.toString(),
    challengeId: log.challengeId.toString(),
    date: log.date,
    status: log.status,
    workoutKind: log.workoutKind,
    muscleGroups: log.muscleGroups || [],
    exerciseIds: log.exerciseIds.map((id) => id.toString()),
    weight: log.weight,
    photos: photoItems.map((p) => p.url),
    photoItems,
    note: log.note,
    createdAt: log.createdAt,
    updatedAt: log.updatedAt,
  };
}

export async function listLogsForChallenge(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const challenge = await Challenge.findOne({
      _id: req.params.challengeId,
      userId: req.userId,
    });
    if (!challenge) {
      throw new HttpError(404, "Challenge not found");
    }

    const logs = await DailyLog.find({
      userId: req.userId,
      challengeId: challenge._id,
    }).sort({ date: 1 });

    res.status(200).json({ logs: logs.map(serializeLog) });
  } catch (error) {
    next(error);
  }
}

export async function upsertDailyLog(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const challengeId = req.params.challengeId;
    const date = req.params.date;

    if (typeof date !== "string" || !isValidDateString(date)) {
      throw new HttpError(400, "Invalid date (expected YYYY-MM-DD)");
    }

    const challenge = await Challenge.findOne({ _id: challengeId, userId: req.userId });
    if (!challenge) {
      throw new HttpError(404, "Challenge not found");
    }

    if (date < challenge.startDate || date > challenge.endDate) {
      throw new HttpError(
        400,
        `Date must be between ${challenge.startDate} and ${challenge.endDate}`
      );
    }

    const data = upsertLogSchema.parse(req.body);
    const exerciseIds = parseStringArray(data.exerciseIds);
    const muscleGroups = parseStringArray(data.muscleGroups);
    const files = (Array.isArray(req.files) ? req.files : []) as Express.Multer.File[];

    let log = await DailyLog.findOne({
      userId: req.userId,
      challengeId: challenge._id,
      date,
    });

    let nextPhotos: IDailyLogPhoto[] = log?.photos ? [...log.photos] : [];
    if (log && data.keepPhotoUrls !== undefined) {
      const keepSet = new Set(parseStringArray(data.keepPhotoUrls));
      const removed = nextPhotos.filter((p) => !keepSet.has(p.url));
      await Promise.all(removed.map((p) => deleteCloudinaryImage(p.publicId)));
      nextPhotos = nextPhotos.filter((p) => keepSet.has(p.url));
    }

    if (nextPhotos.length + files.length > MAX_DAILY_PHOTOS) {
      throw new HttpError(
        400,
        `Maximum ${MAX_DAILY_PHOTOS} photos allowed per daily log (currently keeping ${nextPhotos.length})`
      );
    }

    const folder = `daily-logs/${req.userId}/${challenge._id.toString()}`;
    const baseTime = Date.now();
    for (let i = 0; i < files.length; i += 1) {
      const uploaded = await uploadImageBuffer(files[i].buffer, folder);
      nextPhotos.push({
        url: uploaded.url,
        publicId: uploaded.publicId,
        addedAt: new Date(baseTime + i),
      });
    }

    if (!log) {
      log = await DailyLog.create({
        userId: req.userId,
        challengeId: challenge._id,
        date,
        status: data.status,
        workoutKind: data.workoutKind || "",
        muscleGroups,
        exerciseIds,
        weight: data.weight ?? null,
        photos: nextPhotos,
        note: data.note || "",
      });
    } else {
      log.status = data.status;
      if (data.workoutKind !== undefined) log.workoutKind = data.workoutKind;
      if (data.muscleGroups !== undefined) log.muscleGroups = muscleGroups;
      if (data.exerciseIds !== undefined) {
        log.exerciseIds = exerciseIds as unknown as typeof log.exerciseIds;
      }
      if (data.weight !== undefined) log.weight = data.weight;
      if (data.note !== undefined) log.note = data.note;
      log.photos = nextPhotos;
      await log.save();
    }

    res.status(200).json({ log: serializeLog(log) });
  } catch (error) {
    next(error);
  }
}

export async function deleteDailyLog(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const log = await DailyLog.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!log) {
      throw new HttpError(404, "Daily log not found");
    }

    await Promise.all((log.photos || []).map((p) => deleteCloudinaryImage(p.publicId)));
    res.status(200).json({ message: "Daily log deleted" });
  } catch (error) {
    next(error);
  }
}
