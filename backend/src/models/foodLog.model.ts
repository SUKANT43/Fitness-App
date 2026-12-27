import mongoose, { Schema, type Document, type Types } from "mongoose";

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export type FoodUnit = "g" | "ml";

export interface IFoodIngredient {
  name: string;
  quantity: string;
  calories: number;
}

export interface IFoodImage {
  url: string;
  publicId: string;
}

export interface IFoodLog extends Document {
  userId: Types.ObjectId;
  date: string; // YYYY-MM-DD
  name: string;
  mealType: MealType;
  quantity: number;
  unit: FoodUnit;
  calories: number;
  protein: number;
  fiber: number;
  ingredients: IFoodIngredient[];
  images: IFoodImage[];
  note: string;
  createdAt: Date;
  updatedAt: Date;
}

const ingredientSchema = new Schema<IFoodIngredient>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    quantity: { type: String, default: "", trim: true, maxlength: 40 },
    calories: { type: Number, default: 0, min: 0, max: 10000 },
  },
  { _id: false }
);

const foodImageSchema = new Schema<IFoodImage>(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: "" },
  },
  { _id: false }
);

const foodLogSchema = new Schema<IFoodLog>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    mealType: {
      type: String,
      enum: ["breakfast", "lunch", "dinner", "snack"],
      default: "lunch",
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      max: 10000,
    },
    unit: {
      type: String,
      enum: ["g", "ml"],
      default: "g",
    },
    calories: {
      type: Number,
      required: true,
      min: 0,
      max: 10000,
    },
    protein: {
      type: Number,
      required: true,
      min: 0,
      max: 1000,
    },
    fiber: {
      type: Number,
      required: true,
      min: 0,
      max: 500,
    },
    ingredients: {
      type: [ingredientSchema],
      default: [],
    },
    images: {
      type: [foodImageSchema],
      default: [],
      validate: {
        validator: (arr: IFoodImage[]) => arr.length <= 4,
        message: "Maximum 4 recipe images allowed per food log",
      },
    },
    note: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },
  },
  { timestamps: true }
);

foodLogSchema.index({ userId: 1, date: -1 });

export const FoodLog = mongoose.model<IFoodLog>("FoodLog", foodLogSchema);
