import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { TouchableOpacity } from "react-native";
import { useTheme } from "../context/ThemeContext";

export function ThemeToggle() {
  const { isDark, toggleTheme, colors } = useTheme();
  return (
    <TouchableOpacity
      onPress={toggleTheme}
      activeOpacity={0.8}
      accessibilityLabel="Toggle light or dark theme"
      className="h-10 w-10 items-center justify-center rounded-full border"
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.border,
      }}
    >
      <Ionicons
        name={isDark ? "sunny-outline" : "moon-outline"}
        size={19}
        color={isDark ? "#fbbf24" : "#4f46e5"}
      />
    </TouchableOpacity>
  );
}
