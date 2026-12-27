import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Dedicated isolated keys stored separately from the auth session token
const LOCK_ENABLED_KEY = "pulsefit_applock_enabled";
const LOCK_PASSWORD_HASH_KEY = "pulsefit_applock_password_hash";
const LOCK_BIOMETRIC_KEY = "pulsefit_applock_biometric_enabled";

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function hashAppLockPassword(password: string): Promise<string> {
  // Static app-specific salt + SHA-256 via expo-crypto
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `pulsefit-local-lock::${password}`
  );
}

export interface StoredAppLockConfig {
  enabled: boolean;
  passwordHash: string | null;
  biometricEnabled: boolean;
}

export async function loadAppLockConfig(): Promise<StoredAppLockConfig> {
  const [enabledRaw, passwordHash, bioRaw] = await Promise.all([
    getItem(LOCK_ENABLED_KEY),
    getItem(LOCK_PASSWORD_HASH_KEY),
    getItem(LOCK_BIOMETRIC_KEY),
  ]);
  return {
    enabled: enabledRaw === "true" && Boolean(passwordHash),
    passwordHash,
    biometricEnabled: bioRaw === "true",
  };
}

export async function saveAppLockPassword(password: string): Promise<string> {
  const hash = await hashAppLockPassword(password);
  await Promise.all([
    setItem(LOCK_PASSWORD_HASH_KEY, hash),
    setItem(LOCK_ENABLED_KEY, "true"),
  ]);
  return hash;
}

export async function setAppLockBiometric(enabled: boolean): Promise<void> {
  await setItem(LOCK_BIOMETRIC_KEY, enabled ? "true" : "false");
}

export async function clearAppLockStorage(): Promise<void> {
  await Promise.all([
    deleteItem(LOCK_ENABLED_KEY),
    deleteItem(LOCK_PASSWORD_HASH_KEY),
    deleteItem(LOCK_BIOMETRIC_KEY),
  ]);
}
