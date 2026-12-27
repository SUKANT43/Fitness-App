import { Router } from "express";
import {
  createFoodLog,
  deleteFoodLog,
  listFoodLogs,
  updateFoodLog,
} from "../controllers/food.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { uploadImage } from "../middlewares/upload.middleware.js";

export const foodRouter = Router();

foodRouter.use(requireAuth);

foodRouter.get("/", listFoodLogs);
foodRouter.post("/", uploadImage.array("images", 4), createFoodLog);
foodRouter.patch("/:id", uploadImage.array("images", 4), updateFoodLog);
foodRouter.delete("/:id", deleteFoodLog);
