import React from "react";
import { ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { WORKOUT_KINDS } from "../constants/fitness";
import { useTheme } from "../context/ThemeContext";

interface WorkoutKindPickerProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
}

export function WorkoutKindPicker({
  label = "Workout Kind",
  value,
  onChange,
}: WorkoutKindPickerProps) {
  const { colors, isDark } = useTheme();
  const isCustom =
    value.length > 0 && !WORKOUT_KINDS.some((k) => k.toLowerCase() === value.toLowerCase());

  return (
    <View className="gap-2">
      <Text
        className="text-xs font-semibold uppercase tracking-wide"
        style={{ color: colors.textMuted }}
      >
        {label}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {WORKOUT_KINDS.map((kind) => {
          const active = value.toLowerCase() === kind.toLowerCase();
          return (
            <TouchableOpacity
              key={kind}
              onPress={() => onChange(kind)}
              activeOpacity={0.8}
              className="rounded-full border px-3.5 py-2"
              style={{
                backgroundColor: active ? "#10b981" : colors.surfaceAlt,
                borderColor: active ? "#10b981" : colors.border,
              }}
            >
              <Text
                className="text-xs font-semibold"
                style={{ color: active ? "#ffffff" : colors.textMuted }}
              >
                {kind}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="Or type custom workout kind (e.g. Push Day, CrossFit)..."
        placeholderTextColor={colors.textSubtle}
        className="h-11 rounded-2xl border px-3.5 text-sm"
        style={{
          backgroundColor: colors.surfaceAlt,
          borderColor: isCustom ? colors.primary : colors.border,
          color: isDark ? "#f8fafc" : "#0f172a",
        }}
      />
    </View>
  );
}
