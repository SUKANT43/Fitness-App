import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { STATUS_META } from "../constants/fitness";
import { useTheme } from "../context/ThemeContext";
import type { ChallengeStats, WeightUnit } from "../types";
import { Card } from "./Card";

interface ChallengeCompletionChartProps {
  title?: string;
  stats: ChallengeStats;
  aimedWeight: number;
  startWeight: number | null;
  unit: WeightUnit;
}

export function ChallengeCompletionChart({
  title = "Completion & Weight Goal",
  stats,
  aimedWeight,
  startWeight,
  unit,
}: ChallengeCompletionChartProps) {
  const { colors } = useTheme();
  const size = 112;
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = Math.min(100, Math.max(0, stats.completionPercent));
  const strokeDashoffset = circumference - (clampedPct / 100) * circumference;

  const remainingDays = Math.max(0, stats.totalDays - stats.loggedDays);

  let weightProgressPct = 0;
  if (
    startWeight !== null &&
    stats.latestWeight !== null &&
    startWeight !== aimedWeight
  ) {
    const totalToChange = Math.abs(startWeight - aimedWeight);
    const achieved =
      startWeight > aimedWeight
        ? startWeight - stats.latestWeight
        : stats.latestWeight - startWeight;
    weightProgressPct = Math.max(0, Math.min(100, Math.round((achieved / totalToChange) * 100)));
  } else if (stats.latestWeight !== null && stats.latestWeight === aimedWeight) {
    weightProgressPct = 100;
  }

  return (
    <Card className="gap-4">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-base font-bold" style={{ color: colors.text }}>
            {title}
          </Text>
          <Text className="mt-0.5 text-xs" style={{ color: colors.textMuted }}>
            {stats.loggedDays} of {stats.totalDays} days completed
          </Text>
        </View>
        <View
          className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
          style={{ backgroundColor: colors.surfaceAlt }}
        >
          <Ionicons name="flame" size={13} color="#f59e0b" />
          <Text className="text-xs font-bold" style={{ color: colors.text }}>
            {stats.currentStreak}d
          </Text>
        </View>
      </View>

      <View className="flex-row items-center gap-4">
        <View className="items-center justify-center" style={{ width: size, height: size }}>
          <Svg width={size} height={size}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={colors.surfaceAlt}
              strokeWidth={strokeWidth}
              fill="none"
            />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="#10b981"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={strokeDashoffset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              fill="none"
            />
          </Svg>
          <View className="absolute items-center justify-center">
            <Text className="text-xl font-extrabold" style={{ color: colors.text }}>
              {clampedPct}%
            </Text>
            <Text className="text-[10px] font-semibold" style={{ color: colors.textMuted }}>
              Done
            </Text>
          </View>
        </View>

        <View className="flex-1 gap-2">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5">
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_META.present.color }} />
              <Text className="text-xs font-medium" style={{ color: colors.textMuted }}>
                Present
              </Text>
            </View>
            <Text className="text-xs font-bold" style={{ color: colors.text }}>
              {stats.presentCount}
            </Text>
          </View>

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5">
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_META.absent.color }} />
              <Text className="text-xs font-medium" style={{ color: colors.textMuted }}>
                Absent
              </Text>
            </View>
            <Text className="text-xs font-bold" style={{ color: colors.text }}>
              {stats.absentCount}
            </Text>
          </View>

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5">
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_META.rest.color }} />
              <Text className="text-xs font-medium" style={{ color: colors.textMuted }}>
                Rest
              </Text>
            </View>
            <Text className="text-xs font-bold" style={{ color: colors.text }}>
              {stats.restCount}
            </Text>
          </View>

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5">
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors.border }} />
              <Text className="text-xs font-medium" style={{ color: colors.textMuted }}>
                Remaining
              </Text>
            </View>
            <Text className="text-xs font-bold" style={{ color: colors.text }}>
              {remainingDays}
            </Text>
          </View>
        </View>
      </View>

      {/* Aimed weight progress bar */}
      <View className="gap-1.5 rounded-2xl p-3" style={{ backgroundColor: colors.surfaceAlt }}>
        <View className="flex-row items-center justify-between">
          <Text className="text-xs font-semibold" style={{ color: colors.text }}>
            Aimed Weight Progress
          </Text>
          <Text className="text-xs font-bold" style={{ color: colors.accent }}>
            {stats.latestWeight !== null ? `${stats.latestWeight}` : "--"} / {aimedWeight} {unit}
          </Text>
        </View>
        <View className="h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: colors.border }}>
          <View
            className="h-full rounded-full"
            style={{ width: `${weightProgressPct}%`, backgroundColor: "#6366f1" }}
          />
        </View>
        <Text className="text-[11px]" style={{ color: colors.textMuted }}>
          {startWeight === null
            ? "Add a starting weight to calculate % progress toward your goal."
            : `${weightProgressPct}% toward your ${aimedWeight} ${unit} target (from ${startWeight} ${unit})`}
        </Text>
      </View>
    </Card>
  );
}
