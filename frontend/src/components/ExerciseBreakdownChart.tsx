import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../context/ThemeContext";
import { Card } from "./Card";

interface BarItem {
  label: string;
  count: number;
  color: string;
}

interface ExerciseBreakdownChartProps {
  title?: string;
  subtitle?: string;
  items: BarItem[];
  activeLabel?: string;
  onSelectLabel?: (label: string) => void;
}

export function ExerciseBreakdownChart({
  title = "Exercise Chart",
  subtitle = "Distribution by muscle group",
  items,
  activeLabel,
  onSelectLabel,
}: ExerciseBreakdownChartProps) {
  const { colors } = useTheme();
  const maxCount = Math.max(1, ...items.map((i) => i.count));
  const total = items.reduce((sum, i) => sum + i.count, 0);

  return (
    <Card>
      <View className="mb-3 flex-row items-center justify-between">
        <View>
          <Text className="text-base font-bold" style={{ color: colors.text }}>
            {title}
          </Text>
          <Text className="mt-0.5 text-xs" style={{ color: colors.textMuted }}>
            {subtitle}
          </Text>
        </View>
        <View
          className="rounded-full px-3 py-1"
          style={{ backgroundColor: colors.surfaceAlt }}
        >
          <Text className="text-xs font-bold" style={{ color: colors.primary }}>
            {total} total
          </Text>
        </View>
      </View>

      {items.length === 0 ? (
        <View
          className="items-center justify-center rounded-2xl border border-dashed py-7"
          style={{ borderColor: colors.border, backgroundColor: colors.surfaceAlt }}
        >
          <Ionicons name="bar-chart-outline" size={26} color={colors.textSubtle} />
          <Text className="mt-2 text-sm font-semibold" style={{ color: colors.text }}>
            No exercises added yet
          </Text>
          <Text className="mt-0.5 text-xs" style={{ color: colors.textMuted }}>
            Add Chest, Biceps, Back, Legs, etc. to populate this chart.
          </Text>
        </View>
      ) : (
        <View className="gap-2.5">
          {items.map((item) => {
            const pct = Math.max(8, Math.round((item.count / maxCount) * 100));
            const selected = activeLabel === item.label;
            return (
              <TouchableOpacity
                key={item.label}
                disabled={!onSelectLabel}
                onPress={() => onSelectLabel?.(selected ? "" : item.label)}
                activeOpacity={0.8}
                className="gap-1 rounded-xl p-1"
                style={selected ? { backgroundColor: colors.surfaceAlt } : undefined}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <View
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <Text className="text-xs font-semibold" style={{ color: colors.text }}>
                      {item.label}
                    </Text>
                  </View>
                  <Text className="text-xs font-bold" style={{ color: colors.textMuted }}>
                    {item.count}
                  </Text>
                </View>
                <View
                  className="h-2.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: colors.surfaceAlt }}
                >
                  <View
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: item.color }}
                  />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </Card>
  );
}
