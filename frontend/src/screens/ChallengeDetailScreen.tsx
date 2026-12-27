import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { ChallengeCalendar } from "../components/ChallengeCalendar";
import { ChallengeCompletionChart } from "../components/ChallengeCompletionChart";
import { Input } from "../components/Input";
import { MultiImagePickerBox } from "../components/MultiImagePickerBox";
import { MultiVideoPickerBox } from "../components/MultiVideoPickerBox";
import { PhotoTimelinePlayer } from "../components/PhotoTimelinePlayer";
import { ScreenHeader } from "../components/ScreenHeader";
import { StatusSelector } from "../components/StatusSelector";
import { WeightChart } from "../components/WeightChart";
import { getMuscleGroupColor, STATUS_META } from "../constants/fitness";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import type { MainStackParamList } from "../navigation/types";
import { getApiErrorMessage } from "../services/api";
import {
  deleteChallenge,
  deleteDailyLog,
  fetchChallengeDetail,
  saveDailyLog,
} from "../services/challenge.service";
import { fetchExercises } from "../services/exercise.service";
import { fetchFoodsByDate } from "../services/food.service";
import type {
  AttendanceStatus,
  Challenge,
  DailyLog,
  Exercise,
  FoodLog,
  FoodTotals,
  PickedImage,
} from "../types";
import { formatDateTime, formatFullDate, formatShortDate, getTodayString } from "../utils/date";

type Props = NativeStackScreenProps<MainStackParamList, "ChallengeDetail">;

