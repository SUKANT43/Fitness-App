import mongoose, { Schema, type Document, type Types } from "mongoose";

export type AttendanceStatus = "present" | "absent" | "rest";

export interface IDailyLogPhoto {
  url: string;
  publicId: string;
  addedAt: Date;
}

export interface IDailyLog extends Document {
  userId: Types.ObjectId;
  challengeId: Types.ObjectId;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  workoutKind: string;
  muscleGroups: string[];
  exerciseIds: Types.ObjectId[];
  weight: number | null;
  photos: IDailyLogPhoto[];
  note: string;
  createdAt: Date;
  updatedAt: Date;
}

const dailyLogPhotoSchema = new Schema<IDailyLogPhoto>(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: "" },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const dailyLogSchema = new Schema<IDailyLog>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    challengeId: {
      type: Schema.Types.ObjectId,
      ref: "Challenge",
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["present", "absent", "rest"],
      required: true,
    },
    workoutKind: {
      type: String,
      default: "",
      trim: true,
      maxlength: 50,
    },
    muscleGroups: {
      type: [String],
      default: [],
    },
    exerciseIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "Exercise",
      },
    ],
    weight: {
      type: Number,
      default: null,
      min: 1,
      max: 500,
    },
    photos: {
      type: [dailyLogPhotoSchema],
      default: [],
      validate: {
        validator: (arr: IDailyLogPhoto[]) => arr.length <= 4,
        message: "Maximum 4 photos allowed per daily log",
      },
    },
    note: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

dailyLogSchema.index({ challengeId: 1, date: 1 }, { unique: true });

export const DailyLog = mongoose.model<IDailyLog>("DailyLog", dailyLogSchema);
