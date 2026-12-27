import type {
  FoodListResponse,
  FoodPayload,
  RecipePayload,
} from "../services/food.service";
import type {
  FoodIngredient,
  FoodLog,
  FoodUnit,
  MealType,
  SavedRecipe,
} from "../types";
import {
  generateLocalId,
  getLocalDb,
  requireLocalUserId,
  safeJsonParse,
} from "./db";

interface FoodRow {
  id: string;
  userId: string;
  date: string;
  name: string;
  mealType: MealType;
  quantity: number;
  unit: FoodUnit;
  calories: number;
  protein: number;
  fiber: number;
  ingredientsJson: string;
  imagesJson: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

interface RecipeRow {
  id: string;
  userId: string;
  name: string;
  mealType: MealType;
  quantity: number;
  unit: FoodUnit;
  calories: number;
  protein: number;
  fiber: number;
  ingredientsJson: string;
  imagesJson: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

function mapFood(row: FoodRow): FoodLog {
  return {
    id: row.id,
    date: row.date,
    name: row.name,
    mealType: row.mealType,
    quantity: Number(row.quantity),
    unit: row.unit,
    calories: Number(row.calories),
    protein: Number(row.protein),
    fiber: Number(row.fiber),
    ingredients: safeJsonParse<FoodIngredient[]>(row.ingredientsJson, []),
    images: safeJsonParse<string[]>(row.imagesJson, []),
    note: row.note || "",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapRecipe(row: RecipeRow): SavedRecipe {
  return {
    id: row.id,
    name: row.name,
    mealType: row.mealType,
    quantity: Number(row.quantity),
    unit: row.unit,
    calories: Number(row.calories),
    protein: Number(row.protein),
    fiber: Number(row.fiber),
    ingredients: safeJsonParse<FoodIngredient[]>(row.ingredientsJson, []),
    images: safeJsonParse<string[]>(row.imagesJson, []),
    note: row.note || "",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function localFetchFoodsByDate(date: string): Promise<FoodListResponse> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const rows = await db.getAllAsync<FoodRow>(
    "SELECT * FROM food_logs WHERE userId = ? AND date = ? ORDER BY createdAt DESC",
    [userId, date]
  );
  const foods = rows.map(mapFood);
  const totals = foods.reduce(
    (acc, item) => ({
      calories: Number((acc.calories + item.calories).toFixed(1)),
      protein: Number((acc.protein + item.protein).toFixed(1)),
      fiber: Number((acc.fiber + item.fiber).toFixed(1)),
      count: acc.count + 1,
    }),
    { calories: 0, protein: 0, fiber: 0, count: 0 }
  );
  return { date, foods, totals };
}

export async function localCreateFood(payload: FoodPayload): Promise<FoodLog> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const id = generateLocalId("food");
  const now = new Date().toISOString();
  const images = (payload.newImages || []).slice(0, 4).map((i) => i.uri);

  await db.runAsync(
    `INSERT INTO food_logs (id, userId, date, name, mealType, quantity, unit, calories, protein, fiber, ingredientsJson, imagesJson, note, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      userId,
      payload.date,
      payload.name,
      payload.mealType,
      payload.quantity,
      payload.unit,
      payload.calories,
      payload.protein,
      payload.fiber,
      JSON.stringify(payload.ingredients || []),
      JSON.stringify(images),
      payload.note || "",
      now,
      now,
    ]
  );

  const row = await db.getFirstAsync<FoodRow>("SELECT * FROM food_logs WHERE id = ?", [id]);
  if (!row) throw new Error("Failed to save food log.");
  return mapFood(row);
}

export async function localUpdateFood(
  id: string,
  payload: Partial<FoodPayload>
): Promise<FoodLog> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const current = await db.getFirstAsync<FoodRow>(
    "SELECT * FROM food_logs WHERE id = ? AND userId = ?",
    [id, userId]
  );
  if (!current) throw new Error("Food entry not found.");

  const kept =
    payload.keepImageUrls !== undefined
      ? payload.keepImageUrls
      : safeJsonParse<string[]>(current.imagesJson, []);
  const added = (payload.newImages || []).map((i) => i.uri);
  const nextImages = [...kept, ...added].slice(0, 4);
  const now = new Date().toISOString();

  await db.runAsync(
    `UPDATE food_logs SET date = ?, name = ?, mealType = ?, quantity = ?, unit = ?, calories = ?, protein = ?, fiber = ?, ingredientsJson = ?, imagesJson = ?, note = ?, updatedAt = ?
     WHERE id = ? AND userId = ?`,
    [
      payload.date ?? current.date,
      payload.name ?? current.name,
      payload.mealType ?? current.mealType,
      payload.quantity ?? current.quantity,
      payload.unit ?? current.unit,
      payload.calories ?? current.calories,
      payload.protein ?? current.protein,
      payload.fiber ?? current.fiber,
      payload.ingredients !== undefined
        ? JSON.stringify(payload.ingredients)
        : current.ingredientsJson,
      JSON.stringify(nextImages),
      payload.note ?? current.note,
      now,
      id,
      userId,
    ]
  );

  const updated = await db.getFirstAsync<FoodRow>("SELECT * FROM food_logs WHERE id = ?", [id]);
  if (!updated) throw new Error("Failed to update food log.");
  return mapFood(updated);
}

export async function localDeleteFood(id: string): Promise<void> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  await db.runAsync("DELETE FROM food_logs WHERE id = ? AND userId = ?", [id, userId]);
}

export async function localFetchRecipes(): Promise<SavedRecipe[]> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const rows = await db.getAllAsync<RecipeRow>(
    "SELECT * FROM recipes WHERE userId = ? ORDER BY createdAt DESC",
    [userId]
  );
  return rows.map(mapRecipe);
}

export async function localCreateRecipe(payload: RecipePayload): Promise<SavedRecipe> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const id = generateLocalId("rec");
  const now = new Date().toISOString();
  const images = (payload.newImages || []).slice(0, 4).map((i) => i.uri);

  await db.runAsync(
    `INSERT INTO recipes (id, userId, name, mealType, quantity, unit, calories, protein, fiber, ingredientsJson, imagesJson, note, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      userId,
      payload.name,
      payload.mealType,
      payload.quantity,
      payload.unit,
      payload.calories,
      payload.protein,
      payload.fiber,
      JSON.stringify(payload.ingredients || []),
      JSON.stringify(images),
      payload.note || "",
      now,
      now,
    ]
  );

  const row = await db.getFirstAsync<RecipeRow>("SELECT * FROM recipes WHERE id = ?", [id]);
  if (!row) throw new Error("Failed to create recipe.");
  return mapRecipe(row);
}

export async function localUpdateRecipe(
  id: string,
  payload: Partial<RecipePayload>
): Promise<SavedRecipe> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const current = await db.getFirstAsync<RecipeRow>(
    "SELECT * FROM recipes WHERE id = ? AND userId = ?",
    [id, userId]
  );
  if (!current) throw new Error("Recipe not found.");

  const kept =
    payload.keepImageUrls !== undefined
      ? payload.keepImageUrls
      : safeJsonParse<string[]>(current.imagesJson, []);
  const added = (payload.newImages || []).map((i) => i.uri);
  const nextImages = [...kept, ...added].slice(0, 4);
  const now = new Date().toISOString();

  await db.runAsync(
    `UPDATE recipes SET name = ?, mealType = ?, quantity = ?, unit = ?, calories = ?, protein = ?, fiber = ?, ingredientsJson = ?, imagesJson = ?, note = ?, updatedAt = ?
     WHERE id = ? AND userId = ?`,
    [
      payload.name ?? current.name,
      payload.mealType ?? current.mealType,
      payload.quantity ?? current.quantity,
      payload.unit ?? current.unit,
      payload.calories ?? current.calories,
      payload.protein ?? current.protein,
      payload.fiber ?? current.fiber,
      payload.ingredients !== undefined
        ? JSON.stringify(payload.ingredients)
        : current.ingredientsJson,
      JSON.stringify(nextImages),
      payload.note ?? current.note,
      now,
      id,
      userId,
    ]
  );

  const updated = await db.getFirstAsync<RecipeRow>("SELECT * FROM recipes WHERE id = ?", [id]);
  if (!updated) throw new Error("Failed to update recipe.");
  return mapRecipe(updated);
}

export async function localDeleteRecipe(id: string): Promise<void> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  await db.runAsync("DELETE FROM recipes WHERE id = ? AND userId = ?", [id, userId]);
}

export async function localLogRecipeToDate(
  recipeId: string,
  payload: { date: string; mealType?: MealType; servings?: number }
): Promise<FoodLog> {
  const db = await getLocalDb();
  const userId = await requireLocalUserId();
  const recipe = await db.getFirstAsync<RecipeRow>(
    "SELECT * FROM recipes WHERE id = ? AND userId = ?",
    [recipeId, userId]
  );
  if (!recipe) throw new Error("Recipe not found.");

  const factor = payload.servings ?? 1;
  const round1 = (n: number) => Number((n * factor).toFixed(1));
  const id = generateLocalId("food");
  const now = new Date().toISOString();
  const ingredients = safeJsonParse<FoodIngredient[]>(recipe.ingredientsJson, []).map(
    (ing) => ({
      name: ing.name,
      quantity: ing.quantity,
      calories: round1(ing.calories),
    })
  );

  await db.runAsync(
    `INSERT INTO food_logs (id, userId, date, name, mealType, quantity, unit, calories, protein, fiber, ingredientsJson, imagesJson, note, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      userId,
      payload.date,
      factor === 1 ? recipe.name : `${recipe.name} (${factor}×)`,
      payload.mealType || recipe.mealType,
      round1(recipe.quantity),
      recipe.unit,
      round1(recipe.calories),
      round1(recipe.protein),
      round1(recipe.fiber),
      JSON.stringify(ingredients),
      recipe.imagesJson,
      recipe.note || "",
      now,
      now,
    ]
  );

  const created = await db.getFirstAsync<FoodRow>("SELECT * FROM food_logs WHERE id = ?", [id]);
  if (!created) throw new Error("Failed to log recipe.");
  return mapFood(created);
}
