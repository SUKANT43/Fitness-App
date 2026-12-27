import { Router } from "express";
import {
  createChallenge,
  deleteChallenge,
  getChallengeById,
  listChallenges,
  updateChallenge,
} from "../controllers/challenge.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

export const challengeRouter = Router();

challengeRouter.use(requireAuth);

challengeRouter.get("/", listChallenges);
challengeRouter.get("/:id", getChallengeById);
challengeRouter.post("/", createChallenge);
challengeRouter.patch("/:id", updateChallenge);
challengeRouter.delete("/:id", deleteChallenge);
