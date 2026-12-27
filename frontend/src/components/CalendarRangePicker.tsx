import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../context/ThemeContext";
import {
  diffDaysInclusive,
  formatMonthYear,
  formatShortDate,
  getDaysInMonth,
  getFirstWeekdayOfMonth,
  toDateString,
  WEEKDAYS_SHORT,
} from "../utils/date";
import { Card } from "./Card";

interface CalendarRangePickerProps {
  startDate: string;
  endDate: string;
  onChangeRange: (startDate: string, endDate: string) => void;
}

export function CalendarRangePicker({
  startDate,
  endDate,
  onChangeRange,
}: CalendarRangePickerProps) {
  const { colors, isDark } = useTheme();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const daysInMonth = getDaysInMonth(year, month);
  const firstWeekday = getFirstWeekdayOfMonth(year, month);

  const cells: (string | null)[] = [];
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(toDateString(new Date(year, month, day)));
  }

  const prevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const handlePressDay = (dateStr: string) => {
    if (!startDate || (startDate && endDate)) {
      onChangeRange(dateStr, "");
      return;
    }
    if (dateStr < startDate) {
      onChangeRange(dateStr, startDate);
    } else {
      onChangeRange(startDate, dateStr);
    }
  };

  const totalDays = startDate && endDate ? diffDaysInclusive(startDate, endDate) : 0;

  return (
    <Card>
      <View className="mb-3 flex-row items-center justify-between">
        <View>
          <Text className="text-sm font-bold" style={{ color: colors.text }}>
            Select Challenge Dates
          </Text>
          <Text className="mt-0.5 text-xs" style={{ color: colors.textMuted }}>
            {startDate && endDate
              ? `${formatShortDate(startDate)} → ${formatShortDate(endDate)} (${totalDays} days)`
              : startDate
              ? `Start: ${formatShortDate(startDate)} • Tap end date`
              : "Tap a start date on the calendar"}
          </Text>
        </View>
        <View className="flex-row gap-1.5">
          <TouchableOpacity
            onPress={prevMonth}
            className="h-8 w-8 items-center justify-center rounded-full border"
            style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.border }}
          >
            <Ionicons name="chevron-back" size={16} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={nextMonth}
            className="h-8 w-8 items-center justify-center rounded-full border"
            style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.border }}
          >
            <Ionicons name="chevron-forward" size={16} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <Text className="mb-2 text-center text-sm font-bold" style={{ color: colors.text }}>
        {formatMonthYear(year, month)}
      </Text>

      <View className="mb-1 flex-row">
        {WEEKDAYS_SHORT.map((day) => (
          <Text
            key={day}
            className="flex-1 text-center text-[11px] font-semibold"
            style={{ color: colors.textSubtle }}
          >
            {day}
          </Text>
        ))}
      </View>

      <View className="flex-row flex-wrap">
        {cells.map((dateStr, idx) => {
          if (!dateStr) {
            return <View key={`empty-${idx}`} style={{ width: "14.285%", height: 38 }} />;
          }
          const isStart = dateStr === startDate;
          const isEnd = dateStr === endDate;
          const inRange =
            Boolean(startDate && endDate) && dateStr > startDate && dateStr < endDate;
          const dayNum = Number(dateStr.slice(8, 10));

          const bg =
            isStart || isEnd
              ? "#10b981"
              : inRange
              ? isDark
                ? "#064e3b"
                : "#d1fae5"
              : "transparent";

          const textColor =
            isStart || isEnd
              ? "#ffffff"
              : inRange
              ? isDark
                ? "#6ee7b7"
                : "#047857"
              : colors.text;

          return (
            <TouchableOpacity
              key={dateStr}
              onPress={() => handlePressDay(dateStr)}
              activeOpacity={0.75}
              style={{
                width: "14.285%",
                height: 38,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View
                className="h-8 w-8 items-center justify-center rounded-full"
                style={{ backgroundColor: bg }}
              >
                <Text className="text-xs font-semibold" style={{ color: textColor }}>
                  {dayNum}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </Card>
  );
}
