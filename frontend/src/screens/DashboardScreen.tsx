import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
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
import { PhotoTimelinePlayer } from "../components/PhotoTimelinePlayer";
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
import { formatDateTime, formatShortDate, getTodayString } from "../utils/date";

const SELECTED_CHALLENGE_KEY = "pulsefit_home_selected_challenge_id";

export function DashboardScreen() {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [timelineIndex, setTimelineIndex] = useState(0);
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
      const [cList, eStats, foodRes, savedId] = await Promise.all([
        fetchChallenges(),
        fetchExerciseStats(),
        fetchFoodsByDate(getTodayString()),
        AsyncStorage.getItem(SELECTED_CHALLENGE_KEY),
      ]);
      setChallenges(cList);
      setExerciseStats(eStats);
      setFoodTotals(foodRes.totals);

      if (cList.length === 0) {
        setSelectedChallengeId("");
      } else if (savedId && cList.some((c) => c.id === savedId)) {
        setSelectedChallengeId(savedId);
      } else {
        setSelectedChallengeId(cList[0].id);
      }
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

  const handleSelectChallenge = (id: string) => {
    setSelectedChallengeId(id);
    setPickerOpen(false);
    void AsyncStorage.setItem(SELECTED_CHALLENGE_KEY, id);
  };

  const activeChallenge = useMemo(
    () =>
      challenges.find((c) => c.id === selectedChallengeId) ?? challenges[0] ?? null,
    [challenges, selectedChallengeId]
  );

  const firstName = user?.name?.split(" ")[0] || "Athlete";
  const unit = user?.weightUnit || "kg";

  const totals = activeChallenge
    ? {
        present: activeChallenge.stats.presentCount,
        absent: activeChallenge.stats.absentCount,
        rest: activeChallenge.stats.restCount,
      }
    : { present: 0, absent: 0, rest: 0 };

  const gallery = activeChallenge?.stats.photoGallery || [];
  const latestPhoto = gallery.length > 0 ? gallery[gallery.length - 1] : null;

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
            {/* Challenge Selector Combo Box */}
            {challenges.length > 0 ? (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setPickerOpen(true)}
                className="flex-row items-center justify-between rounded-2xl border px-4 py-3"
                style={{ backgroundColor: colors.surface, borderColor: colors.border }}
              >
                <View className="flex-1 flex-row items-center gap-2.5 pr-2">
                  <View
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: activeChallenge?.color || "#10b981" }}
                  />
                  <View className="flex-1">
                    <Text
                      className="text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: colors.textSubtle }}
                    >
                      Active Challenge
                    </Text>
                    <Text
                      className="text-sm font-bold"
                      style={{ color: colors.text }}
                      numberOfLines={1}
                    >
                      {activeChallenge?.name}
                    </Text>
                  </View>
                </View>
                <View className="flex-row items-center gap-1.5">
                  {challenges.length > 1 ? (
                    <Text className="text-[11px] font-semibold" style={{ color: colors.textMuted }}>
                      {challenges.length}
                    </Text>
                  ) : null}
                  <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
                </View>
              </TouchableOpacity>
            ) : null}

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

            {/* Challenge Photo Timeline Player Card (below challenge progress) */}
            {activeChallenge ? (
              <Card className="gap-3">
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-2">
                    <Text className="text-base font-bold" style={{ color: colors.text }}>
                      Progress Timeline Player
                    </Text>
                    <Text className="mt-0.5 text-xs" style={{ color: colors.textMuted }}>
                      {gallery.length > 0
                        ? `${gallery.length} ${gallery.length === 1 ? "photo" : "photos"} • Play 0.1× to 10×`
                        : "Add photos in daily logs to play transformation"}
                    </Text>
                  </View>
                  {gallery.length > 0 ? (
                    <TouchableOpacity
                      onPress={() => {
                        setTimelineIndex(0);
                        setTimelineOpen(true);
                      }}
                      activeOpacity={0.85}
                      className="flex-row items-center gap-1.5 rounded-full bg-emerald-500 px-3.5 py-2"
                    >
                      <Ionicons name="play" size={14} color="#ffffff" />
                      <Text className="text-xs font-bold text-white">Play</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                {latestPhoto ? (
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => {
                      setTimelineIndex(0);
                      setTimelineOpen(true);
                    }}
                    className="flex-row items-center gap-3 rounded-2xl p-2"
                    style={{ backgroundColor: colors.surfaceAlt }}
                  >
                    <Image
                      source={{ uri: latestPhoto.photoUrl }}
                      className="h-16 w-16 rounded-xl"
                      resizeMode="cover"
                    />
                    <View className="flex-1">
                      <Text className="text-xs font-bold" style={{ color: colors.text }}>
                        Latest: {formatShortDate(latestPhoto.date)}
                        {latestPhoto.weight !== null ? ` • ${latestPhoto.weight} ${unit}` : ""}
                      </Text>
                      <Text className="mt-0.5 text-[11px]" style={{ color: colors.textMuted }}>
                        Added {formatDateTime(latestPhoto.addedAt)}
                      </Text>
                      <Text className="mt-1 text-[10px] font-semibold text-emerald-500">
                        Tap to open slideshow slider with zoom →
                      </Text>
                    </View>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() =>
                      navigation.navigate("ChallengeDetail", {
                        challengeId: activeChallenge.id,
                      })
                    }
                    className="flex-row items-center justify-center gap-2 rounded-2xl border border-dashed py-4"
                    style={{ borderColor: colors.border, backgroundColor: colors.surfaceAlt }}
                  >
                    <Ionicons name="film-outline" size={18} color={colors.textSubtle} />
                    <Text className="text-xs font-semibold" style={{ color: colors.textMuted }}>
                      Log a daily progress photo to unlock player
                    </Text>
                  </TouchableOpacity>
                )}
              </Card>
            ) : null}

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
                unit={unit}
              />
            ) : null}

            {/* Weight Chart */}
            {activeChallenge ? (
              <WeightChart
                title="Weight Progress"
                aimedWeight={activeChallenge.aimedWeight}
                startWeight={activeChallenge.startWeight}
                points={activeChallenge.stats.weightPoints}
                unit={unit}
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

      {/* Challenge Selector Combo Box Modal */}
      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setPickerOpen(false)}
          className="flex-1 justify-end bg-black/60 p-4"
        >
          <Card className="max-h-[70%] gap-3 p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-bold" style={{ color: colors.text }}>
                Select Challenge for Home
              </Text>
              <TouchableOpacity onPress={() => setPickerOpen(false)}>
                <Ionicons name="close-circle" size={24} color={colors.textSubtle} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ gap: 8 }}>
              {challenges.map((c) => {
                const selected = c.id === activeChallenge?.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    activeOpacity={0.85}
                    onPress={() => handleSelectChallenge(c.id)}
                    className="flex-row items-center justify-between rounded-2xl border p-3.5"
                    style={{
                      backgroundColor: selected ? "#10b98118" : colors.surfaceAlt,
                      borderColor: selected ? "#10b981" : colors.border,
                    }}
                  >
                    <View className="flex-1 flex-row items-center gap-3 pr-2">
                      <View
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: c.color || "#10b981" }}
                      />
                      <View className="flex-1">
                        <Text
                          className="text-sm font-bold"
                          style={{ color: colors.text }}
                          numberOfLines={1}
                        >
                          {c.name}
                        </Text>
                        <Text className="text-[11px]" style={{ color: colors.textMuted }}>
                          {formatShortDate(c.startDate)} → {formatShortDate(c.endDate)} •{" "}
                          {c.stats.completionPercent}% • {c.stats.photoGallery.length} photos
                        </Text>
                      </View>
                    </View>
                    {selected ? (
                      <Ionicons name="checkmark-circle" size={22} color="#10b981" />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Card>
        </TouchableOpacity>
      </Modal>

      {/* Home Challenge Timeline Player */}
      {activeChallenge ? (
        <PhotoTimelinePlayer
          visible={timelineOpen}
          challengeId={activeChallenge.id}
          challengeStartDate={activeChallenge.startDate}
          challengeEndDate={activeChallenge.endDate}
          items={gallery}
          initialIndex={timelineIndex}
          challengeName={activeChallenge.name}
          unit={unit}
          onClose={() => setTimelineOpen(false)}
        />
      ) : null}
    </SafeAreaView>
  );
}
