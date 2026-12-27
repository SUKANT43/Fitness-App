import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  Dimensions,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

interface ImageViewerModalProps {
  visible: boolean;
  images: string[];
  initialIndex?: number;
  title?: string;
  subtitle?: string;
  onClose: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

export function ImageViewerModal({
  visible,
  images,
  initialIndex = 0,
  title,
  subtitle,
  onClose,
}: ImageViewerModalProps) {
  const { width, height } = Dimensions.get("window");
  const stageHeight = height * 0.72;

  const [index, setIndex] = useState(initialIndex);
  const [displayZoom, setDisplayZoom] = useState(1);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  const updateBadge = useCallback((value: number) => {
    setDisplayZoom(value);
  }, []);

  const resetZoom = useCallback(
    (animated = true) => {
      if (animated) {
        scale.value = withTiming(1, { duration: 180 });
        translateX.value = withTiming(0, { duration: 180 });
        translateY.value = withTiming(0, { duration: 180 });
      } else {
        scale.value = 1;
        translateX.value = 0;
        translateY.value = 0;
      }
      savedScale.value = 1;
      savedX.value = 0;
      savedY.value = 0;
      setDisplayZoom(1);
    },
    [scale, savedScale, translateX, translateY, savedX, savedY]
  );

  const applyButtonZoom = useCallback(
    (next: number) => {
      const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(next.toFixed(2))));
      scale.value = withTiming(clamped, { duration: 180 });
      savedScale.value = clamped;
      if (clamped <= 1) {
        translateX.value = withTiming(0, { duration: 180 });
        translateY.value = withTiming(0, { duration: 180 });
        savedX.value = 0;
        savedY.value = 0;
      } else {
        const maxX = ((clamped - 1) * width) / 2;
        const maxY = ((clamped - 1) * stageHeight) / 2;
        const nx = Math.max(-maxX, Math.min(maxX, translateX.value));
        const ny = Math.max(-maxY, Math.min(maxY, translateY.value));
        translateX.value = withTiming(nx, { duration: 180 });
        translateY.value = withTiming(ny, { duration: 180 });
        savedX.value = nx;
        savedY.value = ny;
      }
      setDisplayZoom(clamped);
    },
    [scale, savedScale, translateX, translateY, savedX, savedY, width, stageHeight]
  );

  useEffect(() => {
    if (visible) {
      const safeIndex = Math.max(0, Math.min(initialIndex, Math.max(0, images.length - 1)));
      setIndex(safeIndex);
      resetZoom(false);
    }
  }, [visible, initialIndex, images.length, resetZoom]);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, savedScale.value * e.scale));
      scale.value = next;
      runOnJS(updateBadge)(next);
    })
    .onEnd(() => {
      const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, scale.value));
      savedScale.value = next;
      if (next <= 1.02) {
        scale.value = withTiming(1, { duration: 180 });
        savedScale.value = 1;
        translateX.value = withTiming(0, { duration: 180 });
        translateY.value = withTiming(0, { duration: 180 });
        savedX.value = 0;
        savedY.value = 0;
        runOnJS(updateBadge)(1);
      } else {
        const maxX = ((next - 1) * width) / 2;
        const maxY = ((next - 1) * stageHeight) / 2;
        const clampedX = Math.max(-maxX, Math.min(maxX, translateX.value));
        const clampedY = Math.max(-maxY, Math.min(maxY, translateY.value));
        translateX.value = withTiming(clampedX, { duration: 150 });
        translateY.value = withTiming(clampedY, { duration: 150 });
        savedX.value = clampedX;
        savedY.value = clampedY;
      }
    });

  const panGesture = Gesture.Pan()
    .averageTouches(true)
    .onUpdate((e) => {
      if (scale.value <= 1.01) return;
      const maxX = ((scale.value - 1) * width) / 2;
      const maxY = ((scale.value - 1) * stageHeight) / 2;
      translateX.value = Math.max(-maxX, Math.min(maxX, savedX.value + e.translationX));
      translateY.value = Math.max(-maxY, Math.min(maxY, savedY.value + e.translationY));
    })
    .onEnd(() => {
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1.15) {
        scale.value = withTiming(1, { duration: 180 });
        translateX.value = withTiming(0, { duration: 180 });
        translateY.value = withTiming(0, { duration: 180 });
        savedScale.value = 1;
        savedX.value = 0;
        savedY.value = 0;
        runOnJS(updateBadge)(1);
      } else {
        scale.value = withTiming(2.5, { duration: 180 });
        savedScale.value = 2.5;
        runOnJS(updateBadge)(2.5);
      }
    });

  const composedGesture = Gesture.Simultaneous(pinchGesture, panGesture, doubleTapGesture);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const currentUrl = images[index] || "";

  if (!visible || images.length === 0) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {/* Separate GestureHandlerRootView is required inside Modal on Android */}
      <GestureHandlerRootView style={styles.backdrop}>
        <SafeAreaView style={styles.safeArea}>
          {/* Top bar */}
          <View style={styles.topBar}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.title} numberOfLines={1}>
                {title || `Image ${index + 1} of ${images.length}`}
              </Text>
              {subtitle ? (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : images.length > 1 ? (
                <Text style={styles.subtitle}>
                  {index + 1} / {images.length}
                </Text>
              ) : null}
            </View>
            <TouchableOpacity onPress={onClose} style={styles.iconBtn} hitSlop={8}>
              <Ionicons name="close" size={24} color="#ffffff" />
            </TouchableOpacity>
          </View>

          {/* Native 60fps Pinch + Pan + Double-Tap Stage (Android, iOS & Web) */}
          <View style={styles.stage}>
            <GestureDetector gesture={composedGesture}>
              <Animated.Image
                key={currentUrl}
                source={{ uri: currentUrl }}
                resizeMode="contain"
                style={[
                  {
                    width,
                    height: stageHeight,
                  },
                  animatedStyle,
                ]}
              />
            </GestureDetector>
          </View>

          {/* Bottom Controls */}
          <View style={styles.bottomBar}>
            {images.length > 1 ? (
              <TouchableOpacity
                disabled={index === 0}
                onPress={() => {
                  setIndex((i) => Math.max(0, i - 1));
                  resetZoom(false);
                }}
                style={[styles.ctrlBtn, index === 0 && styles.disabled]}
              >
                <Ionicons name="chevron-back" size={20} color="#ffffff" />
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              onPress={() => applyButtonZoom(displayZoom - ZOOM_STEP)}
              disabled={displayZoom <= MIN_ZOOM}
              style={[styles.ctrlBtn, displayZoom <= MIN_ZOOM && styles.disabled]}
            >
              <Ionicons name="remove" size={20} color="#ffffff" />
            </TouchableOpacity>

            <TouchableOpacity onPress={() => resetZoom(true)} style={styles.zoomBadge}>
              <Text style={styles.zoomText}>{Math.round(displayZoom * 100)}%</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => applyButtonZoom(displayZoom + ZOOM_STEP)}
              disabled={displayZoom >= MAX_ZOOM}
              style={[styles.ctrlBtn, displayZoom >= MAX_ZOOM && styles.disabled]}
            >
              <Ionicons name="add" size={20} color="#ffffff" />
            </TouchableOpacity>

            {images.length > 1 ? (
              <TouchableOpacity
                disabled={index >= images.length - 1}
                onPress={() => {
                  setIndex((i) => Math.min(images.length - 1, i + 1));
                  resetZoom(false);
                }}
                style={[styles.ctrlBtn, index >= images.length - 1 && styles.disabled]}
              >
                <Ionicons name="chevron-forward" size={20} color="#ffffff" />
              </TouchableOpacity>
            ) : null}
          </View>

          <Text style={styles.hint}>Pinch with two fingers, double-tap, or use + / − to zoom</Text>
        </SafeAreaView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(5, 8, 16, 0.97)",
  },
  safeArea: {
    flex: 1,
    justifyContent: "space-between",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 10,
  },
  title: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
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
    overflow: "hidden",
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingTop: 12,
    paddingBottom: 6,
  },
  ctrlBtn: {
    height: 44,
    width: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  zoomBadge: {
    height: 44,
    minWidth: 74,
    borderRadius: 22,
    backgroundColor: "#10b981",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  zoomText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "800",
  },
  disabled: {
    opacity: 0.35,
  },
  hint: {
    color: "#64748b",
    fontSize: 11,
    textAlign: "center",
    paddingBottom: 14,
  },
});
