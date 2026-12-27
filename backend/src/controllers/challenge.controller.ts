import type { NextFunction, Request, Response } from "express";
import fs from "fs/promises";
import mongoose from "mongoose";
import { z } from "zod";
import { Challenge, type IChallenge } from "../models/challenge.model.js";
import { DailyLog, type IDailyLog } from "../models/dailyLog.model.js";
import {
  deleteCloudinaryImage,
  deleteCloudinaryVideo,
} from "../services/cloudinary.service.js";
import { renderTimelineVideo } from "../services/video.service.js";
import { enumerateDates, isValidDateString } from "../utils/date.js";
import { HttpError } from "../utils/httpError.js";

const challengeBodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
  workoutKind: z.string().trim().min(1).max(50).optional(),
  startDate: z.string().refine(isValidDateString, "Invalid startDate (expected YYYY-MM-DD)"),
  endDate: z.string().refine(isValidDateString, "Invalid endDate (expected YYYY-MM-DD)"),
  startWeight: z.coerce.number().min(1).max(500).nullable().optional(),
  aimedWeight: z.coerce.number().min(1).max(500),
  exerciseIds: z.array(z.string()).optional(),
  color: z.string().trim().max(20).optional(),
});

const updateChallengeSchema = challengeBodySchema.partial();

function computeStats(challenge: IChallenge, logs: IDailyLog[]) {
  const totalDays = enumerateDates(challenge.startDate, challenge.endDate).length;
  let presentCount = 0;
  let absentCount = 0;
  let restCount = 0;

  const sortedLogs = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  for (const log of sortedLogs) {
    if (log.status === "present") presentCount += 1;
    else if (log.status === "absent") absentCount += 1;
    else if (log.status === "rest") restCount += 1;
  }

  // Compute current consecutive streak (present or rest counts as kept-up)
  let currentStreak = 0;
  for (let i = sortedLogs.length - 1; i >= 0; i -= 1) {
    const status = sortedLogs[i].status;
    if (status === "present" || status === "rest") {
      currentStreak += 1;
    } else {
      break;
    }
  }

  const weightPoints = sortedLogs
    .filter((log) => typeof log.weight === "number")
    .map((log) => ({
      date: log.date,
      weight: log.weight as number,
      aimedWeight: challenge.aimedWeight,
      status: log.status,
    }));

  const latestWeight =
    weightPoints.length > 0
      ? weightPoints[weightPoints.length - 1].weight
      : challenge.startWeight;

  const photoGallery = sortedLogs
    .flatMap((log) => {
      const fallbackIso = (log.updatedAt || log.createdAt || new Date()).toISOString();
      return (log.photos || []).map((photo, index) => ({
        id: `${log._id.toString()}-${index}`,
        date: log.date,
        photoUrl: photo.url,
        addedAt: photo.addedAt ? new Date(photo.addedAt).toISOString() : fallbackIso,
        status: log.status,
        weight: log.weight,
        workoutKind: log.workoutKind,
        note: log.note,
      }));
    })
    .sort((a, b) => new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime());

  const loggedDays = logs.length;
  const completionPercent = totalDays > 0 ? Math.round((loggedDays / totalDays) * 100) : 0;

  return {
    totalDays,
    loggedDays,
    presentCount,
    absentCount,
    restCount,
    currentStreak,
    completionPercent,
    latestWeight,
    weightDeltaToGoal:
      latestWeight !== null ? Number((latestWeight - challenge.aimedWeight).toFixed(2)) : null,
    weightPoints,
    photoGallery,
  };
}

function serializeChallenge(challenge: IChallenge, logs: IDailyLog[]) {
  return {
    id: challenge._id.toString(),
    name: challenge.name,
    description: challenge.description,
    workoutKind: challenge.workoutKind,
    startDate: challenge.startDate,
    endDate: challenge.endDate,
    startWeight: challenge.startWeight,
    aimedWeight: challenge.aimedWeight,
    exerciseIds: challenge.exerciseIds.map((id) => id.toString()),
    color: challenge.color,
    createdAt: challenge.createdAt,
    updatedAt: challenge.updatedAt,
    stats: computeStats(challenge, logs),
  };
}

export async function listChallenges(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const challenges = await Challenge.find({ userId: req.userId }).sort({ startDate: -1 });
    const challengeIds = challenges.map((c) => c._id);
    const logs = await DailyLog.find({
      userId: req.userId,
      challengeId: { $in: challengeIds },
    });

    const logsByChallenge = new Map<string, IDailyLog[]>();
    for (const log of logs) {
      const key = log.challengeId.toString();
      const bucket = logsByChallenge.get(key) || [];
      bucket.push(log);
      logsByChallenge.set(key, bucket);
    }

    res.status(200).json({
      challenges: challenges.map((c) =>
        serializeChallenge(c, logsByChallenge.get(c._id.toString()) || [])
      ),
    });
  } catch (error) {
    next(error);
  }
}

export async function getChallengeById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const challenge = await Challenge.findOne({ _id: req.params.id, userId: req.userId });
    if (!challenge) {
      throw new HttpError(404, "Challenge not found");
    }

    const logs = await DailyLog.find({
      userId: req.userId,
      challengeId: challenge._id,
    }).sort({ date: 1 });

    res.status(200).json({
      challenge: serializeChallenge(challenge, logs),
      logs: logs.map((log) => {
        const fallbackIso = (log.updatedAt || log.createdAt || new Date()).toISOString();
        const photoItems = (log.photos || []).map((p) => ({
          url: p.url,
          addedAt: p.addedAt ? new Date(p.addedAt).toISOString() : fallbackIso,
        }));
        const videoItems = (log.videos || []).map((v) => ({
          url: v.url,
          addedAt: v.addedAt ? new Date(v.addedAt).toISOString() : fallbackIso,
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
          videos: videoItems.map((v) => v.url),
          videoItems,
          note: log.note,
          createdAt: log.createdAt,
          updatedAt: log.updatedAt,
        };
      }),
    });
  } catch (error) {
    next(error);
  }
}

