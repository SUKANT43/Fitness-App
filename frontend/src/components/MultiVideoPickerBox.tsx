import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../context/ThemeContext";
import type { PickedImage } from "../types";
import { pickVideoFromCamera, pickVideoFromLibrary } from "../utils/image";
import { VideoViewerModal } from "./VideoViewerModal";

interface MultiVideoPickerBoxProps {
  label?: string;
  maxVideos?: number;
  existingUrls: string[];
  newVideos: PickedImage[];
  onRemoveExisting: (url: string) => void;
  onAddNew: (video: PickedImage) => void;
  onRemoveNew: (index: number) => void;
}

export function MultiVideoPickerBox({
  label = "Daily Log Videos",
  maxVideos = 2,
  existingUrls,
  newVideos,
  onRemoveExisting,
  onAddNew,
  onRemoveNew,
}: MultiVideoPickerBoxProps) {
  const { colors } = useTheme();
  const [viewerUri, setViewerUri] = useState<string | null>(null);
  const total = existingUrls.length + newVideos.length;
  const remaining = Math.max(0, maxVideos - total);

  const handleGallery = async () => {
    if (remaining <= 0) return;
    const vid = await pickVideoFromLibrary();
    if (vid) onAddNew(vid);
  };

  const handleCamera = async () => {
    if (remaining <= 0) return;
    const vid = await pickVideoFromCamera();
    if (vid) onAddNew(vid);
  };

  return (
    <View className="gap-2.5">
      <View className="flex-row items-center justify-between">
        <Text
          className="text-xs font-semibold uppercase tracking-wide"
          style={{ color: colors.textMuted }}
        >
          {label}
        </Text>
        <View
          className="rounded-full px-2.5 py-0.5"
          style={{ backgroundColor: total >= maxVideos ? "#f59e0b22" : colors.surfaceAlt }}
        >
          <Text
            className="text-[11px] font-bold"
            style={{ color: total >= maxVideos ? "#f59e0b" : colors.accent }}
          >
            {total} / {maxVideos}
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 10, alignItems: "center" }}
      >
        {existingUrls.map((url, idx) => (
          <View
            key={url}
            className="relative h-28 w-28 overflow-hidden rounded-2xl border"
            style={{ borderColor: colors.accent, backgroundColor: colors.surfaceAlt }}
          >
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setViewerUri(url)}
              className="h-full w-full items-center justify-center gap-1"
            >
              <View className="h-11 w-11 items-center justify-center rounded-full bg-indigo-500/85">
                <Ionicons name="play" size={22} color="#ffffff" style={{ marginLeft: 2 }} />
              </View>
              <Text className="text-[10px] font-bold" style={{ color: colors.text }}>
                Video #{idx + 1}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onRemoveExisting(url)}
              className="absolute right-1.5 top-1.5 h-6 w-6 items-center justify-center rounded-full bg-rose-500"
            >
              <Ionicons name="close" size={14} color="#ffffff" />
            </TouchableOpacity>
          </View>
        ))}

        {newVideos.map((vid, idx) => (
          <View
            key={`${vid.uri}-${idx}`}
            className="relative h-28 w-28 overflow-hidden rounded-2xl border"
            style={{ borderColor: colors.primary, backgroundColor: colors.surfaceAlt }}
          >
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setViewerUri(vid.uri)}
              className="h-full w-full items-center justify-center gap-1"
            >
              <View className="h-11 w-11 items-center justify-center rounded-full bg-emerald-500/90">
                <Ionicons name="play" size={22} color="#ffffff" style={{ marginLeft: 2 }} />
              </View>
              <Text className="text-[10px] font-bold" style={{ color: colors.text }}>
                New #{existingUrls.length + idx + 1}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onRemoveNew(idx)}
              className="absolute right-1.5 top-1.5 h-6 w-6 items-center justify-center rounded-full bg-rose-500"
            >
              <Ionicons name="close" size={14} color="#ffffff" />
            </TouchableOpacity>
          </View>
        ))}

        {remaining > 0 ? (
          <View
            className="h-28 w-28 items-center justify-center gap-2 rounded-2xl border border-dashed px-2"
            style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.border }}
          >
            <TouchableOpacity
              onPress={handleGallery}
              activeOpacity={0.8}
              className="w-full flex-row items-center justify-center gap-1 rounded-xl py-1.5"
              style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
            >
              <Ionicons name="videocam-outline" size={14} color={colors.accent} />
              <Text className="text-[11px] font-semibold" style={{ color: colors.text }}>
                Gallery
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleCamera}
              activeOpacity={0.8}
              className="w-full flex-row items-center justify-center gap-1 rounded-xl py-1.5"
              style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
            >
              <Ionicons name="recording-outline" size={14} color="#f43f5e" />
              <Text className="text-[11px] font-semibold" style={{ color: colors.text }}>
                Record
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>

      <VideoViewerModal
        visible={Boolean(viewerUri)}
        uri={viewerUri || ""}
        title={label}
        subtitle="Pinch or double-tap to zoom in / zoom out"
        onClose={() => setViewerUri(null)}
      />
    </View>
  );
}
