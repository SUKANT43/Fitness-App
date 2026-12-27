import { Router } from "express";
import {
  deleteDailyLog,
  listLogsForChallenge,
  upsertDailyLog,
} from "../controllers/dailyLog.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { uploadDailyMedia } from "../middlewares/upload.middleware.js";

export const dailyLogRouter = Router();

dailyLogRouter.use(requireAuth);

const mediaFields = uploadDailyMedia.fields([
  { name: "photos", maxCount: 4 },
  { name: "videos", maxCount: 2 },
]);

dailyLogRouter.get("/challenge/:challengeId", listLogsForChallenge);
dailyLogRouter.put("/challenge/:challengeId/:date", mediaFields, upsertDailyLog);
dailyLogRouter.delete("/:id", deleteDailyLog);