export async function createChallenge(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = challengeBodySchema.parse(req.body);
    if (data.endDate < data.startDate) {
      throw new HttpError(400, "endDate must be on or after startDate");
    }

    const challenge = await Challenge.create({
      userId: req.userId,
      name: data.name,
      description: data.description || "",
      workoutKind: data.workoutKind || "Strength",
      startDate: data.startDate,
      endDate: data.endDate,
      startWeight: data.startWeight ?? null,
      aimedWeight: data.aimedWeight,
      exerciseIds: data.exerciseIds || [],
      color: data.color || "#6366f1",
    });

    res.status(201).json({ challenge: serializeChallenge(challenge, []) });
  } catch (error) {
    next(error);
  }
}

export async function updateChallenge(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = updateChallengeSchema.parse(req.body);
    const challenge = await Challenge.findOne({ _id: req.params.id, userId: req.userId });
    if (!challenge) {
      throw new HttpError(404, "Challenge not found");
    }

    const nextStart = data.startDate ?? challenge.startDate;
    const nextEnd = data.endDate ?? challenge.endDate;
    if (nextEnd < nextStart) {
      throw new HttpError(400, "endDate must be on or after startDate");
    }

    if (data.name !== undefined) challenge.name = data.name;
    if (data.description !== undefined) challenge.description = data.description;
    if (data.workoutKind !== undefined) challenge.workoutKind = data.workoutKind;
    challenge.startDate = nextStart;
    challenge.endDate = nextEnd;
    if (data.startWeight !== undefined) challenge.startWeight = data.startWeight;
    if (data.aimedWeight !== undefined) challenge.aimedWeight = data.aimedWeight;
    if (data.exerciseIds !== undefined) {
      challenge.exerciseIds = data.exerciseIds.map((id) => new mongoose.Types.ObjectId(id));
    }
    if (data.color !== undefined) challenge.color = data.color;

    await challenge.save();
    const logs = await DailyLog.find({ userId: req.userId, challengeId: challenge._id });
    res.status(200).json({ challenge: serializeChallenge(challenge, logs) });
  } catch (error) {
    next(error);
  }
}

export async function deleteChallenge(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const challenge = await Challenge.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!challenge) {
      throw new HttpError(404, "Challenge not found");
    }

    const logs = await DailyLog.find({ challengeId: challenge._id });
    await Promise.all([
      ...logs.flatMap((log) => (log.photos || []).map((p) => deleteCloudinaryImage(p.publicId))),
      ...logs.flatMap((log) => (log.videos || []).map((v) => deleteCloudinaryVideo(v.publicId))),
    ]);
    await DailyLog.deleteMany({ challengeId: challenge._id });

    res.status(200).json({ message: "Challenge deleted" });
  } catch (error) {
    next(error);
  }
}

const exportVideoSchema = z.object({
  speedRate: z.coerce.number().min(0.1).max(10).default(1),
  startDate: z
    .string()
    .refine(isValidDateString, "Invalid startDate (expected YYYY-MM-DD)")
    .optional(),
  endDate: z
    .string()
    .refine(isValidDateString, "Invalid endDate (expected YYYY-MM-DD)")
    .optional(),
  selectedUrls: z.array(z.string()).optional(),
});

export async function exportChallengeVideo(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  let tempDirToClean = "";
  try {
    const data = exportVideoSchema.parse(req.body || {});
    const challenge = await Challenge.findOne({ _id: req.params.id, userId: req.userId });
    if (!challenge) {
      throw new HttpError(404, "Challenge not found");
    }

    const logs = await DailyLog.find({
      userId: req.userId,
      challengeId: challenge._id,
    }).sort({ date: 1 });

    const allFrames = logs
      .flatMap((log) => {
        const fallbackIso = (log.updatedAt || log.createdAt || new Date()).toISOString();
        return (log.photos || []).map((photo) => ({
          url: photo.url,
          date: log.date,
          addedAt: photo.addedAt ? new Date(photo.addedAt).toISOString() : fallbackIso,
        }));
      })
      .sort((a, b) => new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime());

    const selectedSet =
      data.selectedUrls && data.selectedUrls.length > 0
        ? new Set(data.selectedUrls)
        : null;

    const filteredFrames = allFrames.filter((frame) => {
      if (data.startDate && frame.date < data.startDate) return false;
      if (data.endDate && frame.date > data.endDate) return false;
      if (selectedSet && !selectedSet.has(frame.url)) return false;
      return true;
    });

    if (filteredFrames.length === 0) {
      throw new HttpError(400, "No photos match the selected date/image filters");
    }

    const { filePath, tempDir } = await renderTimelineVideo({
      frames: filteredFrames,
      speedRate: data.speedRate,
      title: challenge.name,
    });
    tempDirToClean = tempDir;

    const safeName = challenge.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "pulsefit";

    res.setHeader("Content-Type", "video/mp4");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeName}-${data.speedRate}x.mp4"`
    );
    const buffer = await fs.readFile(filePath);
    res.status(200).send(buffer);
  } catch (error) {
    next(error);
  } finally {
    if (tempDirToClean) {
      await fs.rm(tempDirToClean, { recursive: true, force: true }).catch(() => {});
    }
  }
}
