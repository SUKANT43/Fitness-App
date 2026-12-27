import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  FoodLog,
  type IFoodImage,
  type IFoodIngredient,
} from "../models/foodLog.model.js";
import { Recipe, type IRecipe } from "../models/recipe.model.js";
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

const recipeBodySchema = z.object({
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

const updateRecipeSchema = recipeBodySchema.partial().extend({
  keepImageUrls: z.union([z.string(), z.array(z.string())]).optional(),
});

const logRecipeSchema = z.object({
  date: z
    .string()
    .refine(isValidDateString, "Invalid date (expected YYYY-MM-DD)")
    .optional(),
  mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]).optional(),
  servings: z.coerce.number().min(0.1).max(20).default(1),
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
  return z.array(ingredientSchema).parse(list).map((ing) => ({
    name: ing.name,
    quantity: ing.quantity || "",
    calories: ing.calories,
  }));
}

function parseKeepUrls(raw: string | string[] | undefined): string[] | null {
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

function serializeRecipe(item: IRecipe) {
  return {
    id: item._id.toString(),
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

export async function listRecipes(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const recipes = await Recipe.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.status(200).json({ recipes: recipes.map(serializeRecipe) });
  } catch (error) {
    next(error);
  }
}

export async function createRecipe(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = recipeBodySchema.parse(req.body);
    const ingredients = parseIngredients(data.ingredients);
    const files = (Array.isArray(req.files) ? req.files : []) as Express.Multer.File[];

    if (files.length > MAX_RECIPE_IMAGES) {
      throw new HttpError(400, `Maximum ${MAX_RECIPE_IMAGES} recipe images allowed`);
    }

    const uploadedImages: IFoodImage[] = [];
    const folder = `recipes/${req.userId}`;
    for (const file of files) {
      const uploaded = await uploadImageBuffer(file.buffer, folder);
      uploadedImages.push({ url: uploaded.url, publicId: uploaded.publicId });
    }

    const recipe = await Recipe.create({
      userId: req.userId,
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

    res.status(201).json({ recipe: serializeRecipe(recipe) });
  } catch (error) {
    next(error);
  }
}

export async function updateRecipe(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = updateRecipeSchema.parse(req.body);
    const recipe = await Recipe.findOne({ _id: req.params.id, userId: req.userId });
    if (!recipe) {
      throw new HttpError(404, "Recipe not found");
    }

    if (data.name !== undefined) recipe.name = data.name;
    if (data.mealType !== undefined) recipe.mealType = data.mealType;
    if (data.quantity !== undefined) recipe.quantity = data.quantity;
    if (data.unit !== undefined) recipe.unit = data.unit;
    if (data.calories !== undefined) recipe.calories = data.calories;
    if (data.protein !== undefined) recipe.protein = data.protein;
    if (data.fiber !== undefined) recipe.fiber = data.fiber;
    if (data.ingredients !== undefined) recipe.ingredients = parseIngredients(data.ingredients);
    if (data.note !== undefined) recipe.note = data.note;

    const keepUrls = parseKeepUrls(data.keepImageUrls);
    let nextImages = recipe.images || [];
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

    const folder = `recipes/${req.userId}`;
    for (const file of files) {
      const uploaded = await uploadImageBuffer(file.buffer, folder);
      nextImages.push({ url: uploaded.url, publicId: uploaded.publicId });
    }

    recipe.images = nextImages;
    await recipe.save();
    res.status(200).json({ recipe: serializeRecipe(recipe) });
  } catch (error) {
    next(error);
  }
}

export async function deleteRecipe(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const deleted = await Recipe.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!deleted) {
      throw new HttpError(404, "Recipe not found");
    }
    await Promise.all(
      (deleted.images || []).map((img) => deleteCloudinaryImage(img.publicId))
    );
    res.status(200).json({ message: "Recipe deleted" });
  } catch (error) {
    next(error);
  }
}

export async function logRecipeToDaily(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = logRecipeSchema.parse(req.body);
    const recipe = await Recipe.findOne({ _id: req.params.id, userId: req.userId });
    if (!recipe) {
      throw new HttpError(404, "Recipe not found");
    }

    const date = data.date || getTodayString();
    const factor = data.servings;
    const round1 = (n: number) => Number((n * factor).toFixed(1));

    // Reference master recipe URLs with empty publicId so deleting a daily log
    // never removes the saved recipe's images from Cloudinary.
    const copiedImages: IFoodImage[] = (recipe.images || []).map((img) => ({
      url: img.url,
      publicId: "",
    }));

    const logged = await FoodLog.create({
      userId: req.userId,
      date,
      name: factor === 1 ? recipe.name : `${recipe.name} (${factor}×)`,
      mealType: data.mealType || recipe.mealType,
      quantity: round1(recipe.quantity),
      unit: recipe.unit,
      calories: round1(recipe.calories),
      protein: round1(recipe.protein),
      fiber: round1(recipe.fiber),
      ingredients: (recipe.ingredients || []).map((ing) => ({
        name: ing.name,
        quantity: ing.quantity,
        calories: round1(ing.calories),
      })),
      images: copiedImages,
      note: recipe.note,
    });

    res.status(201).json({
      food: {
        id: logged._id.toString(),
        date: logged.date,
        name: logged.name,
        mealType: logged.mealType,
        quantity: logged.quantity,
        unit: logged.unit,
        calories: logged.calories,
        protein: logged.protein,
        fiber: logged.fiber,
        ingredients: logged.ingredients,
        images: logged.images.map((img) => img.url),
        note: logged.note,
        createdAt: logged.createdAt,
        updatedAt: logged.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
}
