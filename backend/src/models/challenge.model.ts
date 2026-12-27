import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IChallenge extends Document {
  userId: Types.ObjectId;
  name: string;
  description: string;
  workoutKind: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startWeight: number | null;
  aimedWeight: number;
  exerciseIds: Types.ObjectId[];
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

const challengeSchema = new Schema<IChallenge>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    workoutKind: {
      type: String,
      default: "Strength",
      trim: true,
      maxlength: 50,
    },
    startDate: {
      type: String,
      required: true,
    },
    endDate: {
      type: String,
      required: true,
    },
    startWeight: {
      type: Number,
      default: null,
      min: 1,
      max: 500,
    },
    aimedWeight: {
      type: Number,
      required: true,
      min: 1,
      max: 500,
    },
    exerciseIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "Exercise",
      },
    ],
    color: {
      type: String,
      default: "#6366f1",
      trim: true,
    },
  },
  { timestamps: true }
);

challengeSchema.index({ userId: 1, startDate: -1 });

export const Challenge = mongoose.model<IChallenge>("Challenge", challengeSchema);
