import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Input } from "../components/Input";
import { ThemeToggle } from "../components/ThemeToggle";
import { useAppLock } from "../context/AppLockContext";
import { useTheme } from "../context/ThemeContext";

export function AppLockScreen() {
  const { biometricEnabled, unlockWithBiometric, unlockWithPassword } = useAppLock();
  const { colors } = useTheme();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (biometricEnabled) {
      void unlockWithBiometric();
    }
  }, [biometricEnabled, unlockWithBiometric]);

  const handleUnlock = async () => {
    setError("");
    if (!password) {
      setError("Enter your app lock password.");
      return;
    }
    setChecking(true);
    try {
      const ok = await unlockWithPassword(password);
      if (!ok) {
        setError("Incorrect app password. Try again.");
        setPassword("");
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.bg }}>
      <KeyboardAvoidingView
        className="flex-1 justify-center p-5"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="absolute right-5 top-3">
          <ThemeToggle />
        </View>

        <View className="mb-7 items-center">
          <LinearGradient
            colors={["#10b981", "#6366f1"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              width: 68,
              height: 68,
              borderRadius: 22,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 14,
            }}
          >
            <Ionicons name="lock-closed" size={32} color="#ffffff" />
          </LinearGradient>
          <Text className="text-2xl font-extrabold" style={{ color: colors.text }}>
            PulseFit Locked
          </Text>
          <Text className="mt-1 text-center text-xs" style={{ color: colors.textMuted }}>
            Enter your separate app lock password or use fingerprint
          </Text>
        </View>

        <Card className="gap-4 p-5">
          {error ? (
            <View className="flex-row items-center gap-2 rounded-2xl bg-rose-500/15 px-3.5 py-2.5">
              <Ionicons name="alert-circle" size={18} color="#f43f5e" />
              <Text className="flex-1 text-xs font-medium text-rose-500">{error}</Text>
            </View>
          ) : null}

          <Input
            label="App Lock Password"
            icon="key-outline"
            placeholder="Enter your app password"
            isPassword
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={handleUnlock}
          />

          <Button
            title="Unlock App"
            icon="lock-open-outline"
            loading={checking}
            onPress={handleUnlock}
          />

          {biometricEnabled ? (
            <TouchableOpacity
              onPress={() => void unlockWithBiometric()}
              activeOpacity={0.8}
              className="mt-1 flex-row items-center justify-center gap-2 rounded-2xl border py-3"
              style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.border }}
            >
              <Ionicons name="finger-print" size={22} color="#10b981" />
              <Text className="text-sm font-semibold" style={{ color: colors.text }}>
                Unlock with Fingerprint
              </Text>
            </TouchableOpacity>
          ) : null}
        </Card>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
