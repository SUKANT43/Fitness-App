import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Input } from "../components/Input";
import { ScreenHeader } from "../components/ScreenHeader";
import { ENV } from "../constants/env";
import { useAppLock } from "../context/AppLockContext";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { getApiErrorMessage } from "../services/api";
import {
  confirmDeleteAccountRequest,
  sendDeleteAccountOtpRequest,
  updateProfileRequest,
} from "../services/auth.service";
import type { PickedImage, WeightUnit } from "../types";
import { pickImageFromLibrary } from "../utils/image";

export function ProfileScreen() {
  const { user, logout, forceSignOut, setUser } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const {
    isEnabled: lockEnabled,
    biometricAvailable,
    biometricEnabled,
    enableOrChangePassword,
    disableAppLock,
    toggleBiometric,
    lockNow,
  } = useAppLock();

  const [name, setName] = useState(user?.name || "");
  const [fitnessGoal, setFitnessGoal] = useState(user?.fitnessGoal || "");
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(user?.weightUnit || "kg");
  const [avatar, setAvatar] = useState<PickedImage | null>(null);
  const [saving, setSaving] = useState(false);

  // App lock password modal
  const [lockModal, setLockModal] = useState(false);
  const [lockPass, setLockPass] = useState("");
  const [lockConfirm, setLockConfirm] = useState("");
  const [savingLock, setSavingLock] = useState(false);

  // Delete account OTP modal
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteStep, setDeleteStep] = useState<"confirm" | "otp">("confirm");
  const [deleteOtp, setDeleteOtp] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteInfo, setDeleteInfo] = useState("");

  const handlePickAvatar = async () => {
    const img = await pickImageFromLibrary();
    if (img) setAvatar(img);
  };

  const handleSave = async () => {
    if (name.trim().length < 2) {
      Alert.alert("Invalid name", "Name must be at least 2 characters.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateProfileRequest({
        name: name.trim(),
        fitnessGoal: fitnessGoal.trim(),
        weightUnit,
        avatar,
      });
      setUser(updated);
      setAvatar(null);
      Alert.alert("Saved", "Your profile has been updated.");
    } catch (err) {
      Alert.alert("Update failed", getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAppLock = async () => {
    if (lockPass.length < 4) {
      Alert.alert("Too short", "App lock password/PIN must be at least 4 characters.");
      return;
    }
    if (lockPass !== lockConfirm) {
      Alert.alert("Mismatch", "Passwords do not match.");
      return;
    }
    setSavingLock(true);
    try {
      await enableOrChangePassword(lockPass);
      setLockPass("");
      setLockConfirm("");
      setLockModal(false);
      Alert.alert(
        "App Lock Enabled",
        "Saved securely on this device in separate local storage."
      );
    } finally {
      setSavingLock(false);
    }
  };

  const handleSendDeleteOtp = async () => {
    setDeleteError("");
    setDeleteInfo("");
    setDeleteLoading(true);
    try {
      const res = await sendDeleteAccountOtpRequest();
      setDeleteInfo(res.message);
      setDeleteStep("otp");
    } catch (err) {
      setDeleteError(getApiErrorMessage(err, "Failed to send deletion OTP"));
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setDeleteError("");
    if (deleteOtp.trim().length !== 6) {
      setDeleteError("Enter the 6-digit code sent to your email.");
      return;
    }
    setDeleteLoading(true);
    try {
      await confirmDeleteAccountRequest(deleteOtp.trim());
      setDeleteModal(false);
      await forceSignOut();
      Alert.alert(
        "Account Deleted",
        "Your account and all your exercises, challenges, logs, recipes, and images have been permanently deleted."
      );
    } catch (err) {
      setDeleteError(getApiErrorMessage(err, "Invalid code"));
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleToggleBiometric = async (next: boolean) => {
    const ok = await toggleBiometric(next);
    if (next && !ok) {
      Alert.alert(
        "Fingerprint Unavailable",
        "Ensure fingerprint/biometrics is enrolled on your phone and try again."
      );
    }
  };

  const avatarUri = avatar?.uri || user?.avatarUrl || "";

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.bg }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 32, gap: 16 }}>
        <ScreenHeader
          title="Profile"
          subtitle={user?.email}
          showThemeToggle
        />

        <Card className="items-center gap-3 py-6">
          <TouchableOpacity onPress={handlePickAvatar} activeOpacity={0.85} className="relative">
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                className="h-24 w-24 rounded-full border-2"
                style={{ borderColor: colors.primary }}
              />
            ) : (
              <View
                className="h-24 w-24 items-center justify-center rounded-full border-2"
                style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.primary }}
              >
                <Ionicons name="person" size={40} color={colors.textSubtle} />
              </View>
            )}
            <View className="absolute bottom-0 right-0 h-8 w-8 items-center justify-center rounded-full bg-emerald-500">
              <Ionicons name="camera" size={16} color="#ffffff" />
            </View>
          </TouchableOpacity>
          <Text className="text-lg font-bold" style={{ color: colors.text }}>
            {user?.name}
          </Text>
          <View
            className="flex-row items-center gap-1.5 rounded-full px-3 py-1"
            style={{ backgroundColor: ENV.isLocalMode ? "#6366f122" : "#10b98122" }}
          >
            <Ionicons
              name={ENV.isLocalMode ? "phone-portrait-outline" : "cloud-done-outline"}
              size={13}
              color={ENV.isLocalMode ? "#6366f1" : "#10b981"}
            />
            <Text
              className="text-[11px] font-bold uppercase"
              style={{ color: ENV.isLocalMode ? "#6366f1" : "#10b981" }}
            >
              {ENV.isLocalMode ? "Local Mode (SQLite Offline)" : "Web Mode (Cloud API)"}
            </Text>
          </View>
          <Text className="text-xs" style={{ color: colors.textMuted }}>
            {ENV.isLocalMode
              ? "Tap avatar to pick from device"
              : "Tap avatar to upload via Cloudinary"}
          </Text>
        </Card>

        <Card className="gap-4">
          <Text className="text-base font-bold" style={{ color: colors.text }}>
            Account Details
          </Text>
          <Input label="Name" icon="person-outline" value={name} onChangeText={setName} />
          <Input
            label="Fitness Goal"
            icon="trophy-outline"
            value={fitnessGoal}
            onChangeText={setFitnessGoal}
          />
          <View className="gap-1.5">
            <Text
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: colors.textMuted }}
            >
              Weight Unit
            </Text>
            <View className="flex-row gap-2.5">
              {(["kg", "lbs"] as const).map((unit) => {
                const active = weightUnit === unit;
                return (
                  <TouchableOpacity
                    key={unit}
                    onPress={() => setWeightUnit(unit)}
                    className="flex-1 items-center rounded-2xl border py-3"
                    style={{
                      backgroundColor: active ? "#10b981" : colors.surfaceAlt,
                      borderColor: active ? "#10b981" : colors.border,
                    }}
                  >
                    <Text
                      className="text-sm font-bold uppercase"
                      style={{ color: active ? "#ffffff" : colors.textMuted }}
                    >
                      {unit}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
          <Button title="Save Changes" onPress={handleSave} loading={saving} icon="save-outline" />
        </Card>

        {/* Separate Device App Lock & Fingerprint */}
        <Card className="gap-3.5">
          <View className="flex-row items-center gap-3">
            <View
              className="h-10 w-10 items-center justify-center rounded-full"
              style={{ backgroundColor: "#10b98122" }}
            >
              <Ionicons name="shield-checkmark" size={20} color="#10b981" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold" style={{ color: colors.text }}>
                App Lock & Fingerprint
              </Text>
              <Text className="text-xs" style={{ color: colors.textMuted }}>
                Stored separately in secure device storage (never sent to server)
              </Text>
            </View>
          </View>

          <View className="flex-row gap-2.5">
            <Button
              title={lockEnabled ? "Change Password" : "Set App Password"}
              icon="key-outline"
              variant={lockEnabled ? "secondary" : "primary"}
              onPress={() => {
                setLockPass("");
                setLockConfirm("");
                setLockModal(true);
              }}
              className="flex-1"
            />
            {lockEnabled ? (
              <Button
                title="Lock"
                icon="lock-closed-outline"
                variant="secondary"
                onPress={lockNow}
              />
            ) : null}
          </View>

          {lockEnabled ? (
            <>
              <View className="flex-row items-center justify-between pt-1">
                <View className="flex-row items-center gap-2.5">
                  <Ionicons name="finger-print" size={20} color={colors.accent} />
                  <View>
                    <Text className="text-sm font-semibold" style={{ color: colors.text }}>
                      Fingerprint Unlock
                    </Text>
                    <Text className="text-[11px]" style={{ color: colors.textMuted }}>
                      {biometricAvailable
                        ? "Unlock with fingerprint / Face ID"
                        : "Not enrolled on this device"}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={biometricEnabled}
                  disabled={!biometricAvailable}
                  onValueChange={(val) => void handleToggleBiometric(val)}
                  trackColor={{ false: "#cbd5e1", true: "#10b981" }}
                  thumbColor="#ffffff"
                />
              </View>

              <Button
                title="Disable App Lock"
                variant="ghost"
                onPress={() =>
                  Alert.alert(
                    "Disable App Lock",
                    "Remove the separate app lock password and fingerprint setting from this device?",
                    [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Disable",
                        style: "destructive",
                        onPress: () => void disableAppLock(),
                      },
                    ]
                  )
                }
              />
            </>
          ) : null}
        </Card>

        <Card className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <View
              className="h-10 w-10 items-center justify-center rounded-full"
              style={{ backgroundColor: colors.surfaceAlt }}
            >
              <Ionicons
                name={isDark ? "moon" : "sunny"}
                size={20}
                color={isDark ? "#fbbf24" : "#6366f1"}
              />
            </View>
            <View>
              <Text className="text-sm font-bold" style={{ color: colors.text }}>
                Dark Theme
              </Text>
              <Text className="text-xs" style={{ color: colors.textMuted }}>
                Currently using {isDark ? "Dark" : "Light"} mode
              </Text>
            </View>
          </View>
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: "#cbd5e1", true: "#10b981" }}
            thumbColor="#ffffff"
          />
        </Card>

        {!ENV.isLocalMode ? (
          <>
            <Button
              title="Sign Out"
              variant="secondary"
              icon="log-out-outline"
              onPress={() =>
                Alert.alert("Sign Out", "Are you sure you want to sign out?", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Sign Out", style: "destructive", onPress: () => void logout() },
                ])
              }
            />
            <Card
              className="gap-3"
              style={{ borderColor: "#f43f5e66", backgroundColor: isDark ? "#2d0d17" : "#fff1f2" }}
            >
              <View className="flex-row items-center gap-2">
                <Ionicons name="warning" size={18} color="#f43f5e" />
                <Text className="text-sm font-bold text-rose-500">Danger Zone</Text>
              </View>
              <Text className="text-xs" style={{ color: colors.textMuted }}>
                Permanently hard delete your account and ALL exercises, challenges, daily logs, food logs, saved recipes, and Cloudinary photos. Requires email OTP verification.
              </Text>
              <Button
                title="Delete Account"
                variant="danger"
                icon="trash-outline"
                onPress={() => {
                  setDeleteStep("confirm");
                  setDeleteOtp("");
                  setDeleteError("");
                  setDeleteInfo("");
                  setDeleteModal(true);
                }}
              />
            </Card>
          </>
        ) : null}
      </ScrollView>

      {/* Delete Account OTP Modal */}
      <Modal visible={deleteModal} animationType="fade" transparent>
        <View className="flex-1 items-center justify-center bg-black/65 p-5">
          <Card className="w-full gap-4 p-5">
            <View className="flex-row items-center gap-2">
              <Ionicons name="warning" size={22} color="#f43f5e" />
              <Text className="text-lg font-bold text-rose-500">
                Delete Account
              </Text>
            </View>

            {deleteError ? (
              <View className="flex-row items-center gap-2 rounded-2xl bg-rose-500/15 px-3 py-2">
                <Ionicons name="alert-circle" size={16} color="#f43f5e" />
                <Text className="flex-1 text-xs font-medium text-rose-500">
                  {deleteError}
                </Text>
              </View>
            ) : null}

            {deleteInfo ? (
              <View className="flex-row items-center gap-2 rounded-2xl bg-emerald-500/15 px-3 py-2">
                <Ionicons name="mail-outline" size={16} color="#10b981" />
                <Text className="flex-1 text-xs font-medium text-emerald-500">
                  {deleteInfo}
                </Text>
              </View>
            ) : null}

            {deleteStep === "confirm" ? (
              <>
                <Text className="text-xs leading-5" style={{ color: colors.textMuted }}>
                  This action permanently erases your account and every record and image from MongoDB and Cloudinary. We'll send a 6-digit OTP to{" "}
                  <Text className="font-bold" style={{ color: colors.text }}>
                    {user?.email}
                  </Text>{" "}
                  to confirm.
                </Text>
                <View className="flex-row gap-3">
                  <Button
                    title="Cancel"
                    variant="secondary"
                    onPress={() => setDeleteModal(false)}
                    className="flex-1"
                  />
                  <Button
                    title="Send OTP"
                    variant="danger"
                    loading={deleteLoading}
                    onPress={handleSendDeleteOtp}
                    className="flex-1"
                  />
                </View>
              </>
            ) : (
              <>
                <Input
                  label="6-Digit Deletion OTP"
                  icon="key-outline"
                  placeholder="123456"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={deleteOtp}
                  onChangeText={setDeleteOtp}
                />
                <View className="flex-row gap-3">
                  <Button
                    title="Cancel"
                    variant="secondary"
                    onPress={() => setDeleteModal(false)}
                    className="flex-1"
                  />
                  <Button
                    title="Delete Forever"
                    variant="danger"
                    loading={deleteLoading}
                    onPress={handleConfirmDeleteAccount}
                    className="flex-1"
                  />
                </View>
                <Button
                  title="Resend OTP"
                  variant="ghost"
                  disabled={deleteLoading}
                  onPress={handleSendDeleteOtp}
                />
              </>
            )}
          </Card>
        </View>
      </Modal>

      {/* Set / Change App Lock Password Modal */}
      <Modal visible={lockModal} animationType="fade" transparent>
        <View className="flex-1 items-center justify-center bg-black/60 p-5">
          <Card className="w-full gap-4 p-5">
            <Text className="text-lg font-bold" style={{ color: colors.text }}>
              {lockEnabled ? "Change App Lock Password" : "Set Separate App Password"}
            </Text>
            <Text className="text-xs" style={{ color: colors.textMuted }}>
              This PIN/password is separate from your account login and stored hashed in your phone's secure storage only.
            </Text>
            <Input
              label="App Password / PIN"
              icon="key-outline"
              placeholder="Minimum 4 characters"
              isPassword
              value={lockPass}
              onChangeText={setLockPass}
            />
            <Input
              label="Confirm App Password"
              icon="key-outline"
              placeholder="Re-enter app password"
              isPassword
              value={lockConfirm}
              onChangeText={setLockConfirm}
              error={
                lockConfirm.length > 0 && lockConfirm !== lockPass
                  ? "Passwords do not match"
                  : undefined
              }
            />
            <View className="flex-row gap-3">
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setLockModal(false)}
                className="flex-1"
              />
              <Button
                title="Save"
                loading={savingLock}
                onPress={handleSaveAppLock}
                className="flex-1"
              />
            </View>
          </Card>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
