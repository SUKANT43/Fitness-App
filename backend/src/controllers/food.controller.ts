import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  FoodLog,
  type IFoodImage,
  type IFoodIngredient,
  type IFoodLog,
} from "../models/foodLog.model.js";
import {
  deleteCloudinaryImage,
  uploadImageBuffer,
} from "../services/cloudinary.service.js";
import { getTodayString, isValidDateString } from "../utils/date.js";
import { HttpError } from "../utils/httpError.js";

const MAX_RECIPE_IMAGES = 4;

const ingredientSchema = z.object({
  name: z.string().trim().min(1).max(100),
  quantity: z.string().trim().max(40).optional().default(""),
  calories: z.coerce.number().min(0).max(10000).default(0),
});

const foodBodySchema = z.object({
  date: z.string().refine(isValidDateString, "Invalid date (expected YYYY-MM-DD)"),
  name: z.string().trim().min(1).max(120),
  mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]).default("lunch"),
  quantity: z.coerce.number().min(0).max(10000),
  unit: z.enum(["g", "ml"]).default("g"),
  calories: z.coerce.number().min(0).max(10000),
  protein: z.coerce.number().min(0).max(1000),
  fiber: z.coerce.number().min(0).max(500),
  ingredients: z.union([z.string(), z.array(ingredientSchema)]).optional(),
  note: z.string().trim().max(300).optional(),
});

const updateFoodSchema = foodBodySchema.partial().extend({
  keepImageUrls: z.union([z.string(), z.array(z.string())]).optional(),
});

function parseIngredients(raw: unknown): IFoodIngredient[] {
  if (raw === undefined || raw === null || raw === "") return [];
  let list: unknown = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      throw new HttpError(400, "Invalid ingredients JSON");
    }
  }
  const parsed = z.array(ingredientSchema).parse(list);
  return parsed.map((ing) => ({
    name: ing.name,
    quantity: ing.quantity || "",
    calories: ing.calories,
  }));
}

function parseStringArray(raw: string | string[] | undefined): string[] | null {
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

function serializeFood(item: IFoodLog) {
  return {
    id: item._id.toString(),
    date: item.date,
    name: item.name,
    mealType: item.mealType,
    quantity: item.quantity,
    unit: item.unit,
    calories: item.calories,
    protein: item.protein,
    fiber: item.fiber,
    ingredients: (item.ingredients || []).map((ing) => ({
      name: ing.name,
      quantity: ing.quantity || "",
      calories: ing.calories,
    })),
    images: (item.images || []).map((img) => img.url),
    note: item.note,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

function sumTotals(items: IFoodLog[]) {
  return items.reduce(
    (acc, item) => ({
      calories: Number((acc.calories + item.calories).toFixed(1)),
      protein: Number((acc.protein + item.protein).toFixed(1)),
      fiber: Number((acc.fiber + item.fiber).toFixed(1)),
      count: acc.count + 1,
    }),
    { calories: 0, protein: 0, fiber: 0, count: 0 }
  );
}

export async function listFoodLogs(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dateParam =
      typeof req.query.date === "string" && req.query.date.trim()
        ? req.query.date.trim()
        : getTodayString();

    if (!isValidDateString(dateParam)) {
      throw new HttpError(400, "Invalid date query parameter (expected YYYY-MM-DD)");
    }

    const items = await FoodLog.find({ userId: req.userId, date: dateParam }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      date: dateParam,
      foods: items.map(serializeFood),
      totals: sumTotals(items),
    });
  } catch (error) {
    next(error);
  }
}

export async function createFoodLog(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = foodBodySchema.parse(req.body);
    const ingredients = parseIngredients(data.ingredients);
    const files = (Array.isArray(req.files) ? req.files : []) as Express.Multer.File[];

    if (files.length > MAX_RECIPE_IMAGES) {
      throw new HttpError(400, `Maximum ${MAX_RECIPE_IMAGES} recipe images allowed`);
    }

    const uploadedImages: IFoodImage[] = [];
    const folder = `foods/${req.userId}`;
    for (const file of files) {
      const uploaded = await uploadImageBuffer(file.buffer, folder);
      uploadedImages.push({ url: uploaded.url, publicId: uploaded.publicId });
    }

    const created = await FoodLog.create({
      userId: req.userId,
      date: data.date,
      name: data.name,
      mealType: data.mealType,
      quantity: data.quantity,
      unit: data.unit,
      calories: data.calories,
      protein: data.protein,
      fiber: data.fiber,
      ingredients,
      images: uploadedImages,
      note: data.note || "",
    });
    res.status(201).json({ food: serializeFood(created) });
  } catch (error) {
    next(error);
  }
}

export async function updateFoodLog(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = updateFoodSchema.parse(req.body);
    const item = await FoodLog.findOne({ _id: req.params.id, userId: req.userId });
    if (!item) {
      throw new HttpError(404, "Food entry not found");
    }

    if (data.date !== undefined) item.date = data.date;
    if (data.name !== undefined) item.name = data.name;
    if (data.mealType !== undefined) item.mealType = data.mealType;
    if (data.quantity !== undefined) item.quantity = data.quantity;
    if (data.unit !== undefined) item.unit = data.unit;
    if (data.calories !== undefined) item.calories = data.calories;
    if (data.protein !== undefined) item.protein = data.protein;
    if (data.fiber !== undefined) item.fiber = data.fiber;
    if (data.ingredients !== undefined) item.ingredients = parseIngredients(data.ingredients);
    if (data.note !== undefined) item.note = data.note;

    const keepUrls = parseStringArray(data.keepImageUrls);
    let nextImages = item.images || [];
    if (keepUrls !== null) {
      const keepSet = new Set(keepUrls);
      const removed = nextImages.filter((img) => !keepSet.has(img.url));
      await Promise.all(removed.map((img) => deleteCloudinaryImage(img.publicId)));
      nextImages = nextImages.filter((img) => keepSet.has(img.url));
    }

    const files = (Array.isArray(req.files) ? req.files : []) as Express.Multer.File[];
    if (nextImages.length + files.length > MAX_RECIPE_IMAGES) {
      throw new HttpError(
        400,
        `Maximum ${MAX_RECIPE_IMAGES} recipe images allowed (currently keeping ${nextImages.length})`
      );
    }

    const folder = `foods/${req.userId}`;
    for (const file of files) {
      const uploaded = await uploadImageBuffer(file.buffer, folder);
      nextImages.push({ url: uploaded.url, publicId: uploaded.publicId });
    }

    item.images = nextImages;
    await item.save();
    res.status(200).json({ food: serializeFood(item) });
  } catch (error) {
    next(error);
  }
}

export async function deleteFoodLog(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const deleted = await FoodLog.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!deleted) {
      throw new HttpError(404, "Food entry not found");
    }
    await Promise.all(
      (deleted.images || []).map((img) => deleteCloudinaryImage(img.publicId))
    );
    res.status(200).json({ message: "Food entry deleted" });
  } catch (error) {
    next(error);
  }
}
