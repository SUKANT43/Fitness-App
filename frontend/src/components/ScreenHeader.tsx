import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../context/ThemeContext";
import { ThemeToggle } from "./ThemeToggle";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  showThemeToggle?: boolean;
  rightSlot?: React.ReactNode;
}

export function ScreenHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  showThemeToggle = false,
  rightSlot,
}: ScreenHeaderProps) {
  const { colors } = useTheme();
  return (
    <View className="mb-4 flex-row items-center justify-between gap-3">
      <View className="flex-1 flex-row items-center gap-3">
        {showBack ? (
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.8}
            className="h-10 w-10 items-center justify-center rounded-full border"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>
        ) : null}
        <View className="flex-1">
          <Text
            className="text-2xl font-bold tracking-tight"
            style={{ color: colors.text }}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text className="mt-0.5 text-xs" style={{ color: colors.textMuted }} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      <View className="flex-row items-center gap-2">
        {rightSlot}
        {showThemeToggle ? <ThemeToggle /> : null}
      </View>
    </View>
  );
}
