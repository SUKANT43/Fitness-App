import type { Exercise } from "../types";

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Exercises: undefined;
  Challenges: undefined;
  Nutrition: { date?: string } | undefined;
  Profile: undefined;
};

export type MainStackParamList = {
  Tabs: undefined;
  ExerciseForm: { exercise?: Exercise } | undefined;
  CreateChallenge: undefined;
  ChallengeDetail: { challengeId: string };
  NutritionDetail: { date?: string } | undefined;
};
