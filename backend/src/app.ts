import cors from "cors";
import express, { type Application, type Request, type Response } from "express";
import helmet from "helmet";
import morgan from "morgan";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware.js";
import { authRouter } from "./routes/auth.routes.js";
import { challengeRouter } from "./routes/challenge.routes.js";
import { dailyLogRouter } from "./routes/dailyLog.routes.js";
import { exerciseRouter } from "./routes/exercise.routes.js";
import { foodRouter } from "./routes/food.routes.js";
import { recipeRouter } from "./routes/recipe.routes.js";

export const app: Application = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

app.get("/api/health", (_req: Request, res: Response) => {
  res.status(200).json({ status: "ok", message: "Fitness App API is running" });
});

app.use("/api/auth", authRouter);
app.use("/api/exercises", exerciseRouter);
app.use("/api/challenges", challengeRouter);
app.use("/api/daily-logs", dailyLogRouter);
app.use("/api/foods", foodRouter);
app.use("/api/recipes", recipeRouter);

app.use(notFoundHandler);
app.use(errorHandler);
