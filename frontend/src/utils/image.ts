import * as ImagePicker from "expo-image-picker";
import { Alert, Platform } from "react-native";
import {
  beginExternalActivity,
  endExternalActivity,
} from "../context/AppLockContext";
import type { PickedImage } from "../types";

function assetToPickedImage(asset: ImagePicker.ImagePickerAsset): PickedImage {
  const uri = asset.uri;
  const fallbackExt = uri.split(".").pop()?.split("?")[0]?.toLowerCase() || "jpg";
  const ext = fallbackExt === "jpeg" ? "jpg" : fallbackExt;
  const name = asset.fileName || `photo-${Date.now()}.${ext}`;
  const type = asset.mimeType || (ext === "png" ? "image/png" : "image/jpeg");
  return { uri, name, type };
}

function assetToPickedVideo(asset: ImagePicker.ImagePickerAsset): PickedImage {
  const uri = asset.uri;
  const fallbackExt = uri.split(".").pop()?.split("?")[0]?.toLowerCase() || "mp4";
  const name = asset.fileName || `video-${Date.now()}.${fallbackExt}`;
  const type =
    asset.mimeType ||
    (fallbackExt === "mov" ? "video/quicktime" : fallbackExt === "webm" ? "video/webm" : "video/mp4");
  return { uri, name, type };
}

export async function pickImageFromLibrary(): Promise<PickedImage | null> {
  beginExternalActivity();
  try {
    if (Platform.OS !== "web") {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission needed", "Please allow photo library access to upload images.");
        return null;
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) {
      return null;
    }

    return assetToPickedImage(result.assets[0]);
  } finally {
    endExternalActivity(2500);
  }
}

export async function pickImageFromCamera(): Promise<PickedImage | null> {
  if (Platform.OS === "web") {
    return pickImageFromLibrary();
  }

  beginExternalActivity();
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission needed", "Please allow camera access to take a progress photo.");
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) {
      return null;
    }

    return assetToPickedImage(result.assets[0]);
  } finally {
    endExternalActivity(2500);
  }
}

export async function pickVideoFromLibrary(): Promise<PickedImage | null> {
  beginExternalActivity();
  try {
    if (Platform.OS !== "web") {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission needed", "Please allow media library access to upload videos.");
        return null;
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["videos"],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) {
      return null;
    }

    return assetToPickedVideo(result.assets[0]);
  } finally {
    endExternalActivity(2500);
  }
}

export async function pickVideoFromCamera(): Promise<PickedImage | null> {
  if (Platform.OS === "web") {
    return pickVideoFromLibrary();
  }

  beginExternalActivity();
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission needed", "Please allow camera access to record a workout video.");
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["videos"],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) {
      return null;
    }

    return assetToPickedVideo(result.assets[0]);
  } finally {
    endExternalActivity(2500);
  }
}

export function appendImageToFormData(
  formData: FormData,
  fieldName: string,
  image: PickedImage
): void {
  // React Native FormData expects { uri, name, type }
  formData.append(fieldName, {
    uri: image.uri,
    name: image.name,
    type: image.type,
  } as unknown as Blob);
}
