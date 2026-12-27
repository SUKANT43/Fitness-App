import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../context/ThemeContext";
import type { PickedImage } from "../types";
import { pickImageFromCamera, pickImageFromLibrary } from "../utils/image";
import { ImageViewerModal } from "./ImageViewerModal";

interface MultiImagePickerBoxProps {
  label?: string;
  maxImages?: number;
  existingUrls: string[];
  newImages: PickedImage[];
  onRemoveExisting: (url: string) => void;
  onAddNew: (image: PickedImage) => void;
  onRemoveNew: (index: number) => void;
}

export function MultiImagePickerBox({
  label = "Exercise Images",
  maxImages = 5,
  existingUrls,
  newImages,
  onRemoveExisting,
  onAddNew,
  onRemoveNew,
}: MultiImagePickerBoxProps) {
  const { colors } = useTheme();
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const allPreviewUrls = [...existingUrls, ...newImages.map((img) => img.uri)];
  const total = existingUrls.length + newImages.length;
  const remaining = Math.max(0, maxImages - total);

  const handleGallery = async () => {
    if (remaining <= 0) return;
    const img = await pickImageFromLibrary();
    if (img) onAddNew(img);
  };

  const handleCamera = async () => {
    if (remaining <= 0) return;
    const img = await pickImageFromCamera();
    if (img) onAddNew(img);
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
          style={{ backgroundColor: total >= maxImages ? "#f59e0b22" : colors.surfaceAlt }}
        >
          <Text
            className="text-[11px] font-bold"
            style={{ color: total >= maxImages ? "#f59e0b" : colors.primary }}
          >
            {total} / {maxImages}
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 10, alignItems: "center" }}
      >
        {existingUrls.map((url, idx) => (
          <View key={url} className="relative h-28 w-24 overflow-hidden rounded-2xl border" style={{ borderColor: colors.border }}>
            <TouchableOpacity activeOpacity={0.9} onPress={() => setViewerIndex(idx)} className="h-full w-full">
              <Image source={{ uri: url }} className="h-full w-full" resizeMode="cover" />
            </TouchableOpacity>
            <View className="absolute bottom-1.5 left-1.5 rounded-full bg-black/65 px-2 py-0.5">
              <Text className="text-[10px] font-bold text-white">#{idx + 1}</Text>
            </View>
            <TouchableOpacity
              onPress={() => onRemoveExisting(url)}
              className="absolute right-1.5 top-1.5 h-6 w-6 items-center justify-center rounded-full bg-rose-500"
            >
              <Ionicons name="close" size={14} color="#ffffff" />
            </TouchableOpacity>
          </View>
        ))}

        {newImages.map((img, idx) => (
          <View
            key={`${img.uri}-${idx}`}
            className="relative h-28 w-24 overflow-hidden rounded-2xl border"
            style={{ borderColor: colors.primary }}
          >
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setViewerIndex(existingUrls.length + idx)}
              className="h-full w-full"
            >
              <Image source={{ uri: img.uri }} className="h-full w-full" resizeMode="cover" />
            </TouchableOpacity>
            <View className="absolute bottom-1.5 left-1.5 rounded-full bg-emerald-600/85 px-2 py-0.5">
              <Text className="text-[10px] font-bold text-white">
                #{existingUrls.length + idx + 1}
              </Text>
            </View>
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
              <Ionicons name="images-outline" size={14} color={colors.primary} />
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
              <Ionicons name="camera-outline" size={14} color={colors.accent} />
              <Text className="text-[11px] font-semibold" style={{ color: colors.text }}>
                Camera
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>

      <ImageViewerModal
        visible={viewerIndex !== null}
        images={allPreviewUrls}
        initialIndex={viewerIndex ?? 0}
        title={label}
        onClose={() => setViewerIndex(null)}
      />
    </View>
  );
}
