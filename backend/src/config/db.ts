import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDatabase(): Promise<void> {
  if (!env.mongoUri) {
    throw new Error("MONGODB_URI is not set in backend/.env");
  }

  await mongoose.connect(env.mongoUri);
  console.log("MongoDB connected");
}
