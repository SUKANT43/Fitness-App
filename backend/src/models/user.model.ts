import mongoose, { Schema, type Document } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  avatarUrl: string;
  avatarPublicId: string;
  fitnessGoal: string;
  weightUnit: "kg" | "lbs";
  dailyCalorieGoal: number;
  dailyProteinGoal: number;
  dailyFiberGoal: number;
  resetOtpHash?: string | null;
  resetOtpExpiresAt?: Date | null;
  deleteOtpHash?: string | null;
  deleteOtpExpiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    avatarUrl: {
      type: String,
      default: "",
    },
    avatarPublicId: {
      type: String,
      default: "",
    },
    fitnessGoal: {
      type: String,
      default: "Build strength & stay consistent",
      trim: true,
      maxlength: 160,
    },
    weightUnit: {
      type: String,
      enum: ["kg", "lbs"],
      default: "kg",
    },
    dailyCalorieGoal: {
      type: Number,
      default: 2200,
      min: 500,
      max: 10000,
    },
    dailyProteinGoal: {
      type: Number,
      default: 120,
      min: 10,
      max: 600,
    },
    dailyFiberGoal: {
      type: Number,
      default: 30,
      min: 5,
      max: 200,
    },
    resetOtpHash: {
      type: String,
      default: null,
      select: false,
    },
    resetOtpExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
    deleteOtpHash: {
      type: String,
      default: null,
      select: false,
    },
    deleteOtpExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>("User", userSchema);
