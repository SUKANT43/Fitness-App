import * as LocalAuthentication from "expo-local-authentication";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState, type AppStateStatus, Platform } from "react-native";
import {
  clearAppLockStorage,
  hashAppLockPassword,
  loadAppLockConfig,
  saveAppLockPassword,
  setAppLockBiometric,
} from "../utils/appLock.storage";

// Module-level suppression so non-React utilities (e.g. image picker) can prevent
// accidental app re-lock while the OS camera/gallery/permission dialog is open.
let externalActivityActive = false;
let suppressLockUntil = 0;

export function beginExternalActivity(): void {
  externalActivityActive = true;
  suppressLockUntil = Date.now() + 10_000;
}

export function endExternalActivity(graceMs = 2000): void {
  externalActivityActive = false;
  suppressLockUntil = Date.now() + graceMs;
}

interface AppLockContextValue {
  isReady: boolean;
  isEnabled: boolean;
  isLocked: boolean;
  biometricAvailable: boolean;
  biometricEnabled: boolean;
  enableOrChangePassword: (password: string) => Promise<void>;
  disableAppLock: () => Promise<void>;
  toggleBiometric: (enabled: boolean) => Promise<boolean>;
  unlockWithPassword: (password: string) => Promise<boolean>;
  unlockWithBiometric: () => Promise<boolean>;
  lockNow: () => void;
}

const AppLockContext = createContext<AppLockContextValue | null>(null);

export function AppLockProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [passwordHash, setPasswordHash] = useState<string | null>(null);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const appStateRef = useRef<AppStateStatus>(
    (AppState.currentState || "active") as AppStateStatus
  );
  const backgroundedAtRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const config = await loadAppLockConfig();
        let canUseBiometrics = false;
        if (Platform.OS !== "web") {
          const [hasHardware, isEnrolled] = await Promise.all([
            LocalAuthentication.hasHardwareAsync(),
            LocalAuthentication.isEnrolledAsync(),
          ]);
          canUseBiometrics = hasHardware && isEnrolled;
        }
        if (!active) return;
        setBiometricAvailable(canUseBiometrics);
        setPasswordHash(config.passwordHash);
        setIsEnabled(config.enabled);
        setBiometricEnabled(config.biometricEnabled && canUseBiometrics);
        setIsLocked(config.enabled);
      } finally {
        if (active) setIsReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Only re-lock after returning from a genuine background pause,
  // never when an OS picker/camera/biometric prompt temporarily hides the app.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      const prev = appStateRef.current;
      appStateRef.current = nextState;

      if (nextState === "background") {
        if (!externalActivityActive && Date.now() >= suppressLockUntil) {
          backgroundedAtRef.current = Date.now();
        } else {
          backgroundedAtRef.current = null;
        }
        return;
      }

      if (nextState === "active" && prev === "background") {
        const bgAt = backgroundedAtRef.current;
        backgroundedAtRef.current = null;

        if (
          isEnabled &&
          bgAt !== null &&
          !externalActivityActive &&
          Date.now() >= suppressLockUntil &&
          Date.now() - bgAt > 1500
        ) {
          setIsLocked(true);
        }
      }
    });
    return () => subscription.remove();
  }, [isEnabled]);

  const enableOrChangePassword = useCallback(async (password: string) => {
    const hash = await saveAppLockPassword(password);
    setPasswordHash(hash);
    setIsEnabled(true);
    setIsLocked(false);
  }, []);

  const disableAppLock = useCallback(async () => {
    await clearAppLockStorage();
    setPasswordHash(null);
    setIsEnabled(false);
    setBiometricEnabled(false);
    setIsLocked(false);
  }, []);

  const toggleBiometric = useCallback(
    async (enabled: boolean): Promise<boolean> => {
      if (Platform.OS === "web") return false;
      if (enabled) {
        const [hasHardware, isEnrolled] = await Promise.all([
          LocalAuthentication.hasHardwareAsync(),
          LocalAuthentication.isEnrolledAsync(),
        ]);
        if (!hasHardware || !isEnrolled) {
          return false;
        }
        beginExternalActivity();
        try {
          const check = await LocalAuthentication.authenticateAsync({
            promptMessage: "Confirm fingerprint to enable App Lock",
            cancelLabel: "Cancel",
            fallbackLabel: "Use App Password",
          });
          if (!check.success) return false;
        } finally {
          endExternalActivity(1500);
        }
      }
      await setAppLockBiometric(enabled);
      setBiometricEnabled(enabled);
      return true;
    },
    []
  );

  const unlockWithPassword = useCallback(
    async (password: string): Promise<boolean> => {
      if (!passwordHash) return false;
      const candidate = await hashAppLockPassword(password);
      if (candidate === passwordHash) {
        setIsLocked(false);
        return true;
      }
      return false;
    },
    [passwordHash]
  );

  const unlockWithBiometric = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === "web" || !biometricEnabled) return false;
    beginExternalActivity();
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock PulseFit",
        cancelLabel: "Use Password",
        fallbackLabel: "Use App Password",
        disableDeviceFallback: false,
      });
      if (result.success) {
        setIsLocked(false);
        return true;
      }
      return false;
    } finally {
      endExternalActivity(1500);
    }
  }, [biometricEnabled]);

  const lockNow = useCallback(() => {
    if (isEnabled) setIsLocked(true);
  }, [isEnabled]);

  const value = useMemo<AppLockContextValue>(
    () => ({
      isReady,
      isEnabled,
      isLocked,
      biometricAvailable,
      biometricEnabled,
      enableOrChangePassword,
      disableAppLock,
      toggleBiometric,
      unlockWithPassword,
      unlockWithBiometric,
      lockNow,
    }),
    [
      isReady,
      isEnabled,
      isLocked,
      biometricAvailable,
      biometricEnabled,
      enableOrChangePassword,
      disableAppLock,
      toggleBiometric,
      unlockWithPassword,
      unlockWithBiometric,
      lockNow,
    ]
  );

  return <AppLockContext.Provider value={value}>{children}</AppLockContext.Provider>;
}

export function useAppLock(): AppLockContextValue {
  const ctx = useContext(AppLockContext);
  if (!ctx) {
    throw new Error("useAppLock must be used inside AppLockProvider");
  }
  return ctx;
}
