import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  Image,
  Modal,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { STATUS_META } from "../constants/fitness";
import type { PhotoGalleryItem, WeightUnit } from "../types";
import { formatDateTime, formatShortDate } from "../utils/date";
import { ImageViewerModal } from "./ImageViewerModal";
import { VideoExportModal } from "./VideoExportModal";

interface PhotoTimelinePlayerProps {
  visible: boolean;
  challengeId?: string;
  challengeStartDate?: string;
  challengeEndDate?: string;
  items: PhotoGalleryItem[];
  initialIndex?: number;
  challengeName: string;
  unit: WeightUnit;
  onClose: () => void;
}

// Base rate: 1× = 1 second per photo (intervalMs = 1000 / rate)
const SPEED_OPTIONS = [0.1, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function PhotoTimelinePlayer({
  visible,
  challengeId = "",
  challengeStartDate,
  challengeEndDate,
  items,
  initialIndex = 0,
  challengeName,
  unit,
  onClose,
}: PhotoTimelinePlayerProps) {
  // Always sorted chronologically by exact photo adding dateTime
  const sortedItems = useMemo(
    () =>
      [...items].sort(
        (a, b) => new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime()
      ),
    [items]
  );

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedRate, setSpeedRate] = useState<number>(1);
  const [showSpeedPicker, setShowSpeedPicker] = useState(false);
  const [sliderWidth, setSliderWidth] = useState(260);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const intervalMs = Math.max(80, Math.round(1000 / speedRate));

  const sliderWidthRef = useRef(sliderWidth);
  sliderWidthRef.current = sliderWidth;
  const maxIndexRef = useRef(Math.max(0, sortedItems.length - 1));
  maxIndexRef.current = Math.max(0, sortedItems.length - 1);

  useEffect(() => {
    if (visible) {
      const clamped = Math.max(0, Math.min(initialIndex, Math.max(0, sortedItems.length - 1)));
      setIndex(clamped);
      setPlaying(false);
      setShowSpeedPicker(false);
      setZoomOpen(false);
    }
  }, [visible, initialIndex, sortedItems.length]);

  useEffect(() => {
    if (!visible || !playing || zoomOpen || sortedItems.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => {
        if (prev >= sortedItems.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [visible, playing, zoomOpen, intervalMs, sortedItems.length]);

  const jumpToTouchX = (locationX: number) => {
    const maxIdx = maxIndexRef.current;
    if (maxIdx <= 0) return;
    const ratio = Math.max(0, Math.min(1, locationX / Math.max(1, sliderWidthRef.current)));
    const targetIdx = Math.round(ratio * maxIdx);
    setIndex(targetIdx);
  };

  const sliderResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        setPlaying(false);
        jumpToTouchX(evt.nativeEvent.locationX);
      },
      onPanResponderMove: (evt) => {
        jumpToTouchX(evt.nativeEvent.locationX);
      },
    })
  ).current;

  const current = sortedItems[index];
  const progressPct =
    sortedItems.length <= 1 ? 100 : (index / (sortedItems.length - 1)) * 100;
  const { width, height } = Dimensions.get("window");

  const handleTogglePlay = () => {
    if (sortedItems.length <= 1) return;
    if (!playing && index >= sortedItems.length - 1) {
      setIndex(0);
    }
    setPlaying((p) => !p);
  };

  const toggleSpeedPicker = () => {
    setShowSpeedPicker((prev) => !prev);
  };

  if (!visible || !current) return null;

  const meta = STATUS_META[current.status];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={styles.backdrop}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.title} numberOfLines={1}>
              {challengeName} Timeline
            </Text>
            <Text style={styles.subtitle}>
              Added {formatDateTime(current.addedAt)}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              setPlaying(false);
              setExportOpen(true);
            }}
            style={[styles.iconBtn, { marginRight: 8, backgroundColor: "#10b981" }]}
            accessibilityLabel="Download video to gallery"
          >
            <Ionicons name="download-outline" size={20} color="#ffffff" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              setPlaying(false);
              setZoomOpen(true);
            }}
            style={[styles.iconBtn, { marginRight: 8 }]}
            accessibilityLabel="Zoom photo"
          >
            <Ionicons name="expand-outline" size={20} color="#ffffff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
            <Ionicons name="close" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>

        {/* Image frame (tap to zoom) */}
        <TouchableOpacity
          activeOpacity={0.95}
          onPress={() => {
            setPlaying(false);
            setZoomOpen(true);
          }}
          style={styles.stage}
        >
          <Image
            source={{ uri: current.photoUrl }}
            resizeMode="contain"
            style={{ width: width - 16, height: height * 0.56, borderRadius: 16 }}
          />
          <View style={styles.counterPill}>
            <Text style={styles.counterText}>
              {index + 1} / {sortedItems.length}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Metadata Panel */}
        <View style={styles.metaCard}>
          <View style={styles.metaRow}>
            <View style={[styles.statusBadge, { backgroundColor: meta.color + "28" }]}>
              <Ionicons name={meta.icon} size={13} color={meta.color} />
              <Text style={[styles.statusText, { color: meta.color }]}>
                {meta.label}
              </Text>
            </View>
            <Text style={styles.dateLabel}>{formatShortDate(current.date)}</Text>
            {current.weight !== null ? (
              <Text style={styles.weightLabel}>
                {current.weight} {unit}
              </Text>
            ) : null}
          </View>
          {current.note ? (
            <Text style={styles.noteText} numberOfLines={2}>
              {current.note}
            </Text>
          ) : null}
        </View>

        {/* Interactive Scrubber Slider */}
        <View style={styles.sliderSection}>
          <View
            onLayout={(e) => setSliderWidth(e.nativeEvent.layout.width)}
            style={styles.sliderTrackHit}
            {...sliderResponder.panHandlers}
          >
            <View style={styles.sliderTrack}>
              <View style={[styles.sliderFill, { width: `${progressPct}%` }]} />
              <View
                style={[
                  styles.sliderThumb,
                  {
                    left: `${progressPct}%`,
                    marginLeft: -9,
                  },
                ]}
              />
            </View>
          </View>
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderTime}>
              {formatShortDate(sortedItems[0].date)}
            </Text>
            <Text style={styles.sliderTime}>
              {formatShortDate(sortedItems[sortedItems.length - 1].date)}
            </Text>
          </View>
        </View>

        {/* Speed Picker (0.1× to 10×) */}
        {showSpeedPicker ? (
          <View style={styles.speedBar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6, paddingHorizontal: 4 }}
            >
              {SPEED_OPTIONS.map((rate) => {
                const active = speedRate === rate;
                return (
                  <TouchableOpacity
                    key={rate}
                    onPress={() => {
                      setSpeedRate(rate);
                      setShowSpeedPicker(false);
                    }}
                    style={[styles.speedChip, active && styles.speedChipActive]}
                  >
                    <Text style={[styles.speedChipText, active && styles.speedChipTextActive]}>
                      {rate}×
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        {/* Transport Controls */}
        <View style={styles.controls}>
          <TouchableOpacity onPress={toggleSpeedPicker} style={styles.speedBtn}>
            <Text style={styles.speedText}>{speedRate}×</Text>
          </TouchableOpacity>

          <TouchableOpacity
            disabled={index === 0}
            onPress={() => {
              setPlaying(false);
              setIndex((i) => Math.max(0, i - 1));
            }}
            style={[styles.navBtn, index === 0 && styles.disabled]}
          >
            <Ionicons name="play-skip-back" size={22} color="#ffffff" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleTogglePlay}
            style={styles.playBtn}
            activeOpacity={0.85}
          >
            <Ionicons
              name={playing ? "pause" : "play"}
              size={28}
              color="#ffffff"
              style={playing ? undefined : { marginLeft: 3 }}
            />
          </TouchableOpacity>

          <TouchableOpacity
            disabled={index >= sortedItems.length - 1}
            onPress={() => {
              setPlaying(false);
              setIndex((i) => Math.min(sortedItems.length - 1, i + 1));
            }}
            style={[
              styles.navBtn,
              index >= sortedItems.length - 1 && styles.disabled,
            ]}
          >
            <Ionicons name="play-skip-forward" size={22} color="#ffffff" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setPlaying(false);
              setZoomOpen(true);
            }}
            style={styles.speedBtn}
          >
            <Ionicons name="search" size={16} color="#ffffff" />
          </TouchableOpacity>
        </View>

        <ImageViewerModal
          visible={zoomOpen}
          images={sortedItems.map((i) => i.photoUrl)}
          initialIndex={index}
          title={`${challengeName} (${formatShortDate(current.date)})`}
          subtitle={`Added ${formatDateTime(current.addedAt)}`}
          onClose={() => setZoomOpen(false)}
        />

        <VideoExportModal
          visible={exportOpen}
          challengeId={challengeId}
          challengeName={challengeName}
          challengeStartDate={challengeStartDate}
          challengeEndDate={challengeEndDate}
          items={sortedItems}
          initialSpeedRate={speedRate}
          onClose={() => setExportOpen(false)}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "#060a14",
    paddingHorizontal: 16,
    justifyContent: "space-between",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 6,
    paddingBottom: 8,
  },
  title: {
    color: "#ffffff",
    fontSize: 17,
    fontWeight: "800",
  },
  subtitle: {
    color: "#94a3b8",
    fontSize: 12,
    marginTop: 2,
  },
  iconBtn: {
    height: 40,
    width: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  stage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  counterPill: {
    position: "absolute",
    bottom: 12,
    right: 12,
    backgroundColor: "rgba(0,0,0,0.68)",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  counterText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  metaCard: {
    backgroundColor: "rgba(30,41,59,0.75)",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
    gap: 4,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  dateLabel: {
    color: "#f8fafc",
    fontSize: 13,
    fontWeight: "700",
  },
  weightLabel: {
    color: "#34d399",
    fontSize: 13,
    fontWeight: "800",
    marginLeft: "auto",
  },
  noteText: {
    color: "#cbd5e1",
    fontSize: 12,
  },
  sliderSection: {
    paddingVertical: 4,
  },
  sliderTrackHit: {
    height: 32,
    justifyContent: "center",
  },
  sliderTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.22)",
    justifyContent: "center",
  },
  sliderFill: {
    height: 5,
    borderRadius: 3,
    backgroundColor: "#10b981",
  },
  sliderThumb: {
    position: "absolute",
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#ffffff",
    borderWidth: 3,
    borderColor: "#10b981",
  },
  sliderLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  sliderTime: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: "600",
  },
  speedBar: {
    backgroundColor: "rgba(15,23,42,0.92)",
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 6,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  speedChip: {
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 6,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  speedChipActive: {
    backgroundColor: "#10b981",
  },
  speedChipText: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "700",
  },
  speedChipTextActive: {
    color: "#ffffff",
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingTop: 10,
    paddingBottom: 16,
  },
  speedBtn: {
    height: 40,
    minWidth: 48,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  speedText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  navBtn: {
    height: 48,
    width: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  playBtn: {
    height: 62,
    width: 62,
    borderRadius: 31,
    backgroundColor: "#10b981",
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: {
    opacity: 0.35,
  },
});
