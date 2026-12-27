export const MUSCLE_GROUPS = [
  { label: "Chest", color: "#ef4444", icon: "body-outline" as const },
  { label: "Biceps", color: "#f97316", icon: "barbell-outline" as const },
  { label: "Triceps", color: "#eab308", icon: "flash-outline" as const },
  { label: "Shoulder", color: "#06b6d4", icon: "expand-outline" as const },
  { label: "Forearms", color: "#8b5cf6", icon: "hand-left-outline" as const },
  { label: "Core", color: "#ec4899", icon: "flame-outline" as const },
  { label: "Lat", color: "#10b981", icon: "shield-outline" as const },
  { label: "Abs", color: "#f43f5e", icon: "grid-outline" as const },
  { label: "Back", color: "#14b8a6", icon: "layers-outline" as const },
  { label: "Legs", color: "#6366f1", icon: "walk-outline" as const },
  { label: "Cardio", color: "#0ea5e9", icon: "heart-outline" as const },
] as const;

export const WORKOUT_KINDS = [
  "Strength",
  "Hypertrophy",
  "Cardio",
  "HIIT",
  "Bodyweight",
  "Powerlifting",
  "Mobility",
  "Endurance",
] as const;

export const MEAL_TYPES = [
  { key: "breakfast" as const, label: "Breakfast", icon: "sunny-outline" as const, color: "#f59e0b" },
  { key: "lunch" as const, label: "Lunch", icon: "restaurant-outline" as const, color: "#10b981" },
  { key: "dinner" as const, label: "Dinner", icon: "moon-outline" as const, color: "#6366f1" },
  { key: "snack" as const, label: "Snack", icon: "nutrition-outline" as const, color: "#ec4899" },
] as const;

export const CHALLENGE_COLORS = [
  "#10b981",
  "#6366f1",
  "#f97316",
  "#ec4899",
  "#06b6d4",
  "#eab308",
] as const;

export const STATUS_META = {
  present: {
    label: "Present",
    color: "#10b981",
    bgLight: "#ecfdf5",
    bgDark: "#064e3b",
    textLight: "#047857",
    textDark: "#6ee7b7",
    icon: "checkmark-circle" as const,
  },
  absent: {
    label: "Absent",
    color: "#f43f5e",
    bgLight: "#fff1f2",
    bgDark: "#4c0519",
    textLight: "#be123c",
    textDark: "#fda4af",
    icon: "close-circle" as const,
  },
  rest: {
    label: "Rest",
    color: "#f59e0b",
    bgLight: "#fffbeb",
    bgDark: "#451a03",
    textLight: "#b45309",
    textDark: "#fcd34d",
    icon: "moon" as const,
  },
} as const;

export function getMuscleGroupColor(muscleGroup: string): string {
  const match = MUSCLE_GROUPS.find(
    (g) => g.label.toLowerCase() === muscleGroup.toLowerCase()
  );
  return match?.color ?? "#10b981";
}
