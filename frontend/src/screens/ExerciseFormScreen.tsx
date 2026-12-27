import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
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
import { Card } from "../components/Card";
import { Input } from "../components/Input";
import { MultiImagePickerBox } from "../components/MultiImagePickerBox";
import { ScreenHeader } from "../components/ScreenHeader";
import { WorkoutKindPicker } from "../components/WorkoutKindPicker";
import { getMuscleGroupColor, MUSCLE_GROUPS } from "../constants/fitness";
import { useTheme } from "../context/ThemeContext";
import type { MainStackParamList } from "../navigation/types";
import { getApiErrorMessage } from "../services/api";
import { createExercise, updateExercise } from "../services/exercise.service";
import type { PickedImage } from "../types";

type Props = NativeStackScreenProps<MainStackParamList, "ExerciseForm">;

export function ExerciseFormScreen({ navigation, route }: Props) {
  const existing = route.params?.exercise;
  const { colors } = useTheme();

  const [name, setName] = useState(existing?.name || "");
  const [muscleGroup, setMuscleGroup] = useState(existing?.muscleGroup || "Chest");
  const [workoutKind, setWorkoutKind] = useState(existing?.workoutKind || "Strength");
  const [targetSets, setTargetSets] = useState(String(existing?.targetSets || 3));
  const [targetReps, setTargetReps] = useState(existing?.targetReps || "10-12");
  const [description, setDescription] = useState(existing?.description || "");
  const [existingUrls, setExistingUrls] = useState<string[]>(existing?.images || []);
  const [newImages, setNewImages] = useState<PickedImage[]>([]);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Missing name", "Please enter an exercise name.");
      return;
    }
    if (!muscleGroup.trim()) {
      Alert.alert("Missing type", "Please select or enter a muscle group.");
      return;
    }
    if (existingUrls.length + newImages.length > 5) {
      Alert.alert("Too many images", "You can attach up to 5 images per exercise.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        muscleGroup: muscleGroup.trim(),
        workoutKind: workoutKind.trim() || "Strength",
        targetSets: Number(targetSets) || 3,
        targetReps: targetReps.trim() || "10-12",
        description: description.trim(),
        color: getMuscleGroupColor(muscleGroup.trim()),
        keepImageUrls: existingUrls,
        newImages,
      };

      if (existing) {
        await updateExercise(existing.id, payload);
      } else {
        await createExercise(payload);
      }
      navigation.goBack();
    } catch (err) {
      Alert.alert("Save failed", getApiErrorMessage(err));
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
            title={existing ? "Edit Exercise" : "Add Exercise"}
            subtitle="Up to 5 images • Group & workout kind"
            showBack
            onBack={() => navigation.goBack()}
            showThemeToggle
          />

          <Card className="gap-4">
            <Input
              label="Exercise Name"
              icon="barbell-outline"
              placeholder="e.g. Incline Dumbbell Press"
              value={name}
              onChangeText={setName}
            />

            <View className="gap-2">
              <Text
                className="text-xs font-semibold uppercase tracking-wide"
                style={{ color: colors.textMuted }}
              >
                Exercise Type (Muscle Group)
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {MUSCLE_GROUPS.map((group) => {
                  const active = muscleGroup.toLowerCase() === group.label.toLowerCase();
                  return (
                    <TouchableOpacity
                      key={group.label}
                      onPress={() => setMuscleGroup(group.label)}
                      activeOpacity={0.8}
                      className="flex-row items-center gap-1.5 rounded-full border px-3 py-1.5"
                      style={{
                        backgroundColor: active ? group.color : colors.surfaceAlt,
                        borderColor: active ? group.color : colors.border,
                      }}
                    >
                      <Ionicons
                        name={group.icon}
                        size={13}
                        color={active ? "#ffffff" : group.color}
                      />
                      <Text
                        className="text-xs font-semibold"
                        style={{ color: active ? "#ffffff" : colors.text }}
                      >
                        {group.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Input
                placeholder="Or type custom group (e.g. Calves, Glutes)"
                value={muscleGroup}
                onChangeText={setMuscleGroup}
              />
            </View>

            <WorkoutKindPicker
              label="What kind of workout is this?"
              value={workoutKind}
              onChange={setWorkoutKind}
            />

            <View className="flex-row gap-3">
              <View className="flex-1">
                <Input
                  label="Sets"
                  keyboardType="number-pad"
                  value={targetSets}
                  onChangeText={setTargetSets}
                />
              </View>
              <View className="flex-1">
                <Input
                  label="Reps"
                  placeholder="10-12"
                  value={targetReps}
                  onChangeText={setTargetReps}
                />
              </View>
            </View>

            <Input
              label="Notes / Form Tips (optional)"
              placeholder="Keep elbows tucked, slow eccentric..."
              multiline
              value={description}
              onChangeText={setDescription}
            />
          </Card>

          <Card className="gap-2">
            <MultiImagePickerBox
              label="Exercise Images (Up to 5)"
              maxImages={5}
              existingUrls={existingUrls}
              newImages={newImages}
              onRemoveExisting={(url) =>
                setExistingUrls((prev) => prev.filter((item) => item !== url))
              }
              onAddNew={(img) => setNewImages((prev) => [...prev, img])}
              onRemoveNew={(idx) =>
                setNewImages((prev) => prev.filter((_, i) => i !== idx))
              }
            />
            <Text className="text-xs" style={{ color: colors.textMuted }}>
              Upload up to 5 photos showing angles, setup, mid-rep, and peak contraction (stored on Cloudinary).
            </Text>
          </Card>

          <Button
            title={existing ? "Save Changes" : "Create Exercise"}
            icon="checkmark-circle-outline"
            loading={saving}
            onPress={handleSave}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
