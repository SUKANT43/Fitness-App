import { Router } from "express";
import {
  createExercise,
  deleteExercise,
  getExerciseById,
  getExerciseStats,
  listExercises,
  updateExercise,
} from "../controllers/exercise.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { uploadImage } from "../middlewares/upload.middleware.js";

export const exerciseRouter = Router();

exerciseRouter.use(requireAuth);

exerciseRouter.get("/", listExercises);
exerciseRouter.get("/stats", getExerciseStats);
exerciseRouter.get("/:id", getExerciseById);
exerciseRouter.post("/", uploadImage.array("images", 5), createExercise);
exerciseRouter.patch("/:id", uploadImage.array("images", 5), updateExercise);
exerciseRouter.delete("/:id", deleteExercise);
