import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Text, TextInput, TouchableOpacity, View, type TextInputProps } from "react-native";
import { useTheme } from "../context/ThemeContext";

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  isPassword?: boolean;
}

export function Input({
  label,
  error,
  icon,
  isPassword = false,
  className = "",
  ...rest
}: InputProps) {
  const { colors } = useTheme();
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View className="w-full gap-1.5">
      {label ? (
        <Text className="text-xs font-semibold uppercase tracking-wide" style={{ color: colors.textMuted }}>
          {label}
        </Text>
      ) : null}
      <View
        className={`flex-row items-center rounded-2xl border px-3.5 ${
          rest.multiline ? "min-h-[88px] items-start py-2.5" : "h-12"
        } ${className}`}
        style={{
          backgroundColor: colors.surfaceAlt,
          borderColor: error ? "#f43f5e" : colors.border,
        }}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={colors.textSubtle}
            style={{ marginRight: 10, marginTop: rest.multiline ? 2 : 0 }}
          />
        ) : null}
        <TextInput
          placeholderTextColor={colors.textSubtle}
          secureTextEntry={hidden}
          className="flex-1 text-[15px]"
          style={{
            color: colors.text,
            textAlignVertical: rest.multiline ? "top" : "center",
          }}
          {...rest}
        />
        {isPassword ? (
          <TouchableOpacity onPress={() => setHidden((prev) => !prev)} hitSlop={8}>
            <Ionicons
              name={hidden ? "eye-outline" : "eye-off-outline"}
              size={18}
              color={colors.textSubtle}
            />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text className="text-xs text-rose-500">{error}</Text> : null}
    </View>
  );
}
