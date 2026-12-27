import { ENV } from "../constants/env";
import {
  localCreateFood,
  localCreateRecipe,
  localDeleteFood,
  localDeleteRecipe,
  localFetchFoodsByDate,
  localFetchRecipes,
  localLogRecipeToDate,
  localUpdateFood,
  localUpdateRecipe,
} from "../local/food.local";
import type {
  FoodIngredient,
  FoodLog,
  FoodTotals,
  FoodUnit,
  MealType,
  PickedImage,
  SavedRecipe,
} from "../types";
import { appendImageToFormData } from "../utils/image";
import { api } from "./api";

export interface FoodPayload {
  date: string;
  name: string;
  mealType: MealType;
  quantity: number;
  unit: FoodUnit;
  calories: number;
  protein: number;
  fiber: number;
  ingredients?: FoodIngredient[];
  keepImageUrls?: string[];
  newImages?: PickedImage[];
  note?: string;
}

export interface RecipePayload {
  name: string;
  mealType: MealType;
  quantity: number;
  unit: FoodUnit;
  calories: number;
  protein: number;
  fiber: number;
  ingredients?: FoodIngredient[];
  keepImageUrls?: string[];
  newImages?: PickedImage[];
  note?: string;
}

export interface FoodListResponse {
  date: string;
  foods: FoodLog[];
  totals: FoodTotals;
}

function buildFoodFormData(payload: Partial<FoodPayload | RecipePayload>): FormData {
  const formData = new FormData();
  if ("date" in payload && payload.date !== undefined) formData.append("date", payload.date);
  if (payload.name !== undefined) formData.append("name", payload.name);
  if (payload.mealType !== undefined) formData.append("mealType", payload.mealType);
  if (payload.quantity !== undefined) formData.append("quantity", String(payload.quantity));
  if (payload.unit !== undefined) formData.append("unit", payload.unit);
  if (payload.calories !== undefined) formData.append("calories", String(payload.calories));
  if (payload.protein !== undefined) formData.append("protein", String(payload.protein));
  if (payload.fiber !== undefined) formData.append("fiber", String(payload.fiber));
  if (payload.ingredients !== undefined) {
    formData.append("ingredients", JSON.stringify(payload.ingredients));
  }
  if (payload.note !== undefined) formData.append("note", payload.note);
  if (payload.keepImageUrls !== undefined) {
    formData.append("keepImageUrls", JSON.stringify(payload.keepImageUrls));
  }
  for (const img of payload.newImages || []) {
    appendImageToFormData(formData, "images", img);
  }
  return formData;
}

export async function fetchFoodsByDate(date: string): Promise<FoodListResponse> {
  if (ENV.isLocalMode) {
    return localFetchFoodsByDate(date);
  }
  const { data } = await api.get<FoodListResponse>("/foods", { params: { date } });
  return data;
}

export async function createFood(payload: FoodPayload): Promise<FoodLog> {
  if (ENV.isLocalMode) {
    return localCreateFood(payload);
  }
  const formData = buildFoodFormData(payload);
  const { data } = await api.post<{ food: FoodLog }>("/foods", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.food;
}

export async function updateFood(
  id: string,
  payload: Partial<FoodPayload>
): Promise<FoodLog> {
  if (ENV.isLocalMode) {
    return localUpdateFood(id, payload);
  }
  const formData = buildFoodFormData(payload);
  const { data } = await api.patch<{ food: FoodLog }>(`/foods/${id}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.food;
}

export async function deleteFood(id: string): Promise<void> {
  if (ENV.isLocalMode) {
    return localDeleteFood(id);
  }
  await api.delete(`/foods/${id}`);
}

export async function fetchRecipes(): Promise<SavedRecipe[]> {
  if (ENV.isLocalMode) {
    return localFetchRecipes();
  }
  const { data } = await api.get<{ recipes: SavedRecipe[] }>("/recipes");
  return data.recipes;
}

export async function createRecipe(payload: RecipePayload): Promise<SavedRecipe> {
  if (ENV.isLocalMode) {
    return localCreateRecipe(payload);
  }
  const formData = buildFoodFormData(payload);
  const { data } = await api.post<{ recipe: SavedRecipe }>("/recipes", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.recipe;
}

export async function updateRecipe(
  id: string,
  payload: Partial<RecipePayload>
): Promise<SavedRecipe> {
  if (ENV.isLocalMode) {
    return localUpdateRecipe(id, payload);
  }
  const formData = buildFoodFormData(payload);
  const { data } = await api.patch<{ recipe: SavedRecipe }>(`/recipes/${id}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.recipe;
}

export async function deleteRecipe(id: string): Promise<void> {
  if (ENV.isLocalMode) {
    return localDeleteRecipe(id);
  }
  await api.delete(`/recipes/${id}`);
}

export async function logRecipeToDate(
  recipeId: string,
  payload: { date: string; mealType?: MealType; servings?: number }
): Promise<FoodLog> {
  if (ENV.isLocalMode) {
    return localLogRecipeToDate(recipeId, payload);
  }
  const { data } = await api.post<{ food: FoodLog }>(`/recipes/${recipeId}/log`, payload);
  return data.food;
}
