import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../context/ThemeContext";
import type { PickedImage } from "../types";
import { pickImageFromCamera, pickImageFromLibrary } from "../utils/image";

interface ImagePickerBoxProps {
  label: string;
  existingUrl?: string;
  pickedImage?: PickedImage | null;
  onChange: (image: PickedImage | null) => void;
  allowCamera?: boolean;
  height?: number;
}

export function ImagePickerBox({
  label,
  existingUrl,
  pickedImage,
  onChange,
  allowCamera = true,
  height = 148,
}: ImagePickerBoxProps) {
  const { colors } = useTheme();
  const previewUri = pickedImage?.uri || existingUrl || "";

  const handleGallery = async () => {
    const img = await pickImageFromLibrary();
    if (img) onChange(img);
  };

  const handleCamera = async () => {
    const img = await pickImageFromCamera();
    if (img) onChange(img);
  };

  return (
    <View className="flex-1 gap-1.5">
      <Text
        className="text-xs font-semibold uppercase tracking-wide"
        style={{ color: colors.textMuted }}
      >
        {label}
      </Text>
      <View
        className="overflow-hidden rounded-2xl border border-dashed"
        style={{
          height,
          backgroundColor: colors.surfaceAlt,
          borderColor: previewUri ? colors.primary : colors.border,
        }}
      >
        {previewUri ? (
          <View className="relative h-full w-full">
            <Image source={{ uri: previewUri }} className="h-full w-full" resizeMode="cover" />
            <View className="absolute bottom-2 right-2 flex-row gap-1.5">
              {allowCamera ? (
                <TouchableOpacity
                  onPress={handleCamera}
                  className="h-8 w-8 items-center justify-center rounded-full bg-black/65"
                >
                  <Ionicons name="camera-outline" size={16} color="#ffffff" />
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                onPress={handleGallery}
                className="h-8 w-8 items-center justify-center rounded-full bg-black/65"
              >
                <Ionicons name="images-outline" size={16} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View className="h-full items-center justify-center gap-2 px-3">
            <Ionicons name="cloud-upload-outline" size={24} color={colors.textSubtle} />
            <View className="flex-row gap-2">
              <TouchableOpacity
                onPress={handleGallery}
                activeOpacity={0.8}
                className="flex-row items-center gap-1 rounded-xl px-3 py-1.5"
                style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
              >
                <Ionicons name="images-outline" size={14} color={colors.primary} />
                <Text className="text-xs font-semibold" style={{ color: colors.text }}>
                  Gallery
                </Text>
              </TouchableOpacity>
              {allowCamera ? (
                <TouchableOpacity
                  onPress={handleCamera}
                  activeOpacity={0.8}
                  className="flex-row items-center gap-1 rounded-xl px-3 py-1.5"
                  style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
                >
                  <Ionicons name="camera-outline" size={14} color={colors.accent} />
                  <Text className="text-xs font-semibold" style={{ color: colors.text }}>
                    Camera
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
