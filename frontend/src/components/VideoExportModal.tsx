import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ENV } from "../constants/env";
import type { PhotoGalleryItem } from "../types";
import { formatShortDate } from "../utils/date";
import { exportTimelineToGallery } from "../utils/videoExport";
import { RangeCalendar } from "./RangeCalendar";

interface VideoExportModalProps {
  visible: boolean;
  challengeId: string;
  challengeName: string;
  challengeStartDate?: string;
  challengeEndDate?: string;
  items: PhotoGalleryItem[];
  initialSpeedRate: number;
  onClose: () => void;
}

const SPEED_OPTIONS = [0.1, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function VideoExportModal({
  visible,
  challengeId,
  challengeName,
  challengeStartDate,
  challengeEndDate,
  items,
  initialSpeedRate,
  onClose,
}: VideoExportModalProps) {
  const sortedItems = useMemo(
    () =>
      [...items].sort(
        (a, b) => new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime()
      ),
    [items]
  );

  const uniqueDates = useMemo(
    () => Array.from(new Set(sortedItems.map((i) => i.date))).sort(),
    [sortedItems]
  );
  const photoDateSet = useMemo(() => new Set(uniqueDates), [uniqueDates]);

  const [speedRate, setSpeedRate] = useState<number>(initialSpeedRate || 1);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [excludedDates, setExcludedDates] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string>("");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (visible) {
      setSpeedRate(initialSpeedRate || 1);
      // Default to Day 1 -> Finished Date; missing days in between are skipped automatically
      const first = challengeStartDate || uniqueDates[0] || "";
      const last = challengeEndDate || uniqueDates[uniqueDates.length - 1] || "";
      setStartDate(first);
      setEndDate(last);
      setExcludedDates([]);
      setSelectedIds(sortedItems.map((i) => i.id));
      setValidationError("");
    }
  }, [visible, initialSpeedRate, challengeStartDate, challengeEndDate, uniqueDates, sortedItems]);

  const effectiveEnd = endDate || startDate;
  const excludedSet = useMemo(() => new Set(excludedDates), [excludedDates]);

  const dateFilteredItems = useMemo(
    () =>
      sortedItems.filter((item) => {
        if (startDate && item.date < startDate) return false;
        if (effectiveEnd && item.date > effectiveEnd) return false;
        if (excludedSet.has(item.date)) return false;
        return true;
      }),
    [sortedItems, startDate, effectiveEnd, excludedSet]
  );

  const toggleExcludeDate = (date: string) => {
    setValidationError("");
    setExcludedDates((prev) =>
      prev.includes(date) ? prev.filter((d) => d !== date) : [...prev, date]
    );
  };

  const finalFrames = useMemo(
    () => dateFilteredItems.filter((item) => selectedIds.includes(item.id)),
    [dateFilteredItems, selectedIds]
  );

  const toggleItem = (id: string) => {
    setValidationError("");
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allFilteredSelected =
    dateFilteredItems.length > 0 &&
    dateFilteredItems.every((i) => selectedIds.includes(i.id));

  const toggleAllFiltered = () => {
    setValidationError("");
    if (allFilteredSelected) {
      const set = new Set(dateFilteredItems.map((i) => i.id));
      setSelectedIds((prev) => prev.filter((id) => !set.has(id)));
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...dateFilteredItems.map((i) => i.id)]))
      );
    }
  };

  const applyLast7 = () => {
    setValidationError("");
    setExcludedDates([]);
    if (uniqueDates.length === 0) return;
    const end = uniqueDates[uniqueDates.length - 1];
    const startIdx = Math.max(0, uniqueDates.length - 7);
    setStartDate(uniqueDates[startIdx]);
    setEndDate(end);
  };

  const applyAllDates = () => {
    setValidationError("");
    setExcludedDates([]);
    setStartDate(challengeStartDate || uniqueDates[0] || "");
    setEndDate(challengeEndDate || uniqueDates[uniqueDates.length - 1] || "");
  };

  const estDurationSec = Number(
    (finalFrames.length / Math.max(0.1, speedRate)).toFixed(1)
  );

  const handleExport = async () => {
    setValidationError("");
    if (!Number.isFinite(speedRate) || speedRate < 0.1 || speedRate > 10) {
      setValidationError("Playback speed must be between 0.1× and 10×.");
      return;
    }
    if (!startDate) {
      setValidationError("Please pick a start date on the calendar.");
      return;
    }
    if (endDate && endDate < startDate) {
      setValidationError("End date must be on or after the start date.");
      return;
    }
    if (dateFilteredItems.length === 0) {
      setValidationError("No photos found in the selected calendar date range.");
      return;
    }
    if (finalFrames.length === 0) {
      setValidationError("Select at least one photo to download.");
      return;
    }

    setExporting(true);
    try {
      const res = await exportTimelineToGallery({
        challengeId,
        challengeName,
        frames: finalFrames,
        speedRate,
        startDate: startDate || undefined,
        endDate: effectiveEnd || undefined,
      });
      Alert.alert(res.kind === "video" ? "Saved to Gallery!" : "Saved to Album!", res.message);
      onClose();
    } catch (err) {
      Alert.alert(
        "Export failed",
        err instanceof Error ? err.message : "Could not export video."
      );
    } finally {
      setExporting(false);
    }
  };

  const isLocalMobile = ENV.isLocalMode && Platform.OS !== "web";

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Download Timeline Video</Text>
              <Text style={styles.subtitle}>
                Filter by speed, calendar dates & images
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#ffffff" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 16 }}>
            {validationError ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={16} color="#fb7185" />
                <Text style={styles.errorText}>{validationError}</Text>
              </View>
            ) : null}

            {/* 1. Speed / Time Selection */}
            <View style={styles.section}>
              <View style={styles.rowBetween}>
                <Text style={styles.label}>Playback Speed (0.1× – 10×)</Text>
                <Text style={styles.badgeText}>
                  {speedRate}× ({Number((1 / speedRate).toFixed(2))}s / photo)
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}
              >
                {SPEED_OPTIONS.map((rate) => {
                  const active = speedRate === rate;
                  return (
                    <TouchableOpacity
                      key={rate}
                      onPress={() => setSpeedRate(rate)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {rate}×
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* 2. World-Class Calendar Range Picker with Include/Exclude Days */}
            <View style={styles.section}>
              <Text style={styles.label}>Select Dates (Include / Exclude)</Text>
              <RangeCalendar
                startDate={startDate}
                endDate={effectiveEnd}
                onChangeRange={(s, e) => {
                  setValidationError("");
                  setStartDate(s);
                  setEndDate(e);
                  setExcludedDates((prev) => prev.filter((d) => d >= s && d <= e));
                }}
                excludedDates={excludedDates}
                onToggleExcludeDate={toggleExcludeDate}
                dotDates={photoDateSet}
                dark
                presets={[{ label: "Last 7", onPress: applyLast7 }]}
                onResetAll={applyAllDates}
              />
            </View>

            {/* 3. Individual Image Selection */}
            <View style={styles.section}>
              <View style={styles.rowBetween}>
                <Text style={styles.label}>
                  Select Photos ({finalFrames.length} / {dateFilteredItems.length})
                </Text>
                <TouchableOpacity onPress={toggleAllFiltered} style={styles.linkPill}>
                  <Text style={styles.linkText}>
                    {allFilteredSelected ? "Clear all" : "Select all"}
                  </Text>
                </TouchableOpacity>
              </View>

              {dateFilteredItems.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="images-outline" size={22} color="#64748b" />
                  <Text style={styles.emptyText}>
                    No photos logged in this date range. Dates with a green dot have photos.
                  </Text>
                </View>
              ) : (
                <View style={styles.grid}>
                  {dateFilteredItems.map((item) => {
                    const checked = selectedIds.includes(item.id);
                    return (
                      <TouchableOpacity
                        key={item.id}
                        activeOpacity={0.85}
                        onPress={() => toggleItem(item.id)}
                        style={[styles.thumbWrap, checked && styles.thumbSelected]}
                      >
                        <Image
                          source={{ uri: item.photoUrl }}
                          style={styles.thumbImg}
                          resizeMode="cover"
                        />
                        <View
                          style={[
                            styles.checkCircle,
                            checked ? styles.checkOn : styles.checkOff,
                          ]}
                        >
                          {checked ? (
                            <Ionicons name="checkmark" size={13} color="#ffffff" />
                          ) : null}
                        </View>
                        <View style={styles.dateTag}>
                          <Text style={styles.dateTagText}>
                            {formatShortDate(item.date)}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Summary Preview */}
            <View style={styles.summaryBox}>
              <Ionicons name="film-outline" size={18} color="#10b981" />
              <Text style={styles.summaryText}>
                {finalFrames.length} photos @ {speedRate}× ≈{" "}
                <Text style={{ color: "#34d399", fontWeight: "800" }}>
                  {estDurationSec}s
                </Text>{" "}
                {isLocalMobile ? "album export" : "video"}
              </Text>
            </View>

            {isLocalMobile ? (
              <Text style={styles.localNote}>
                Local offline mode saves your selected ordered photos to a dedicated Gallery album. Full H.264 MP4 rendering uses the backend FFmpeg encoder in Web mode (or browser mode).
              </Text>
            ) : null}
          </ScrollView>

          <TouchableOpacity
            onPress={handleExport}
            disabled={exporting}
            activeOpacity={0.85}
            style={[styles.exportBtn, exporting && { opacity: 0.6 }]}
          >
            {exporting ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <>
                <Ionicons name="download-outline" size={20} color="#ffffff" />
                <Text style={styles.exportText}>
                  {isLocalMobile ? "Save Selected to Gallery" : `Download ${speedRate}× Video`}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "92%",
    backgroundColor: "#0f172a",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: "#1e293b",
    padding: 18,
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  title: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "800",
  },
  subtitle: {
    color: "#94a3b8",
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    height: 36,
    width: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(244,63,94,0.16)",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  errorText: {
    flex: 1,
    color: "#fda4af",
    fontSize: 12,
    fontWeight: "600",
  },
  section: {
    gap: 8,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    color: "#f8fafc",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  badgeText: {
    color: "#34d399",
    fontSize: 11,
    fontWeight: "700",
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: "#1e293b",
    borderWidth: 1,
    borderColor: "#334155",
  },
  chipActive: {
    backgroundColor: "#10b981",
    borderColor: "#10b981",
  },
  chipText: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "700",
  },
  chipTextActive: {
    color: "#ffffff",
  },
  linkPill: {
    backgroundColor: "rgba(99,102,241,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  linkText: {
    color: "#a5b4fc",
    fontSize: 11,
    fontWeight: "700",
  },
  emptyBox: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 18,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#334155",
    backgroundColor: "#1e293b",
  },
  emptyText: {
    color: "#94a3b8",
    fontSize: 12,
    textAlign: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  thumbWrap: {
    width: "23%",
    aspectRatio: 1,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#334155",
  },
  thumbSelected: {
    borderColor: "#10b981",
  },
  thumbImg: {
    width: "100%",
    height: "100%",
  },
  checkCircle: {
    position: "absolute",
    top: 4,
    right: 4,
    height: 20,
    width: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  checkOn: {
    backgroundColor: "#10b981",
  },
  checkOff: {
    backgroundColor: "rgba(0,0,0,0.5)",
    borderWidth: 1,
    borderColor: "#ffffff",
  },
  dateTag: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0,0,0,0.62)",
    paddingVertical: 2,
    alignItems: "center",
  },
  dateTagText: {
    color: "#ffffff",
    fontSize: 9,
    fontWeight: "700",
  },
  summaryBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#1e293b",
    padding: 12,
    borderRadius: 14,
  },
  summaryText: {
    color: "#e2e8f0",
    fontSize: 13,
    fontWeight: "600",
  },
  localNote: {
    color: "#94a3b8",
    fontSize: 11,
    lineHeight: 16,
  },
  exportBtn: {
    height: 50,
    borderRadius: 16,
    backgroundColor: "#10b981",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  exportText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "800",
  },
});
