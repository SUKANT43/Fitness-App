import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
  diffDaysInclusive,
  formatMonthYear,
  formatShortDate,
  getDaysInMonth,
  getFirstWeekdayOfMonth,
  getTodayString,
  parseDateString,
  toDateString,
  WEEKDAYS_SHORT,
} from "../utils/date";

export interface RangeCalendarPalette {
  bg: string;
  surface: string;
  border: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  accent: string;
  rangeBand: string;
  rangeText: string;
}

const DARK_PALETTE: RangeCalendarPalette = {
  bg: "#1e293b",
  surface: "#0f172a",
  border: "#334155",
  text: "#f8fafc",
  textMuted: "#94a3b8",
  textSubtle: "#64748b",
  accent: "#10b981",
  rangeBand: "rgba(16,185,129,0.22)",
  rangeText: "#6ee7b7",
};

const LIGHT_PALETTE: RangeCalendarPalette = {
  bg: "#f8fafc",
  surface: "#ffffff",
  border: "#e2e8f0",
  text: "#0f172a",
  textMuted: "#475569",
  textSubtle: "#94a3b8",
  accent: "#10b981",
  rangeBand: "#d1fae5",
  rangeText: "#047857",
};

interface RangeCalendarProps {
  startDate: string;
  endDate: string;
  onChangeRange: (startDate: string, endDate: string) => void;
  dotDates?: Set<string>;
  dark?: boolean;
  onResetAll?: () => void;
  presets?: { label: string; onPress: () => void }[];
}

