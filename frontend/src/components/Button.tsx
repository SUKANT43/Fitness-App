import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../context/ThemeContext";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  className?: string;
}

export function Button({
  title,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  icon,
  className = "",
}: ButtonProps) {
  const { colors, isDark } = useTheme();

  const bgColor =
    variant === "primary"
      ? "#10b981"
      : variant === "danger"
      ? "#f43f5e"
      : variant === "secondary"
      ? colors.surfaceAlt
      : "transparent";

  const textColor =
    variant === "primary" || variant === "danger"
      ? "#ffffff"
      : variant === "secondary"
      ? colors.text
      : isDark
      ? "#6ee7b7"
      : "#059669";

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      className={`h-12 flex-row items-center justify-center rounded-2xl px-5 ${
        disabled ? "opacity-50" : ""
      } ${className}`}
      style={{
        backgroundColor: bgColor,
        borderWidth: variant === "secondary" ? 1 : 0,
        borderColor: colors.border,
      }}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <View className="flex-row items-center gap-2">
          {icon ? <Ionicons name={icon} size={18} color={textColor} /> : null}
          <Text className="text-[15px] font-semibold" style={{ color: textColor }}>
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
