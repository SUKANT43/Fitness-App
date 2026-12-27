import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { LayoutChangeEvent, Text, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import { useTheme } from "../context/ThemeContext";
import type { WeightPoint, WeightUnit } from "../types";
import { formatShortDate } from "../utils/date";
import { Card } from "./Card";

interface WeightChartProps {
  title?: string;
  aimedWeight: number;
  startWeight?: number | null;
  points: WeightPoint[];
  unit?: WeightUnit;
}

export function WeightChart({
  title = "Weight Progress",
  aimedWeight,
  startWeight,
  points,
  unit = "kg",
}: WeightChartProps) {
  const { colors, isDark } = useTheme();
  const [chartWidth, setChartWidth] = useState(300);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setChartWidth(w);
  };

  const chartHeight = 196;
  const padLeft = 40;
  const padRight = 18;
  const padTop = 22;
  const padBottom = 30;
  const innerW = Math.max(80, chartWidth - padLeft - padRight);
  const innerH = chartHeight - padTop - padBottom;

  const latestWeight =
    points.length > 0 ? points[points.length - 1].weight : startWeight ?? null;
  const delta =
    latestWeight !== null ? Number((latestWeight - aimedWeight).toFixed(1)) : null;

  const allValues = [
    aimedWeight,
    ...points.map((p) => p.weight),
    ...(typeof startWeight === "number" ? [startWeight] : []),
  ];
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const paddingVal = Math.max(1.5, (rawMax - rawMin) * 0.2);
  const minVal = rawMin - paddingVal;
  const maxVal = rawMax + paddingVal;
  const valRange = Math.max(1, maxVal - minVal);

  const yForValue = (val: number) =>
    padTop + innerH - ((val - minVal) / valRange) * innerH;

  const xForIndex = (idx: number, total: number) => {
    if (total <= 1) return padLeft + innerW / 2;
    return padLeft + (idx / (total - 1)) * innerW;
  };

  const targetY = yForValue(aimedWeight);

  const coords = points.map((p, idx) => ({
    x: xForIndex(idx, points.length),
    y: yForValue(p.weight),
    point: p,
  }));

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(
          padTop + innerH
        ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : "";

  const gridTicks = [minVal, minVal + valRange / 2, maxVal];
  const deltaLabel =
    delta === null
      ? "Log weight to track"
      : delta === 0
      ? "Goal reached!"
      : delta > 0
      ? `${delta} ${unit} above goal`
      : `${Math.abs(delta)} ${unit} below goal`;

  return (
    <Card>
      <View className="mb-3 flex-row items-center justify-between">
        <View>
          <Text className="text-base font-bold" style={{ color: colors.text }}>
            {title}
          </Text>
          <Text className="mt-0.5 text-xs" style={{ color: colors.textMuted }}>
            Daily logged vs aimed weight ({aimedWeight} {unit})
          </Text>
        </View>
        <View
          className="flex-row items-center gap-1 rounded-full px-3 py-1.5"
          style={{
            backgroundColor:
              delta === 0
                ? isDark
                  ? "#064e3b"
                  : "#d1fae5"
                : isDark
                ? "#1e1b4b"
                : "#eef2ff",
          }}
        >
          <Ionicons
            name={delta === 0 ? "trophy" : "flag-outline"}
            size={13}
            color={delta === 0 ? "#10b981" : colors.accent}
          />
          <Text
            className="text-xs font-semibold"
            style={{ color: delta === 0 ? "#10b981" : colors.accent }}
          >
            {deltaLabel}
          </Text>
        </View>
      </View>

      <View className="mb-2 flex-row gap-4">
        <View className="flex-1 rounded-2xl p-2.5" style={{ backgroundColor: colors.surfaceAlt }}>
          <Text className="text-[11px] font-medium" style={{ color: colors.textMuted }}>
            Current
          </Text>
          <Text className="mt-0.5 text-lg font-bold" style={{ color: colors.text }}>
            {latestWeight !== null ? `${latestWeight} ${unit}` : "--"}
          </Text>
        </View>
        <View className="flex-1 rounded-2xl p-2.5" style={{ backgroundColor: colors.surfaceAlt }}>
          <Text className="text-[11px] font-medium" style={{ color: colors.textMuted }}>
            Aimed Goal
          </Text>
          <Text className="mt-0.5 text-lg font-bold" style={{ color: "#6366f1" }}>
            {aimedWeight} {unit}
          </Text>
        </View>
        <View className="flex-1 rounded-2xl p-2.5" style={{ backgroundColor: colors.surfaceAlt }}>
          <Text className="text-[11px] font-medium" style={{ color: colors.textMuted }}>
            Start
          </Text>
          <Text className="mt-0.5 text-lg font-bold" style={{ color: colors.textMuted }}>
            {startWeight !== null && startWeight !== undefined
              ? `${startWeight} ${unit}`
              : "--"}
          </Text>
        </View>
      </View>

      <View onLayout={onLayout} className="w-full">
        {points.length === 0 ? (
          <View
            className="h-[150px] items-center justify-center rounded-2xl border border-dashed px-6"
            style={{ borderColor: colors.border, backgroundColor: colors.surfaceAlt }}
          >
            <Ionicons name="analytics-outline" size={28} color={colors.textSubtle} />
            <Text
              className="mt-2 text-center text-sm font-semibold"
              style={{ color: colors.text }}
            >
              No daily weights logged yet
            </Text>
            <Text
              className="mt-0.5 text-center text-xs"
              style={{ color: colors.textMuted }}
            >
              Tap a day in your challenge calendar to log your weight and see your trend line.
            </Text>
          </View>
        ) : (
          <Svg width={chartWidth} height={chartHeight}>
            <Defs>
              <LinearGradient id="weightArea" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#10b981" stopOpacity={isDark ? 0.35 : 0.25} />
                <Stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
              </LinearGradient>
            </Defs>

            {gridTicks.map((tick, idx) => {
              const y = yForValue(tick);
              return (
                <React.Fragment key={idx}>
                  <Line
                    x1={padLeft}
                    y1={y}
                    x2={chartWidth - padRight}
                    y2={y}
                    stroke={colors.chartGrid}
                    strokeWidth={1}
                  />
                  <SvgText
                    x={padLeft - 6}
                    y={y + 4}
                    fontSize={10}
                    fill={colors.textSubtle}
                    textAnchor="end"
                  >
                    {tick.toFixed(0)}
                  </SvgText>
                </React.Fragment>
              );
            })}

            {/* Aimed weight dashed target line */}
            <Line
              x1={padLeft}
              y1={targetY}
              x2={chartWidth - padRight}
              y2={targetY}
              stroke="#6366f1"
              strokeWidth={2}
              strokeDasharray="6,5"
            />
            <Rect
              x={chartWidth - padRight - 64}
              y={Math.max(2, targetY - 17)}
              width={64}
              height={16}
              rx={8}
              fill="#6366f1"
            />
            <SvgText
              x={chartWidth - padRight - 32}
              y={Math.max(13, targetY - 6)}
              fontSize={9}
              fontWeight="700"
              fill="#ffffff"
              textAnchor="middle"
            >
              {`Goal ${aimedWeight}`}
            </SvgText>

            {areaPath ? <Path d={areaPath} fill="url(#weightArea)" /> : null}
            {coords.length >= 2 ? (
              <Path
                d={linePath}
                fill="none"
                stroke="#10b981"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}

            {coords.map((c, idx) => {
              const showLabel =
                coords.length <= 7 || idx === 0 || idx === coords.length - 1 || idx % 2 === 0;
              return (
                <React.Fragment key={c.point.date}>
                  <Circle
                    cx={c.x}
                    cy={c.y}
                    r={5}
                    fill={colors.surface}
                    stroke="#10b981"
                    strokeWidth={2.5}
                  />
                  {showLabel ? (
                    <SvgText
                      x={c.x}
                      y={chartHeight - 10}
                      fontSize={9.5}
                      fill={colors.textSubtle}
                      textAnchor="middle"
                    >
                      {formatShortDate(c.point.date)}
                    </SvgText>
                  ) : null}
                </React.Fragment>
              );
            })}
          </Svg>
        )}
      </View>

      <View className="mt-1 flex-row items-center justify-center gap-5">
        <View className="flex-row items-center gap-1.5">
          <View className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          <Text className="text-xs font-medium" style={{ color: colors.textMuted }}>
            Daily Weight
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View className="h-0.5 w-4 rounded-full bg-indigo-500" />
          <Text className="text-xs font-medium" style={{ color: colors.textMuted }}>
            Aimed Target
          </Text>
        </View>
      </View>
    </Card>
  );
}
