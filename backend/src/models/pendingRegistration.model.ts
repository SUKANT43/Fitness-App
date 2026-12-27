import mongoose, { Schema, type Document } from "mongoose";

export interface IPendingRegistration extends Document {
  name: string;
  email: string;
  passwordHash: string;
  fitnessGoal: string;
  weightUnit: "kg" | "lbs";
  otpHash: string;
  otpExpiresAt: Date;
  createdAt: Date;
}

const pendingRegistrationSchema = new Schema<IPendingRegistration>(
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
    otpHash: {
      type: String,
      required: true,
    },
    otpExpiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
  },
  { timestamps: true }
);

export const PendingRegistration = mongoose.model<IPendingRegistration>(
  "PendingRegistration",
  pendingRegistrationSchema
);
