import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IExerciseImage {
  url: string;
  publicId: string;
}

export interface IExercise extends Document {
  userId: Types.ObjectId;
  name: string;
  muscleGroup: string;
  workoutKind: string;
  description: string;
  targetSets: number;
  targetReps: string;
  images: IExerciseImage[];
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

const exerciseImageSchema = new Schema<IExerciseImage>(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: "" },
  },
  { _id: false }
);

const exerciseSchema = new Schema<IExercise>(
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
      maxlength: 100,
    },
    muscleGroup: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    workoutKind: {
      type: String,
      required: true,
      trim: true,
      default: "Strength",
      maxlength: 50,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    targetSets: {
      type: Number,
      default: 3,
      min: 1,
      max: 50,
    },
    targetReps: {
      type: String,
      default: "10-12",
      trim: true,
      maxlength: 40,
    },
    images: {
      type: [exerciseImageSchema],
      default: [],
      validate: {
        validator: (arr: IExerciseImage[]) => arr.length <= 5,
        message: "Maximum 5 images allowed per exercise",
      },
    },
    color: {
      type: String,
      default: "#10b981",
      trim: true,
    },
  },
  { timestamps: true }
);

exerciseSchema.index({ userId: 1, muscleGroup: 1 });

export const Exercise = mongoose.model<IExercise>("Exercise", exerciseSchema);
