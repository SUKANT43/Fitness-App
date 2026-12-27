import { Router } from "express";
import {
  createRecipe,
  deleteRecipe,
  listRecipes,
  logRecipeToDaily,
  updateRecipe,
} from "../controllers/recipe.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { uploadImage } from "../middlewares/upload.middleware.js";

export const recipeRouter = Router();

recipeRouter.use(requireAuth);

recipeRouter.get("/", listRecipes);
recipeRouter.post("/", uploadImage.array("images", 4), createRecipe);
recipeRouter.patch("/:id", uploadImage.array("images", 4), updateRecipe);
recipeRouter.delete("/:id", deleteRecipe);
recipeRouter.post("/:id/log", logRecipeToDaily);
