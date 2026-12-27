import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { ChallengeCompletionChart } from "../components/ChallengeCompletionChart";
import { ExerciseBreakdownChart } from "../components/ExerciseBreakdownChart";
import { ScreenHeader } from "../components/ScreenHeader";
import { WeightChart } from "../components/WeightChart";
import { STATUS_META } from "../constants/fitness";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import type { MainStackParamList } from "../navigation/types";
import { fetchChallenges } from "../services/challenge.service";
import { fetchExerciseStats } from "../services/exercise.service";
import { fetchFoodsByDate } from "../services/food.service";
import type { Challenge, ExerciseStats, FoodTotals } from "../types";
import { formatShortDate, getTodayString } from "../utils/date";

export function DashboardScreen() {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [exerciseStats, setExerciseStats] = useState<ExerciseStats | null>(null);
  const [foodTotals, setFoodTotals] = useState<FoodTotals>({
    calories: 0,
    protein: 0,
    fiber: 0,
    count: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [cList, eStats, foodRes] = await Promise.all([
        fetchChallenges(),
        fetchExerciseStats(),
        fetchFoodsByDate(getTodayString()),
      ]);
      setChallenges(cList);
      setExerciseStats(eStats);
      setFoodTotals(foodRes.totals);
    } catch {
      // keep existing UI state cleanly
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData(false);
    }, [loadData])
  );

  const activeChallenge = challenges[0] ?? null;
  const firstName = user?.name?.split(" ")[0] || "Athlete";

  const totals = challenges.reduce(
    (acc, c) => ({
      present: acc.present + c.stats.presentCount,
      absent: acc.absent + c.stats.absentCount,
      rest: acc.rest + c.stats.restCount,
    }),
    { present: 0, absent: 0, rest: 0 }
  );

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.bg }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 32, gap: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor="#10b981"
          />
        }
      >
        <ScreenHeader
          title={`Hi, ${firstName}`}
          subtitle={user?.fitnessGoal || "Let's crush today's workout"}
          showThemeToggle
        />

        {loading ? (
          <View className="items-center py-12">
            <ActivityIndicator color="#10b981" size="large" />
          </View>
        ) : (
          <>
            {/* Active Challenge Hero Card */}
            {activeChallenge ? (
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() =>
                  navigation.navigate("ChallengeDetail", {
                    challengeId: activeChallenge.id,
                  })
                }
                style={{ borderRadius: 24, overflow: "hidden" }}
              >
                <LinearGradient
                  colors={["#10b981", "#0f766e", "#4f46e5"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ borderRadius: 24, padding: 20 }}
                >
                  <View className="flex-row items-center justify-between">
                    <View className="rounded-full bg-white/20 px-3 py-1">
                      <Text className="text-[11px] font-bold uppercase text-white">
                        {activeChallenge.workoutKind || "Challenge"}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-1 rounded-full bg-white/20 px-3 py-1">
                      <Ionicons name="flame" size={13} color="#fde047" />
                      <Text className="text-xs font-bold text-white">
                        {activeChallenge.stats.currentStreak} day streak
                      </Text>
                    </View>
                  </View>

                  <Text className="mt-3 text-2xl font-extrabold text-white">
                    {activeChallenge.name}
                  </Text>
                  <Text className="mt-0.5 text-xs text-white/80">
                    {formatShortDate(activeChallenge.startDate)} →{" "}
                    {formatShortDate(activeChallenge.endDate)} •{" "}
                    {activeChallenge.stats.loggedDays}/{activeChallenge.stats.totalDays} days logged
                  </Text>

                  <View className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/25">
                    <View
                      className="h-full rounded-full bg-white"
                      style={{ width: `${Math.min(100, activeChallenge.stats.completionPercent)}%` }}
                    />
                  </View>

                  <View className="mt-3 flex-row items-center justify-between">
                    <Text className="text-xs font-semibold text-white/90">
                      {activeChallenge.stats.completionPercent}% complete
                    </Text>
                    <View className="flex-row items-center gap-1">
                      <Text className="text-xs font-bold text-white">Open check-in</Text>
                      <Ionicons name="arrow-forward" size={14} color="#ffffff" />
                    </View>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            ) : (
              <Card className="items-center gap-3 py-7">
                <View className="h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15">
                  <Ionicons name="calendar-outline" size={28} color="#10b981" />
                </View>
                <Text className="text-lg font-bold" style={{ color: colors.text }}>
                  Start Your First Challenge
                </Text>
                <Text
                  className="px-4 text-center text-xs"
                  style={{ color: colors.textMuted }}
                >
                  Pick a date range on the calendar, set your aimed weight, and track daily Present / Absent / Rest check-ins with photos.
                </Text>
                <Button
                  title="Create Challenge"
                  icon="add-circle-outline"
                  onPress={() => navigation.navigate("CreateChallenge")}
                />
              </Card>
            )}

            {/* Attendance Quick Stats */}
            <View className="flex-row gap-2.5">
              {(["present", "absent", "rest"] as const).map((status) => {
                const meta = STATUS_META[status];
                return (
                  <View
                    key={status}
                    className="flex-1 rounded-3xl border p-3.5"
                    style={{
                      backgroundColor: isDark ? meta.bgDark : meta.bgLight,
                      borderColor: meta.color + "55",
                    }}
                  >
                    <Ionicons name={meta.icon} size={20} color={meta.color} />
                    <Text
                      className="mt-2 text-2xl font-extrabold"
                      style={{ color: isDark ? meta.textDark : meta.textLight }}
                    >
                      {totals[status]}
                    </Text>
                    <Text
                      className="text-xs font-semibold"
                      style={{ color: isDark ? meta.textDark : meta.textLight }}
                    >
                      {meta.label}
                    </Text>
                  </View>
                );
              })}
            </View>

            {/* Today's Nutrition Macros */}
            <Card className="gap-3">
              <View className="flex-row items-center justify-between">
                <Text className="text-base font-bold" style={{ color: colors.text }}>
                  Today's Nutrition
                </Text>
                <Text className="text-xs font-semibold" style={{ color: colors.textMuted }}>
                  {foodTotals.count} {foodTotals.count === 1 ? "item" : "items"}
                </Text>
              </View>
              <View className="flex-row gap-2.5">
                <View className="flex-1 rounded-2xl p-3" style={{ backgroundColor: colors.surfaceAlt }}>
                  <Text className="text-[11px]" style={{ color: colors.textMuted }}>Calories</Text>
                  <Text className="mt-0.5 text-lg font-extrabold" style={{ color: "#f59e0b" }}>
                    {foodTotals.calories}
                  </Text>
                  <Text className="text-[10px]" style={{ color: colors.textSubtle }}>
                    / {user?.dailyCalorieGoal ?? 2200} kcal
                  </Text>
                </View>
                <View className="flex-1 rounded-2xl p-3" style={{ backgroundColor: colors.surfaceAlt }}>
                  <Text className="text-[11px]" style={{ color: colors.textMuted }}>Protein</Text>
                  <Text className="mt-0.5 text-lg font-extrabold" style={{ color: "#10b981" }}>
                    {foodTotals.protein}g
                  </Text>
                  <Text className="text-[10px]" style={{ color: colors.textSubtle }}>
                    / {user?.dailyProteinGoal ?? 120} g
                  </Text>
                </View>
                <View className="flex-1 rounded-2xl p-3" style={{ backgroundColor: colors.surfaceAlt }}>
                  <Text className="text-[11px]" style={{ color: colors.textMuted }}>Fiber</Text>
                  <Text className="mt-0.5 text-lg font-extrabold" style={{ color: "#6366f1" }}>
                    {foodTotals.fiber}g
                  </Text>
                  <Text className="text-[10px]" style={{ color: colors.textSubtle }}>
                    / {user?.dailyFiberGoal ?? 30} g
                  </Text>
                </View>
              </View>
            </Card>

            {/* Completion & Aimed Weight Chart */}
            {activeChallenge ? (
              <ChallengeCompletionChart
                stats={activeChallenge.stats}
                aimedWeight={activeChallenge.aimedWeight}
                startWeight={activeChallenge.startWeight}
                unit={user?.weightUnit || "kg"}
              />
            ) : null}

            {/* Weight Chart */}
            {activeChallenge ? (
              <WeightChart
                title="Weight Progress"
                aimedWeight={activeChallenge.aimedWeight}
                startWeight={activeChallenge.startWeight}
                points={activeChallenge.stats.weightPoints}
                unit={user?.weightUnit || "kg"}
              />
            ) : null}

            {/* Exercise Type Chart */}
            <ExerciseBreakdownChart
              title="Exercise Types Chart"
              subtitle="Chest, Biceps, Back, Legs & more"
              items={exerciseStats?.byMuscleGroup || []}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
