import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { STATUS_META } from "../constants/fitness";
import { useTheme } from "../context/ThemeContext";
import type { AttendanceStatus } from "../types";

interface StatusSelectorProps {
  value: AttendanceStatus;
  onChange: (status: AttendanceStatus) => void;
}

const ORDER: AttendanceStatus[] = ["present", "absent", "rest"];

export function StatusSelector({ value, onChange }: StatusSelectorProps) {
  const { isDark, colors } = useTheme();

  return (
    <View className="flex-row gap-2.5">
      {ORDER.map((status) => {
        const meta = STATUS_META[status];
        const selected = value === status;
        const bg = selected ? (isDark ? meta.bgDark : meta.bgLight) : colors.surfaceAlt;
        const border = selected ? meta.color : colors.border;
        const text = selected ? (isDark ? meta.textDark : meta.textLight) : colors.textMuted;

        return (
          <TouchableOpacity
            key={status}
            onPress={() => onChange(status)}
            activeOpacity={0.85}
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border py-3"
            style={{ backgroundColor: bg, borderColor: border }}
          >
            <Ionicons name={meta.icon} size={18} color={selected ? meta.color : colors.textSubtle} />
            <Text className="text-sm font-semibold" style={{ color: text }}>
              {meta.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
