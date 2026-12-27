import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Exercise, type IExercise, type IExerciseImage } from "../models/exercise.model.js";
import {
  deleteCloudinaryImage,
  uploadImageBuffer,
} from "../services/cloudinary.service.js";
import { HttpError } from "../utils/httpError.js";

const MAX_IMAGES = 5;

const createExerciseSchema = z.object({
  name: z.string().trim().min(1).max(100),
  muscleGroup: z.string().trim().min(1).max(50),
  workoutKind: z.string().trim().min(1).max(50).default("Strength"),
  description: z.string().trim().max(500).optional(),
  targetSets: z.coerce.number().int().min(1).max(50).optional(),
  targetReps: z.string().trim().max(40).optional(),
  color: z.string().trim().max(20).optional(),
});

const updateExerciseSchema = createExerciseSchema.partial().extend({
  keepImageUrls: z.union([z.string(), z.array(z.string())]).optional(),
});

function parseKeepImageUrls(raw: string | string[] | undefined): string[] | null {
  if (raw === undefined) return null;
  if (Array.isArray(raw)) return raw.filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === "string");
    }
  } catch {
    return raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function serializeExercise(ex: IExercise) {
  const imageUrls = (ex.images || []).map((img) => img.url);
  return {
    id: ex._id.toString(),
    name: ex.name,
    muscleGroup: ex.muscleGroup,
    workoutKind: ex.workoutKind,
    description: ex.description,
    targetSets: ex.targetSets,
    targetReps: ex.targetReps,
    images: imageUrls,
    color: ex.color,
    createdAt: ex.createdAt,
    updatedAt: ex.updatedAt,
  };
}

export async function listExercises(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filter: Record<string, unknown> = { userId: req.userId };
    if (typeof req.query.muscleGroup === "string" && req.query.muscleGroup.trim()) {
      filter.muscleGroup = req.query.muscleGroup.trim();
    }
    if (typeof req.query.workoutKind === "string" && req.query.workoutKind.trim()) {
      filter.workoutKind = req.query.workoutKind.trim();
    }

    const exercises = await Exercise.find(filter).sort({ muscleGroup: 1, createdAt: -1 });
    res.status(200).json({ exercises: exercises.map(serializeExercise) });
  } catch (error) {
    next(error);
  }
}

export async function getExerciseStats(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userObjectId = new mongoose.Types.ObjectId(req.userId);

    const [byMuscleGroup, byWorkoutKind, total] = await Promise.all([
      Exercise.aggregate<{ _id: string; count: number; color: string }>([
        { $match: { userId: userObjectId } },
        { $group: { _id: "$muscleGroup", count: { $sum: 1 }, color: { $first: "$color" } } },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Exercise.aggregate<{ _id: string; count: number }>([
        { $match: { userId: userObjectId } },
        { $group: { _id: "$workoutKind", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Exercise.countDocuments({ userId: userObjectId }),
    ]);

    res.status(200).json({
      total,
      byMuscleGroup: byMuscleGroup.map((item) => ({
        label: item._id,
        count: item.count,
        color: item.color || "#10b981",
      })),
      byWorkoutKind: byWorkoutKind.map((item) => ({
        label: item._id,
        count: item.count,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function getExerciseById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const exercise = await Exercise.findOne({ _id: req.params.id, userId: req.userId });
    if (!exercise) {
      throw new HttpError(404, "Exercise not found");
    }
    res.status(200).json({ exercise: serializeExercise(exercise) });
  } catch (error) {
    next(error);
  }
}

export async function createExercise(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = createExerciseSchema.parse(req.body);
    const files = (Array.isArray(req.files) ? req.files : []) as Express.Multer.File[];

    if (files.length > MAX_IMAGES) {
      throw new HttpError(400, `You can upload up to ${MAX_IMAGES} images per exercise`);
    }

    const folder = `exercises/${req.userId}`;
    const uploadedImages: IExerciseImage[] = [];
    for (const file of files) {
      const uploaded = await uploadImageBuffer(file.buffer, folder);
      uploadedImages.push({ url: uploaded.url, publicId: uploaded.publicId });
    }

    const exercise = await Exercise.create({
      userId: req.userId,
      name: data.name,
      muscleGroup: data.muscleGroup,
      workoutKind: data.workoutKind,
      description: data.description || "",
      targetSets: data.targetSets || 3,
      targetReps: data.targetReps || "10-12",
      color: data.color || "#10b981",
      images: uploadedImages,
    });

    res.status(201).json({ exercise: serializeExercise(exercise) });
  } catch (error) {
    next(error);
  }
}

export async function updateExercise(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = updateExerciseSchema.parse(req.body);
    const exercise = await Exercise.findOne({ _id: req.params.id, userId: req.userId });
    if (!exercise) {
      throw new HttpError(404, "Exercise not found");
    }

    if (data.name !== undefined) exercise.name = data.name;
    if (data.muscleGroup !== undefined) exercise.muscleGroup = data.muscleGroup;
    if (data.workoutKind !== undefined) exercise.workoutKind = data.workoutKind;
    if (data.description !== undefined) exercise.description = data.description;
    if (data.targetSets !== undefined) exercise.targetSets = data.targetSets;
    if (data.targetReps !== undefined) exercise.targetReps = data.targetReps;
    if (data.color !== undefined) exercise.color = data.color;

    const keepUrls = parseKeepImageUrls(data.keepImageUrls);
    let nextImages = exercise.images || [];
    if (keepUrls !== null) {
      const keepSet = new Set(keepUrls);
      const removed = nextImages.filter((img) => !keepSet.has(img.url));
      await Promise.all(removed.map((img) => deleteCloudinaryImage(img.publicId)));
      nextImages = nextImages.filter((img) => keepSet.has(img.url));
    }

    const files = (Array.isArray(req.files) ? req.files : []) as Express.Multer.File[];
    if (nextImages.length + files.length > MAX_IMAGES) {
      throw new HttpError(
        400,
        `Maximum ${MAX_IMAGES} images allowed per exercise (currently keeping ${nextImages.length})`
      );
    }

    const folder = `exercises/${req.userId}`;
    for (const file of files) {
      const uploaded = await uploadImageBuffer(file.buffer, folder);
      nextImages.push({ url: uploaded.url, publicId: uploaded.publicId });
    }

    exercise.images = nextImages;
    await exercise.save();
    res.status(200).json({ exercise: serializeExercise(exercise) });
  } catch (error) {
    next(error);
  }
}

export async function deleteExercise(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const exercise = await Exercise.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!exercise) {
      throw new HttpError(404, "Exercise not found");
    }

    await Promise.all(
      (exercise.images || []).map((img) => deleteCloudinaryImage(img.publicId))
    );

    res.status(200).json({ message: "Exercise deleted" });
  } catch (error) {
    next(error);
  }
}
