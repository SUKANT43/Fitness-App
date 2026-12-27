import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { STATUS_META } from "../constants/fitness";
import { useTheme } from "../context/ThemeContext";
import type { DailyLog } from "../types";
import {
  formatMonthYear,
  getDaysInMonth,
  getFirstWeekdayOfMonth,
  getTodayString,
  parseDateString,
  toDateString,
  WEEKDAYS_SHORT,
} from "../utils/date";
import { Card } from "./Card";

interface ChallengeCalendarProps {
  startDate: string;
  endDate: string;
  logs: DailyLog[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export function ChallengeCalendar({
  startDate,
  endDate,
  logs,
  selectedDate,
  onSelectDate,
}: ChallengeCalendarProps) {
  const { colors, isDark } = useTheme();
  const today = getTodayString();

  const initialDate = useMemo(() => {
    if (today >= startDate && today <= endDate) return parseDateString(today);
    return parseDateString(startDate);
  }, [startDate, endDate, today]);

  const [year, setYear] = useState(initialDate.getFullYear());
  const [month, setMonth] = useState(initialDate.getMonth());

  const logByDate = useMemo(() => {
    const map = new Map<string, DailyLog>();
    for (const log of logs) map.set(log.date, log);
    return map;
  }, [logs]);

  const weeks = useMemo(() => {
    const daysInMonth = getDaysInMonth(year, month);
    const firstWeekday = getFirstWeekdayOfMonth(year, month);
    const cells: (string | null)[] = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push(toDateString(new Date(year, month, day)));
    }
    while (cells.length % 7 !== 0) cells.push(null);
    const rows: (string | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      rows.push(cells.slice(i, i + 7));
    }
    return rows;
  }, [year, month]);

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

  return (
    <Card>
      <View className="mb-3 flex-row items-center justify-between">
        <View>
          <Text className="text-base font-bold" style={{ color: colors.text }}>
            {formatMonthYear(year, month)}
          </Text>
          <Text className="mt-0.5 text-xs" style={{ color: colors.textMuted }}>
            Tap any challenge day to log status, weight & media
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

      {/* Weekday headers */}
      <View style={{ flexDirection: "row", width: "100%", marginBottom: 4 }}>
        {WEEKDAYS_SHORT.map((day) => (
          <View key={day} style={{ flex: 1, alignItems: "center" }}>
            <Text className="text-[11px] font-semibold" style={{ color: colors.textSubtle }}>
              {day}
            </Text>
          </View>
        ))}
      </View>

      {/* Explicit 7-column week rows */}
      <View style={{ gap: 2 }}>
        {weeks.map((week, wIdx) => (
          <View key={`wk-${wIdx}`} style={{ flexDirection: "row", width: "100%" }}>
            {week.map((dateStr, dIdx) => {
              if (!dateStr) {
                return <View key={`e-${wIdx}-${dIdx}`} style={{ flex: 1, height: 42 }} />;
              }
              const inChallenge = dateStr >= startDate && dateStr <= endDate;
              const log = logByDate.get(dateStr);
              const isSelected = dateStr === selectedDate;
              const isToday = dateStr === today;
              const dayNum = Number(dateStr.slice(8, 10));

              const statusMeta = log ? STATUS_META[log.status] : null;
              const circleBg = statusMeta
                ? isDark
                  ? statusMeta.bgDark
                  : statusMeta.bgLight
                : inChallenge
                ? colors.surfaceAlt
                : "transparent";

              const textColor = statusMeta
                ? isDark
                  ? statusMeta.textDark
                  : statusMeta.textLight
                : inChallenge
                ? colors.text
                : colors.textSubtle;

              const hasPhoto = Boolean(log?.photos && log.photos.length > 0);
              const hasVideo = Boolean(log?.videos && log.videos.length > 0);

              return (
                <TouchableOpacity
                  key={dateStr}
                  disabled={!inChallenge}
                  onPress={() => onSelectDate(dateStr)}
                  activeOpacity={0.75}
                  style={{
                    flex: 1,
                    height: 42,
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: inChallenge ? 1 : 0.28,
                  }}
                >
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: circleBg,
                      borderWidth: isSelected ? 2 : isToday || statusMeta ? 1.5 : 0,
                      borderColor: isSelected
                        ? colors.accent
                        : statusMeta
                        ? statusMeta.color
                        : isToday
                        ? "#10b981"
                        : "transparent",
                    }}
                  >
                    <Text className="text-xs font-bold" style={{ color: textColor }}>
                      {dayNum}
                    </Text>
                    {hasPhoto || hasVideo ? (
                      <View style={{ flexDirection: "row", gap: 2, marginTop: 1 }}>
                        {hasPhoto ? (
                          <View
                            style={{
                              width: 4,
                              height: 4,
                              borderRadius: 2,
                              backgroundColor: statusMeta?.color ?? colors.primary,
                            }}
                          />
                        ) : null}
                        {hasVideo ? (
                          <View
                            style={{
                              width: 4,
                              height: 4,
                              borderRadius: 2,
                              backgroundColor: colors.accent,
                            }}
                          />
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>

      <View className="mt-3 flex-row flex-wrap items-center justify-center gap-4">
        {(["present", "absent", "rest"] as const).map((status) => (
          <View key={status} className="flex-row items-center gap-1.5">
            <View
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: STATUS_META[status].color }}
            />
            <Text className="text-xs font-medium" style={{ color: colors.textMuted }}>
              {STATUS_META[status].label}
            </Text>
          </View>
        ))}
        <View className="flex-row items-center gap-1.5">
          <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors.accent }} />
          <Text className="text-xs font-medium" style={{ color: colors.textMuted }}>
            Video
          </Text>
        </View>
      </View>
    </Card>
  );
}
