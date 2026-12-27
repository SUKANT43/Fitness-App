import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { ExerciseBreakdownChart } from "../components/ExerciseBreakdownChart";
import { ImageViewerModal } from "../components/ImageViewerModal";
import { ScreenHeader } from "../components/ScreenHeader";
import { useTheme } from "../context/ThemeContext";
import type { MainStackParamList } from "../navigation/types";
import { getApiErrorMessage } from "../services/api";
import {
  deleteExercise,
  fetchExercises,
  fetchExerciseStats,
} from "../services/exercise.service";
import type { Exercise, ExerciseStats } from "../types";

export function ExercisesScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [stats, setStats] = useState<ExerciseStats | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [viewer, setViewer] = useState<{
    images: string[];
    index: number;
    title: string;
  } | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [list, eStats] = await Promise.all([
        fetchExercises(),
        fetchExerciseStats(),
      ]);
      setExercises(list);
      setStats(eStats);
    } catch (err) {
      Alert.alert("Error", getApiErrorMessage(err));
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

  const groupedExercises = useMemo(() => {
    const filtered = selectedGroup
      ? exercises.filter(
          (ex) => ex.muscleGroup.toLowerCase() === selectedGroup.toLowerCase()
        )
      : exercises;

    const map = new Map<string, { color: string; items: Exercise[] }>();
    for (const ex of filtered) {
      const existing = map.get(ex.muscleGroup);
      if (existing) {
        existing.items.push(ex);
      } else {
        map.set(ex.muscleGroup, { color: ex.color || "#10b981", items: [ex] });
      }
    }
    return Array.from(map.entries()).map(([group, data]) => ({
      group,
      color: data.color,
      items: data.items,
    }));
  }, [exercises, selectedGroup]);

  const handleDelete = (exercise: Exercise) => {
    Alert.alert("Delete Exercise", `Remove "${exercise.name}" and its images?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteExercise(exercise.id);
            await loadData(false);
          } catch (err) {
            Alert.alert("Delete failed", getApiErrorMessage(err));
          }
        },
      },
    ]);
  };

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
          title="Exercises"
          subtitle="Grouped by type • Up to 5 photos each"
          rightSlot={
            <TouchableOpacity
              onPress={() => navigation.navigate("ExerciseForm")}
              activeOpacity={0.85}
              className="h-10 flex-row items-center gap-1 rounded-full bg-emerald-500 px-3.5"
            >
              <Ionicons name="add" size={18} color="#ffffff" />
              <Text className="text-xs font-bold text-white">Add</Text>
            </TouchableOpacity>
          }
        />

        <ExerciseBreakdownChart
          title="Exercise Type Chart"
          subtitle="Chest, Biceps, Triceps, Shoulder, Forearms, Core, Lat..."
          items={stats?.byMuscleGroup || []}
          activeLabel={selectedGroup}
          onSelectLabel={(label) => setSelectedGroup(label)}
        />

        {/* Group-by Filter Chips built from created exercises */}
        {stats && stats.byMuscleGroup.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            <TouchableOpacity
              onPress={() => setSelectedGroup("")}
              className="rounded-full border px-3.5 py-2"
              style={{
                backgroundColor: !selectedGroup ? "#10b981" : colors.surface,
                borderColor: !selectedGroup ? "#10b981" : colors.border,
              }}
            >
              <Text
                className="text-xs font-bold"
                style={{ color: !selectedGroup ? "#ffffff" : colors.textMuted }}
              >
                All Groups ({stats.total})
              </Text>
            </TouchableOpacity>
            {stats.byMuscleGroup.map((g) => {
              const active = selectedGroup.toLowerCase() === g.label.toLowerCase();
              return (
                <TouchableOpacity
                  key={g.label}
                  onPress={() => setSelectedGroup(active ? "" : g.label)}
                  className="flex-row items-center gap-1.5 rounded-full border px-3.5 py-2"
                  style={{
                    backgroundColor: active ? g.color : colors.surface,
                    borderColor: active ? g.color : colors.border,
                  }}
                >
                  <View
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: active ? "#ffffff" : g.color }}
                  />
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: active ? "#ffffff" : colors.text }}
                  >
                    {g.label} ({g.count})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}

        {loading ? (
          <View className="items-center py-10">
            <ActivityIndicator color="#10b981" size="large" />
          </View>
        ) : groupedExercises.length === 0 ? (
          <Card className="items-center gap-3 py-8">
            <Ionicons name="barbell-outline" size={34} color={colors.textSubtle} />
            <Text className="text-base font-bold" style={{ color: colors.text }}>
              {selectedGroup ? `No ${selectedGroup} exercises yet` : "Build your exercise library"}
            </Text>
            <Text className="px-4 text-center text-xs" style={{ color: colors.textMuted }}>
              Add exercises for Chest, Biceps, Triceps, Shoulder, Forearms, Core, Lat or Abs with up to 5 photos each.
            </Text>
            <Button
              title="Add Exercise"
              icon="add-circle-outline"
              onPress={() => navigation.navigate("ExerciseForm")}
            />
          </Card>
        ) : (
          <View className="gap-5">
            {groupedExercises.map(({ group, color, items }) => (
              <View key={group} className="gap-2.5">
                <View className="flex-row items-center justify-between px-1">
                  <View className="flex-row items-center gap-2">
                    <View className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
                    <Text className="text-base font-extrabold" style={{ color: colors.text }}>
                      {group}
                    </Text>
                  </View>
                  <Text className="text-xs font-semibold" style={{ color: colors.textMuted }}>
                    {items.length} {items.length === 1 ? "exercise" : "exercises"}
                  </Text>
                </View>

                {items.map((ex) => (
                  <Card key={ex.id} className="gap-3">
                    <View className="flex-row items-start justify-between gap-2">
                      <View className="flex-1">
                        <View className="flex-row flex-wrap items-center gap-2">
                          <View
                            className="rounded-full px-2.5 py-0.5"
                            style={{ backgroundColor: colors.surfaceAlt }}
                          >
                            <Text
                              className="text-[11px] font-semibold"
                              style={{ color: colors.accent }}
                            >
                              {ex.workoutKind}
                            </Text>
                          </View>
                          <Text className="text-[11px]" style={{ color: colors.textMuted }}>
                            {ex.targetSets} sets × {ex.targetReps} reps
                          </Text>
                        </View>
                        <Text className="mt-1 text-lg font-bold" style={{ color: colors.text }}>
                          {ex.name}
                        </Text>
                      </View>

                      <View className="flex-row gap-1.5">
                        <TouchableOpacity
                          onPress={() => navigation.navigate("ExerciseForm", { exercise: ex })}
                          className="h-9 w-9 items-center justify-center rounded-full"
                          style={{ backgroundColor: colors.surfaceAlt }}
                        >
                          <Ionicons name="create-outline" size={17} color={colors.text} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleDelete(ex)}
                          className="h-9 w-9 items-center justify-center rounded-full bg-rose-500/15"
                        >
                          <Ionicons name="trash-outline" size={17} color="#f43f5e" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {ex.description ? (
                      <Text className="text-xs leading-5" style={{ color: colors.textMuted }}>
                        {ex.description}
                      </Text>
                    ) : null}

                    {ex.images && ex.images.length > 0 ? (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{ gap: 8 }}
                      >
                        {ex.images.map((url, idx) => (
                          <TouchableOpacity
                            key={`${ex.id}-${idx}`}
                            activeOpacity={0.9}
                            onPress={() =>
                              setViewer({
                                images: ex.images,
                                index: idx,
                                title: ex.name,
                              })
                            }
                            className="relative"
                          >
                            <Image
                              source={{ uri: url }}
                              className="h-28 w-28 rounded-2xl"
                              resizeMode="cover"
                            />
                            <View className="absolute bottom-1.5 left-1.5 rounded-full bg-black/65 px-2 py-0.5">
                              <Text className="text-[10px] font-bold text-white">
                                {idx + 1}/{ex.images.length}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    ) : null}
                  </Card>
                ))}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <ImageViewerModal
        visible={Boolean(viewer)}
        images={viewer?.images || []}
        initialIndex={viewer?.index || 0}
        title={viewer?.title}
        onClose={() => setViewer(null)}
      />
    </SafeAreaView>
  );
}
