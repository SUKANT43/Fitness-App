import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/Button";
import { CalendarRangePicker } from "../components/CalendarRangePicker";
import { Card } from "../components/Card";
import { Input } from "../components/Input";
import { ScreenHeader } from "../components/ScreenHeader";
import { WorkoutKindPicker } from "../components/WorkoutKindPicker";
import { CHALLENGE_COLORS } from "../constants/fitness";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import type { MainStackParamList } from "../navigation/types";
import { getApiErrorMessage } from "../services/api";
import { createChallenge } from "../services/challenge.service";
import { fetchExercises } from "../services/exercise.service";
import type { Exercise } from "../types";
import { addDays, getTodayString } from "../utils/date";

type Props = NativeStackScreenProps<MainStackParamList, "CreateChallenge">;

export function CreateChallengeScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const unit = user?.weightUnit || "kg";
  const today = getTodayString();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [workoutKind, setWorkoutKind] = useState("Strength");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(addDays(today, 29));
  const [startWeight, setStartWeight] = useState("");
  const [aimedWeight, setAimedWeight] = useState("");
  const [color, setColor] = useState<string>(CHALLENGE_COLORS[0]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selectedExerciseIds, setSelectedExerciseIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetchExercises()
      .then(setExercises)
      .catch(() => {});
  }, []);

  const toggleExercise = (id: string) => {
    setSelectedExerciseIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert("Missing name", "Give your challenge a name.");
      return;
    }
    if (!startDate || !endDate) {
      Alert.alert("Pick dates", "Select both a start date and an end date on the calendar.");
      return;
    }
    const targetNum = Number(aimedWeight);
    if (!aimedWeight.trim() || !Number.isFinite(targetNum) || targetNum <= 0) {
      Alert.alert("Invalid aimed weight", "Enter a valid target weight.");
      return;
    }
    const startNum = startWeight.trim() ? Number(startWeight) : null;
    if (startNum !== null && (!Number.isFinite(startNum) || startNum <= 0)) {
      Alert.alert("Invalid start weight", "Enter a valid starting weight or leave it empty.");
      return;
    }

    setSaving(true);
    try {
      const created = await createChallenge({
        name: name.trim(),
        description: description.trim(),
        workoutKind: workoutKind.trim() || "Strength",
        startDate,
        endDate,
        startWeight: startNum,
        aimedWeight: targetNum,
        exerciseIds: selectedExerciseIds,
        color,
      });
      navigation.replace("ChallengeDetail", { challengeId: created.id });
    } catch (err) {
      Alert.alert("Failed to create challenge", getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.bg }}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: 18, paddingBottom: 32, gap: 16 }}
          keyboardShouldPersistTaps="handled"
        >
          <ScreenHeader
            title="New Challenge"
            subtitle="Pick your date range & aimed weight"
            showBack
            onBack={() => navigation.goBack()}
            showThemeToggle
          />

          <Card className="gap-4">
            <Input
              label="Challenge Name"
              icon="trophy-outline"
              placeholder="e.g. 30-Day Cut Challenge"
              value={name}
              onChangeText={setName}
            />

            <Input
              label="Description (optional)"
              placeholder="Focus on consistency, protein & progressive overload"
              multiline
              value={description}
              onChangeText={setDescription}
            />

            <WorkoutKindPicker
              label="Workout Kind"
              value={workoutKind}
              onChange={setWorkoutKind}
            />

            <View className="gap-2">
              <Text
                className="text-xs font-semibold uppercase tracking-wide"
                style={{ color: colors.textMuted }}
              >
                Accent Color
              </Text>
              <View className="flex-row gap-3">
                {CHALLENGE_COLORS.map((c) => {
                  const selected = color === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      onPress={() => setColor(c)}
                      className="h-9 w-9 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: c,
                        borderWidth: selected ? 3 : 0,
                        borderColor: colors.text,
                      }}
                    >
                      {selected ? <Ionicons name="checkmark" size={16} color="#ffffff" /> : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </Card>

          <CalendarRangePicker
            startDate={startDate}
            endDate={endDate}
            onChangeRange={(s, e) => {
              setStartDate(s);
              setEndDate(e);
            }}
          />

          <Card className="gap-4">
            <Text className="text-base font-bold" style={{ color: colors.text }}>
              Weight Goal ({unit})
            </Text>
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Input
                  label={`Start (${unit})`}
                  placeholder="Optional"
                  keyboardType="decimal-pad"
                  value={startWeight}
                  onChangeText={setStartWeight}
                />
              </View>
              <View className="flex-1">
                <Input
                  label={`Aimed (${unit})`}
                  placeholder="Required"
                  keyboardType="decimal-pad"
                  value={aimedWeight}
                  onChangeText={setAimedWeight}
                />
              </View>
            </View>
          </Card>

          {exercises.length > 0 ? (
            <Card className="gap-3">
              <Text className="text-base font-bold" style={{ color: colors.text }}>
                Link Exercises (optional)
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {exercises.map((ex) => {
                  const selected = selectedExerciseIds.includes(ex.id);
                  return (
                    <TouchableOpacity
                      key={ex.id}
                      onPress={() => toggleExercise(ex.id)}
                      className="rounded-full border px-3 py-1.5"
                      style={{
                        backgroundColor: selected ? "#10b981" : colors.surfaceAlt,
                        borderColor: selected ? "#10b981" : colors.border,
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
            </Card>
          ) : null}

          <Button
            title="Start Challenge"
            icon="rocket-outline"
            loading={saving}
            onPress={handleCreate}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