export function RangeCalendar({
  startDate,
  endDate,
  onChangeRange,
  dotDates,
  dark = true,
  onResetAll,
  presets,
}: RangeCalendarProps) {
  const palette = dark ? DARK_PALETTE : LIGHT_PALETTE;
  const today = getTodayString();

  const initialMonth = useMemo(() => {
    const ref = startDate || today;
    const d = parseDateString(ref);
    return { year: d.getFullYear(), month: d.getMonth() };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [year, setYear] = useState(initialMonth.year);
  const [month, setMonth] = useState(initialMonth.month);
  const [activeField, setActiveField] = useState<"start" | "end">("start");

  const weeks = useMemo(() => {
    const totalDays = getDaysInMonth(year, month);
    const firstWeekday = getFirstWeekdayOfMonth(year, month);
    const cells: (string | null)[] = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= totalDays; d += 1) {
      cells.push(toDateString(new Date(year, month, d)));
    }
    while (cells.length % 7 !== 0) cells.push(null);

    const rows: (string | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      rows.push(cells.slice(i, i + 7));
    }
    return rows;
  }, [year, month]);

  const jumpToMonthOf = (dateStr: string) => {
    if (!dateStr) return;
    const d = parseDateString(dateStr);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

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

  const handleDayPress = (dateStr: string) => {
    if (!startDate) {
      onChangeRange(dateStr, dateStr);
      setActiveField("end");
      return;
    }

    if (activeField === "start") {
      const nextEnd = !endDate || dateStr > endDate ? dateStr : endDate;
      onChangeRange(dateStr, nextEnd);
      setActiveField("end");
    } else {
      if (dateStr < startDate) {
        // Smoothly swap if user taps before start date
        onChangeRange(dateStr, startDate);
        setActiveField("start");
      } else {
        onChangeRange(startDate, dateStr);
        setActiveField("start");
      }
    }
  };

  const totalSelectedDays =
    startDate && endDate ? diffDaysInclusive(startDate, endDate) : startDate ? 1 : 0;

  const photosInRange = useMemo(() => {
    if (!dotDates || !startDate) return null;
    const effectiveEnd = endDate || startDate;
    let count = 0;
    dotDates.forEach((d) => {
      if (d >= startDate && d <= effectiveEnd) count += 1;
    });
    return count;
  }, [dotDates, startDate, endDate]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      {/* Explicit Start / End Date Pill Selector */}
      <View style={styles.fieldRow}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            setActiveField("start");
            jumpToMonthOf(startDate);
          }}
          style={[
            styles.fieldPill,
            {
              backgroundColor: palette.surface,
              borderColor:
                activeField === "start" ? palette.accent : palette.border,
            },
          ]}
        >
          <Text
            style={[
              styles.fieldLabel,
              {
                color:
                  activeField === "start" ? palette.accent : palette.textSubtle,
              },
            ]}
          >
            Start Date
          </Text>
          <Text style={[styles.fieldValue, { color: palette.text }]}>
            {startDate ? formatShortDate(startDate) : "Select"}
          </Text>
        </TouchableOpacity>

        <Ionicons name="arrow-forward" size={16} color={palette.textSubtle} />

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            setActiveField("end");
            jumpToMonthOf(endDate || startDate);
          }}
          style={[
            styles.fieldPill,
            {
              backgroundColor: palette.surface,
              borderColor:
                activeField === "end" ? palette.accent : palette.border,
            },
          ]}
        >
          <Text
            style={[
              styles.fieldLabel,
              {
                color:
                  activeField === "end" ? palette.accent : palette.textSubtle,
              },
            ]}
          >
            End Date
          </Text>
          <Text style={[styles.fieldValue, { color: palette.text }]}>
            {endDate ? formatShortDate(endDate) : "Select"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Duration & quick presets */}
      <View style={styles.metaBar}>
        <Text style={[styles.durationText, { color: palette.textMuted }]}>
          {totalSelectedDays} {totalSelectedDays === 1 ? "day" : "days"} selected
          {photosInRange !== null ? ` • ${photosInRange} with photos` : ""}
        </Text>
        <View style={styles.presetRow}>
          {presets?.map((p) => (
            <TouchableOpacity
              key={p.label}
              onPress={() => {
                p.onPress();
                setActiveField("start");
              }}
              style={[
                styles.presetBtn,
                { backgroundColor: dark ? "rgba(99,102,241,0.22)" : "#eef2ff" },
              ]}
            >
              <Text
                style={[
                  styles.presetText,
                  { color: dark ? "#a5b4fc" : "#4f46e5" },
                ]}
              >
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
          {onResetAll ? (
            <TouchableOpacity
              onPress={() => {
                onResetAll();
                setActiveField("start");
              }}
              style={[
                styles.presetBtn,
                { backgroundColor: dark ? "rgba(16,185,129,0.2)" : "#d1fae5" },
              ]}
            >
              <Text
                style={[
                  styles.presetText,
                  { color: dark ? "#6ee7b7" : "#047857" },
                ]}
              >
                All
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Month header */}
      <View style={styles.monthHeader}>
        <TouchableOpacity
          onPress={prevMonth}
          activeOpacity={0.75}
          style={[
            styles.navBtn,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Ionicons name="chevron-back" size={16} color={palette.text} />
        </TouchableOpacity>

        <Text style={[styles.monthTitle, { color: palette.text }]}>
          {formatMonthYear(year, month)}
        </Text>

        <TouchableOpacity
          onPress={nextMonth}
          activeOpacity={0.75}
          style={[
            styles.navBtn,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Ionicons name="chevron-forward" size={16} color={palette.text} />
        </TouchableOpacity>
      </View>

      {/* Weekday headers */}
      <View style={styles.weekRow}>
        {WEEKDAYS_SHORT.map((day) => (
          <View key={day} style={styles.weekCell}>
            <Text style={[styles.weekText, { color: palette.textSubtle }]}>
              {day}
            </Text>
          </View>
        ))}
      </View>

      {/* Explicit 7-column week rows — never wraps on any screen width */}
      <View style={{ gap: 2 }}>
        {weeks.map((week, wIdx) => (
          <View key={`week-${wIdx}`} style={styles.weekRow}>
            {week.map((dateStr, dIdx) => {
              if (!dateStr) {
                return <View key={`empty-${wIdx}-${dIdx}`} style={styles.dayCell} />;
              }

              const effectiveEnd = endDate || startDate;
              const isStart = Boolean(startDate && dateStr === startDate);
              const isEnd = Boolean(effectiveEnd && dateStr === effectiveEnd);
              const isSingleDay = isStart && isEnd;
              const inRange =
                Boolean(startDate && effectiveEnd) &&
                dateStr > startDate &&
                dateStr < effectiveEnd;
              const isToday = dateStr === today;
              const hasDot = Boolean(dotDates?.has(dateStr));
              const dayNum = Number(dateStr.slice(8, 10));

              return (
                <TouchableOpacity
                  key={dateStr}
                  activeOpacity={0.7}
                  onPress={() => handleDayPress(dateStr)}
                  style={styles.dayCell}
                >
                  {/* Seamless connected range ribbon */}
                  {!isSingleDay && (inRange || isStart || isEnd) ? (
                    <View
                      style={[
                        styles.bandBase,
                        { backgroundColor: palette.rangeBand },
                        isStart && styles.bandRightHalf,
                        isEnd && styles.bandLeftHalf,
                      ]}
                    />
                  ) : null}

                  <View
                    style={[
                      styles.dayCircle,
                      (isStart || isEnd) && { backgroundColor: palette.accent },
                      isToday &&
                        !isStart &&
                        !isEnd && {
                          borderWidth: 1.5,
                          borderColor: palette.accent,
                        },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayNum,
                        { color: palette.text },
                        dotDates &&
                          !hasDot &&
                          !isStart &&
                          !isEnd &&
                          !inRange && { color: palette.textSubtle },
                        inRange && { color: palette.rangeText, fontWeight: "700" },
                        (isStart || isEnd) && {
                          color: "#ffffff",
                          fontWeight: "800",
                        },
                      ]}
                    >
                      {dayNum}
                    </Text>
                    {hasDot ? (
                      <View
                        style={[
                          styles.dot,
                          {
                            backgroundColor:
                              isStart || isEnd ? "#ffffff" : palette.accent,
                          },
                        ]}
                      />
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>

      <Text style={[styles.hint, { color: palette.textSubtle }]}>
        Tap any day to set the{" "}
        <Text style={{ color: palette.accent, fontWeight: "700" }}>
          {activeField === "start" ? "Start Date" : "End Date"}
        </Text>
        {dotDates ? " • Green dot = photo logged" : ""}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  fieldPill: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  fieldValue: {
    fontSize: 14,
    fontWeight: "800",
    marginTop: 1,
  },
  metaBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 6,
  },
  durationText: {
    fontSize: 11,
    fontWeight: "600",
  },
  presetRow: {
    flexDirection: "row",
    gap: 6,
  },
  presetBtn: {
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  presetText: {
    fontSize: 11,
    fontWeight: "700",
  },
  monthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 2,
  },
  navBtn: {
    height: 32,
    width: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  monthTitle: {
    fontSize: 15,
    fontWeight: "800",
  },
  weekRow: {
    flexDirection: "row",
    width: "100%",
  },
  weekCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 2,
  },
  weekText: {
    fontSize: 11,
    fontWeight: "700",
  },
  dayCell: {
    flex: 1,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  bandBase: {
    position: "absolute",
    top: 4,
    bottom: 4,
    left: 0,
    right: 0,
  },
  bandRightHalf: {
    left: "50%",
  },
  bandLeftHalf: {
    right: "50%",
  },
  dayCircle: {
    height: 32,
    width: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  dayNum: {
    fontSize: 12,
    fontWeight: "600",
  },
  dot: {
    position: "absolute",
    bottom: 3,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  hint: {
    fontSize: 11,
    textAlign: "center",
    marginTop: 2,
  },
});
