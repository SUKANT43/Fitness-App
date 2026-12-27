export type WeightUnit = "kg" | "lbs";

export type AttendanceStatus = "present" | "absent" | "rest";

export type ThemeMode = "light" | "dark";

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export type FoodUnit = "g" | "ml";

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  fitnessGoal: string;
  weightUnit: WeightUnit;
  dailyCalorieGoal: number;
  dailyProteinGoal: number;
  dailyFiberGoal: number;
  createdAt?: string;
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: string;
  workoutKind: string;
  description: string;
  targetSets: number;
  targetReps: string;
  images: string[];
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExerciseStats {
  total: number;
  byMuscleGroup: { label: string; count: number; color: string }[];
  byWorkoutKind: { label: string; count: number }[];
}

export interface WeightPoint {
  date: string;
  weight: number;
  aimedWeight: number;
  status: AttendanceStatus;
}

export interface PhotoGalleryItem {
  id: string;
  date: string;
  photoUrl: string;
  addedAt: string;
  status: AttendanceStatus;
  weight: number | null;
  workoutKind: string;
  note: string;
}

export interface ChallengeStats {
  totalDays: number;
  loggedDays: number;
  presentCount: number;
  absentCount: number;
  restCount: number;
  currentStreak: number;
  completionPercent: number;
  latestWeight: number | null;
  weightDeltaToGoal: number | null;
  weightPoints: WeightPoint[];
  photoGallery: PhotoGalleryItem[];
}

export interface Challenge {
  id: string;
  name: string;
  description: string;
  workoutKind: string;
  startDate: string;
  endDate: string;
  startWeight: number | null;
  aimedWeight: number;
  exerciseIds: string[];
  color: string;
  createdAt: string;
  updatedAt: string;
  stats: ChallengeStats;
}

export interface DailyLogPhotoItem {
  url: string;
  addedAt: string;
}

export interface DailyLog {
  id: string;
  challengeId: string;
  date: string;
  status: AttendanceStatus;
  workoutKind: string;
  muscleGroups: string[];
  exerciseIds: string[];
  weight: number | null;
  photos: string[];
  photoItems?: DailyLogPhotoItem[];
  videos?: string[];
  videoItems?: DailyLogPhotoItem[];
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface FoodIngredient {
  name: string;
  quantity: string;
  calories: number;
}

export interface FoodLog {
  id: string;
  date: string;
  name: string;
  mealType: MealType;
  quantity: number;
  unit: FoodUnit;
  calories: number;
  protein: number;
  fiber: number;
  ingredients: FoodIngredient[];
  images: string[];
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedRecipe {
  id: string;
  name: string;
  mealType: MealType;
  quantity: number;
  unit: FoodUnit;
  calories: number;
  protein: number;
  fiber: number;
  ingredients: FoodIngredient[];
  images: string[];
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface FoodTotals {
  calories: number;
  protein: number;
  fiber: number;
  count: number;
}

export interface PickedImage {
  uri: string;
  name: string;
  type: string;
}
