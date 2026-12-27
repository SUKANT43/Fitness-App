import { Router } from "express";
import {
  deleteDailyLog,
  listLogsForChallenge,
  upsertDailyLog,
} from "../controllers/dailyLog.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { uploadImage } from "../middlewares/upload.middleware.js";

export const dailyLogRouter = Router();

dailyLogRouter.use(requireAuth);

dailyLogRouter.get("/challenge/:challengeId", listLogsForChallenge);
dailyLogRouter.put(
  "/challenge/:challengeId/:date",
  uploadImage.array("photos", 4),
  upsertDailyLog
);
dailyLogRouter.delete("/:id", deleteDailyLog);
