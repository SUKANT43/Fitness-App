import React from "react";
import { useTheme } from "../context/ThemeContext";
import { addDays, getTodayString } from "../utils/date";
import { RangeCalendar } from "./RangeCalendar";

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
  const { isDark } = useTheme();
  const base = startDate || getTodayString();

  return (
    <RangeCalendar
      startDate={startDate}
      endDate={endDate}
      onChangeRange={onChangeRange}
      dark={isDark}
      presets={[
        { label: "7d", onPress: () => onChangeRange(base, addDays(base, 6)) },
        { label: "30d", onPress: () => onChangeRange(base, addDays(base, 29)) },
        { label: "90d", onPress: () => onChangeRange(base, addDays(base, 89)) },
      ]}
    />
  );
}