export function ChallengeDetailScreen({ navigation, route }: Props) {
  const { challengeId } = route.params;
  const { user } = useAuth();
  const { colors } = useTheme();
  const unit = user?.weightUnit || "kg";

  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Daily check-in form state
  const [selectedDate, setSelectedDate] = useState("");
  const [status, setStatus] = useState<AttendanceStatus>("present");
  const [workoutKind, setWorkoutKind] = useState("");
  const [selectedMuscleGroups, setSelectedMuscleGroups] = useState<string[]>([]);
  const [exerciseGroupFilters, setExerciseGroupFilters] = useState<string[]>([]);
  const [weight, setWeight] = useState("");
  const [note, setNote] = useState("");
  const [pickedExerciseIds, setPickedExerciseIds] = useState<string[]>([]);
  const [existingPhotoUrls, setExistingPhotoUrls] = useState<string[]>([]);
  const [newPhotos, setNewPhotos] = useState<PickedImage[]>([]);
  const [existingVideoUrls, setExistingVideoUrls] = useState<string[]>([]);
  const [newVideos, setNewVideos] = useState<PickedImage[]>([]);
  const [savingLog, setSavingLog] = useState(false);
  const [deletingLog, setDeletingLog] = useState(false);
  const [timelineVisible, setTimelineVisible] = useState(false);
  const [timelineIndex, setTimelineIndex] = useState(0);
  const [dayFoods, setDayFoods] = useState<FoodLog[]>([]);
  const [dayFoodTotals, setDayFoodTotals] = useState<FoodTotals>({
    calories: 0,
    protein: 0,
    fiber: 0,
    count: 0,
  });

  const loadDayNutrition = useCallback(async (date: string) => {
    if (!date) return;
    try {
      const res = await fetchFoodsByDate(date);
      setDayFoods(res.foods);
      setDayFoodTotals(res.totals);
    } catch {
      setDayFoods([]);
      setDayFoodTotals({ calories: 0, protein: 0, fiber: 0, count: 0 });
    }
  }, []);

  const existingLog = useMemo(
    () => logs.find((l) => l.date === selectedDate) ?? null,
    [logs, selectedDate]
  );

  // Group exercises dynamically based on user's created muscle groups
  const groupedExercises = useMemo(() => {
    const map = new Map<string, { color: string; items: Exercise[] }>();
    for (const ex of exercises) {
      const bucket = map.get(ex.muscleGroup);
      if (bucket) {
        bucket.items.push(ex);
      } else {
        map.set(ex.muscleGroup, { color: ex.color || getMuscleGroupColor(ex.muscleGroup), items: [ex] });
      }
    }
    return Array.from(map.entries()).map(([group, data]) => ({
      group,
      color: data.color,
      items: data.items,
    }));
  }, [exercises]);

  const visibleExerciseGroups = useMemo(() => {
    if (exerciseGroupFilters.length === 0) return groupedExercises;
    const activeSet = new Set(exerciseGroupFilters.map((g) => g.toLowerCase()));
    return groupedExercises.filter((g) => activeSet.has(g.group.toLowerCase()));
  }, [groupedExercises, exerciseGroupFilters]);

  const toggleExerciseGroupFilter = (group: string) => {
    setExerciseGroupFilters((prev) =>
      prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]
    );
  };

  const visibleExerciseIds = useMemo(
    () => visibleExerciseGroups.flatMap((g) => g.items.map((ex) => ex.id)),
    [visibleExerciseGroups]
  );

  const allVisibleSelected =
    visibleExerciseIds.length > 0 &&
    visibleExerciseIds.every((id) => pickedExerciseIds.includes(id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleExerciseIds);
      setPickedExerciseIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setPickedExerciseIds((prev) => Array.from(new Set([...prev, ...visibleExerciseIds])));
    }
  };

  const hydrateCheckInForm = useCallback(
    (date: string, logList: DailyLog[], fallbackKind: string) => {
      const existing = logList.find((l) => l.date === date);
      if (existing) {
        setStatus(existing.status);
        setWorkoutKind(existing.workoutKind || fallbackKind);
        setSelectedMuscleGroups(existing.muscleGroups || []);
        setWeight(existing.weight !== null ? String(existing.weight) : "");
        setNote(existing.note || "");
        setPickedExerciseIds(existing.exerciseIds || []);
        setExistingPhotoUrls(existing.photos || []);
        setExistingVideoUrls(existing.videos || []);
      } else {
        setStatus("present");
        setWorkoutKind(fallbackKind);
        setSelectedMuscleGroups([]);
        setWeight("");
        setNote("");
        setPickedExerciseIds([]);
        setExistingPhotoUrls([]);
        setExistingVideoUrls([]);
      }
      setNewPhotos([]);
      setNewVideos([]);
    },
    []
  );

  const loadDetail = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      try {
        const [detail, exList] = await Promise.all([
          fetchChallengeDetail(challengeId),
          fetchExercises(),
        ]);
        setChallenge(detail.challenge);
        setLogs(detail.logs);
        setExercises(exList);

        const today = getTodayString();
        const defaultDate =
          selectedDate &&
          selectedDate >= detail.challenge.startDate &&
          selectedDate <= detail.challenge.endDate
            ? selectedDate
            : today >= detail.challenge.startDate && today <= detail.challenge.endDate
            ? today
            : detail.challenge.startDate;

        setSelectedDate(defaultDate);
        hydrateCheckInForm(defaultDate, detail.logs, detail.challenge.workoutKind || "Strength");
        void loadDayNutrition(defaultDate);
      } catch (err) {
        Alert.alert("Error", getApiErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [challengeId, hydrateCheckInForm, selectedDate]
  );

  useEffect(() => {
    void loadDetail(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challengeId]);

  useFocusEffect(
    useCallback(() => {
      if (selectedDate) {
        void loadDayNutrition(selectedDate);
      }
    }, [selectedDate, loadDayNutrition])
  );

  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
    hydrateCheckInForm(date, logs, challenge?.workoutKind || "Strength");
    void loadDayNutrition(date);
  };

  const toggleMuscleGroup = (group: string) => {
    setSelectedMuscleGroups((prev) =>
      prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]
    );
  };

  const toggleExercise = (id: string) => {
    setPickedExerciseIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveLog = async () => {
    if (!challenge || !selectedDate) return;

    let parsedWeight: number | null = null;
    if (weight.trim()) {
      parsedWeight = Number(weight);
      if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
        Alert.alert("Invalid weight", "Enter a valid number for daily weight.");
        return;
      }
    }

    setSavingLog(true);
    try {
      await saveDailyLog(challenge.id, selectedDate, {
        status,
        workoutKind: workoutKind.trim(),
        muscleGroups: selectedMuscleGroups,
        exerciseIds: pickedExerciseIds,
        weight: parsedWeight,
        note: note.trim(),
        keepPhotoUrls: existingPhotoUrls,
        newPhotos,
        keepVideoUrls: existingVideoUrls,
        newVideos,
      });
      await loadDetail(false);
      Alert.alert("Saved!", `Check-in updated for ${formatShortDate(selectedDate)}.`);
    } catch (err) {
      Alert.alert("Save failed", getApiErrorMessage(err));
    } finally {
      setSavingLog(false);
    }
  };

  const handleDeleteLog = () => {
    if (!existingLog) return;
    Alert.alert(
      "Delete Daily Log",
      `Remove the log for ${formatShortDate(selectedDate)}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeletingLog(true);
            try {
              await deleteDailyLog(existingLog.id);
              await loadDetail(false);
            } catch (err) {
              Alert.alert("Delete failed", getApiErrorMessage(err));
            } finally {
              setDeletingLog(false);
            }
          },
        },
      ]
    );
  };

  const handleDeleteChallenge = () => {
    if (!challenge) return;
    Alert.alert(
      "Delete Challenge",
      `Delete "${challenge.name}" and all daily logs/photos?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteChallenge(challenge.id);
              navigation.goBack();
            } catch (err) {
              Alert.alert("Delete failed", getApiErrorMessage(err));
            }
          },
        },
      ]
    );
  };

  if (loading || !challenge) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center" style={{ backgroundColor: colors.bg }}>
        <ActivityIndicator color="#10b981" size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.bg }}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: 18, paddingBottom: 40, gap: 16 }}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadDetail(true)}
              tintColor="#10b981"
            />
          }
        >
          <ScreenHeader
            title={challenge.name}
            subtitle={`${formatShortDate(challenge.startDate)} → ${formatShortDate(
              challenge.endDate
            )} • ${challenge.stats.completionPercent}% done`}
            showBack
            onBack={() => navigation.goBack()}
            rightSlot={
              <TouchableOpacity
                onPress={handleDeleteChallenge}
                className="h-10 w-10 items-center justify-center rounded-full bg-rose-500/15"
              >
                <Ionicons name="trash-outline" size={18} color="#f43f5e" />
              </TouchableOpacity>
            }
          />

          {/* Completion & Aimed Weight Chart */}
          <ChallengeCompletionChart
            stats={challenge.stats}
            aimedWeight={challenge.aimedWeight}
            startWeight={challenge.startWeight}
            unit={unit}
          />

          {/* Weight Trend Line Chart */}
          <WeightChart
            title="Aimed vs Daily Weight"
            aimedWeight={challenge.aimedWeight}
            startWeight={challenge.startWeight}
            points={challenge.stats.weightPoints}
            unit={unit}
          />

          {/* Interactive Calendar */}
          <ChallengeCalendar
            startDate={challenge.startDate}
            endDate={challenge.endDate}
            logs={logs}
            selectedDate={selectedDate}
            onSelectDate={handleSelectDate}
          />

          {/* Daily Check-in Card (Full CRUD) */}
          <Card className="gap-4">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-base font-bold" style={{ color: colors.text }}>
                  {existingLog ? "Edit Daily Log" : "New Daily Log"}
                </Text>
                <Text className="text-xs font-medium" style={{ color: colors.accent }}>
                  {selectedDate ? formatFullDate(selectedDate) : ""}
                </Text>
              </View>
              {existingLog ? (
                <TouchableOpacity
                  onPress={handleDeleteLog}
                  disabled={deletingLog}
                  className="h-9 w-9 items-center justify-center rounded-full bg-rose-500/15"
                >
                  <Ionicons name="trash-outline" size={17} color="#f43f5e" />
                </TouchableOpacity>
              ) : (
                <Ionicons name="add-circle" size={24} color="#10b981" />
              )}
            </View>

            <View className="gap-1.5">
              <Text
                className="text-xs font-semibold uppercase tracking-wide"
                style={{ color: colors.textMuted }}
              >
                Attendance Status
              </Text>
              <StatusSelector value={status} onChange={setStatus} />
            </View>

            {/* Live Nutrition Summary for Selected Day */}
            <View
              className="gap-2.5 rounded-2xl border p-3.5"
              style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.border }}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-1.5">
                  <Ionicons name="nutrition" size={16} color="#10b981" />
                  <Text className="text-xs font-bold uppercase tracking-wide" style={{ color: colors.text }}>
                    Daily Nutrition ({dayFoodTotals.count})
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() =>
                    navigation.push("NutritionDetail", { date: selectedDate })
                  }
                  className="rounded-full px-2.5 py-1"
                  style={{ backgroundColor: "#10b98122" }}
                >
                  <Text className="text-[11px] font-bold text-emerald-500">
                    {dayFoodTotals.count > 0 ? "Edit in Nutrition" : "+ Log Food"}
                  </Text>
                </TouchableOpacity>
              </View>

              <View className="flex-row gap-2">
                <View
                  className="flex-1 items-center rounded-xl p-2"
                  style={{ backgroundColor: colors.surface }}
                >
                  <Text className="text-sm font-extrabold" style={{ color: "#f59e0b" }}>
                    {dayFoodTotals.calories}
                  </Text>
                  <Text className="text-[10px]" style={{ color: colors.textMuted }}>
                    / {user?.dailyCalorieGoal ?? 2200} kcal
                  </Text>
                </View>
                <View
                  className="flex-1 items-center rounded-xl p-2"
                  style={{ backgroundColor: colors.surface }}
                >
                  <Text className="text-sm font-extrabold" style={{ color: "#10b981" }}>
                    {dayFoodTotals.protein}g
                  </Text>
                  <Text className="text-[10px]" style={{ color: colors.textMuted }}>
                    / {user?.dailyProteinGoal ?? 120}g prot
                  </Text>
                </View>
                <View
                  className="flex-1 items-center rounded-xl p-2"
                  style={{ backgroundColor: colors.surface }}
                >
                  <Text className="text-sm font-extrabold" style={{ color: "#6366f1" }}>
                    {dayFoodTotals.fiber}g
                  </Text>
                  <Text className="text-[10px]" style={{ color: colors.textMuted }}>
                    / {user?.dailyFiberGoal ?? 30}g fiber
                  </Text>
                </View>
              </View>

              {dayFoods.length > 0 ? (
                <Text className="text-[11px]" style={{ color: colors.textMuted }} numberOfLines={2}>
                  Meals: {dayFoods.map((f) => `${f.name} (${f.calories} kcal)`).join(" • ")}
                </Text>
              ) : (
                <Text className="text-[11px]" style={{ color: colors.textSubtle }}>
                  No foods logged on {formatShortDate(selectedDate)} yet.
                </Text>
              )}
            </View>

            <Input
              label={`Today's Weight (${unit})`}
              icon="scale-outline"
              placeholder={`e.g. ${challenge.aimedWeight}`}
              keyboardType="decimal-pad"
              value={weight}
              onChangeText={setWeight}
            />

            {/* Muscle Group focus based on user's created exercises */}
            {groupedExercises.length > 0 ? (
              <View className="gap-2">
                <Text
                  className="text-xs font-semibold uppercase tracking-wide"
                  style={{ color: colors.textMuted }}
                >
                  Workout Focus (Chest, Abs, etc.)
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {groupedExercises.map((g) => {
                    const active = selectedMuscleGroups.includes(g.group);
                    return (
                      <TouchableOpacity
                        key={g.group}
                        onPress={() => toggleMuscleGroup(g.group)}
                        className="rounded-full border px-3 py-1.5"
                        style={{
                          backgroundColor: active ? g.color : colors.surfaceAlt,
                          borderColor: active ? g.color : colors.border,
                        }}
                      >
                        <Text
                          className="text-xs font-semibold"
                          style={{ color: active ? "#ffffff" : colors.text }}
                        >
                          {g.group}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {/* Grouped Exercises Done with Multi-Select Group Filter */}
            {groupedExercises.length > 0 ? (
              <View className="gap-2.5">
                <View className="flex-row items-center justify-between">
                  <Text
                    className="text-xs font-semibold uppercase tracking-wide"
                    style={{ color: colors.textMuted }}
                  >
                    Exercises Done ({pickedExerciseIds.length})
                  </Text>
                  <TouchableOpacity
                    onPress={toggleSelectAllVisible}
                    className="rounded-full px-2.5 py-1"
                    style={{ backgroundColor: colors.surfaceAlt }}
                  >
                    <Text className="text-[11px] font-bold" style={{ color: colors.accent }}>
                      {allVisibleSelected ? "Clear shown" : "Select all shown"}
                    </Text>
                  </TouchableOpacity>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6 }}
                >
                  <TouchableOpacity
                    onPress={() => setExerciseGroupFilters([])}
                    className="rounded-full border px-3 py-1"
                    style={{
                      backgroundColor:
                        exerciseGroupFilters.length === 0 ? "#10b981" : colors.surfaceAlt,
                      borderColor:
                        exerciseGroupFilters.length === 0 ? "#10b981" : colors.border,
                    }}
                  >
                    <Text
                      className="text-[11px] font-bold"
                      style={{
                        color: exerciseGroupFilters.length === 0 ? "#ffffff" : colors.textMuted,
                      }}
                    >
                      All
                    </Text>
                  </TouchableOpacity>
                  {groupedExercises.map((g) => {
                    const active = exerciseGroupFilters.includes(g.group);
                    return (
                      <TouchableOpacity
                        key={`filter-${g.group}`}
                        onPress={() => toggleExerciseGroupFilter(g.group)}
                        className="rounded-full border px-3 py-1"
                        style={{
                          backgroundColor: active ? g.color : colors.surfaceAlt,
                          borderColor: active ? g.color : colors.border,
                        }}
                      >
                        <Text
                          className="text-[11px] font-semibold"
                          style={{ color: active ? "#ffffff" : colors.text }}
                        >
                          {g.group}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <View className="gap-2.5">
                  {visibleExerciseGroups.map(({ group, color, items }) => (
                    <View
                      key={group}
                      className="gap-1.5 rounded-2xl border p-3"
                      style={{ borderColor: colors.border, backgroundColor: colors.surfaceAlt }}
                    >
                      <View className="flex-row items-center gap-1.5">
                        <View className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                        <Text className="text-xs font-bold" style={{ color: colors.text }}>
                          {group}
                        </Text>
                      </View>
                      <View className="flex-row flex-wrap gap-2">
                        {items.map((ex) => {
                          const selected = pickedExerciseIds.includes(ex.id);
                          return (
                            <TouchableOpacity
                              key={ex.id}
                              onPress={() => toggleExercise(ex.id)}
                              className="rounded-full border px-3 py-1.5"
                              style={{
                                backgroundColor: selected ? color : colors.surface,
                                borderColor: selected ? color : colors.border,
                              }}
                            >
                              <Text
                                className="text-xs font-semibold"
                                style={{ color: selected ? "#ffffff" : colors.text }}
                              >
                                {ex.name}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            <MultiImagePickerBox
              label="Daily Progress Photos (0 to 4)"
              maxImages={4}
              existingUrls={existingPhotoUrls}
              newImages={newPhotos}
              onRemoveExisting={(url) =>
                setExistingPhotoUrls((prev) => prev.filter((item) => item !== url))
              }
              onAddNew={(img) => setNewPhotos((prev) => [...prev, img])}
              onRemoveNew={(idx) =>
                setNewPhotos((prev) => prev.filter((_, i) => i !== idx))
              }
            />

            <MultiVideoPickerBox
              label="Daily Log Videos (0 to 2)"
              maxVideos={2}
              existingUrls={existingVideoUrls}
              newVideos={newVideos}
              onRemoveExisting={(url) =>
                setExistingVideoUrls((prev) => prev.filter((item) => item !== url))
              }
              onAddNew={(vid) => setNewVideos((prev) => [...prev, vid])}
              onRemoveNew={(idx) =>
                setNewVideos((prev) => prev.filter((_, i) => i !== idx))
              }
            />

            <Input
              label="Daily Note (optional)"
              placeholder="How did today's session feel?"
              multiline
              value={note}
              onChangeText={setNote}
            />

            <Button
              title={existingLog ? "Update Daily Log" : "Save Daily Log"}
              icon="save-outline"
              loading={savingLog}
              onPress={handleSaveLog}
            />
          </Card>

          {/* Daily Photo Timeline (Play / Pause / Slider by photo adding dateTime) */}
          {challenge.stats.photoGallery.length > 0 ? (
            <Card className="gap-3">
              <View className="flex-row items-center justify-between">
                <View>
                  <Text className="text-base font-bold" style={{ color: colors.text }}>
                    Daily Progress Photos ({challenge.stats.photoGallery.length})
                  </Text>
                  <Text className="text-[11px]" style={{ color: colors.textMuted }}>
                    Tap any photo or Play for transformation slider
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setTimelineIndex(0);
                    setTimelineVisible(true);
                  }}
                  activeOpacity={0.85}
                  className="flex-row items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1.5"
                >
                  <Ionicons name="play" size={13} color="#ffffff" />
                  <Text className="text-xs font-bold text-white">Play</Text>
                </TouchableOpacity>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12 }}
              >
                {challenge.stats.photoGallery.map((item, idx) => (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.85}
                    onPress={() => {
                      setTimelineIndex(idx);
                      setTimelineVisible(true);
                    }}
                    className="w-32 gap-1.5"
                  >
                    <Image
                      source={{ uri: item.photoUrl }}
                      className="h-36 w-32 rounded-2xl"
                      resizeMode="cover"
                    />
                    <View className="flex-row items-center justify-between">
                      <Text className="text-xs font-bold" style={{ color: colors.text }}>
                        {formatShortDate(item.date)}
                      </Text>
                      {item.weight !== null ? (
                        <Text className="text-[11px] font-semibold" style={{ color: colors.primary }}>
                          {item.weight} {unit}
                        </Text>
                      ) : null}
                    </View>
                    <Text className="text-[10px]" style={{ color: colors.textMuted }} numberOfLines={1}>
                      {STATUS_META[item.status].label}
                    </Text>
                    <Text className="text-[9px]" style={{ color: colors.textSubtle }} numberOfLines={1}>
                      {formatDateTime(item.addedAt)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </Card>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      <PhotoTimelinePlayer
        visible={timelineVisible}
        challengeId={challenge.id}
        challengeStartDate={challenge.startDate}
        challengeEndDate={challenge.endDate}
        items={challenge.stats.photoGallery}
        initialIndex={timelineIndex}
        challengeName={challenge.name}
        unit={unit}
        onClose={() => setTimelineVisible(false)}
      />
    </SafeAreaView>
  );
}
