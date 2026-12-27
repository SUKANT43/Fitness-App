import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Input } from "../components/Input";
import { ScreenHeader } from "../components/ScreenHeader";
import { useTheme } from "../context/ThemeContext";
import type { AuthStackParamList } from "../navigation/types";
import { getApiErrorMessage } from "../services/api";
import {
  forgotPasswordRequest,
  resetPasswordRequest,
  verifyResetOtpRequest,
} from "../services/auth.service";

type Props = NativeStackScreenProps<AuthStackParamList, "ForgotPassword">;

type Step = "email" | "otp" | "password" | "done";

export function ForgotPasswordScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleSendOtp = async () => {
    setError("");
    setMessage("");
    if (!email.trim().includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      const res = await forgotPasswordRequest(email.trim());
      setMessage(res.message);
      setStep("otp");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to send reset code"));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError("");
    if (otp.trim().length !== 6) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }
    setLoading(true);
    try {
      await verifyResetOtpRequest(email.trim(), otp.trim());
      setStep("password");
    } catch (err) {
      setError(getApiErrorMessage(err, "Invalid code"));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setError("");
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await resetPasswordRequest(email.trim(), otp.trim(), newPassword);
      setMessage(res.message);
      setStep("done");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to reset password"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.bg }}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: 20, flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <ScreenHeader
            title="Reset Password"
            subtitle="We'll email a 6-digit code via Nodemailer"
            showBack
            onBack={() => navigation.goBack()}
            showThemeToggle
          />

          <Card className="gap-4 p-5">
            {error ? (
              <View className="flex-row items-center gap-2 rounded-2xl bg-rose-500/15 px-3.5 py-2.5">
                <Ionicons name="alert-circle" size={18} color="#f43f5e" />
                <Text className="flex-1 text-xs font-medium text-rose-500">{error}</Text>
              </View>
            ) : null}

            {message && step !== "done" ? (
              <View className="flex-row items-center gap-2 rounded-2xl bg-emerald-500/15 px-3.5 py-2.5">
                <Ionicons name="checkmark-circle" size={18} color="#10b981" />
                <Text className="flex-1 text-xs font-medium text-emerald-500">{message}</Text>
              </View>
            ) : null}

            {step === "email" ? (
              <>
                <Text className="text-sm" style={{ color: colors.textMuted }}>
                  Enter the email linked to your account. We will send a 6-digit OTP that expires in 15 minutes.
                </Text>
                <Input
                  label="Email"
                  icon="mail-outline"
                  placeholder="you@example.com"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
                <Button title="Send Reset Code" onPress={handleSendOtp} loading={loading} icon="send-outline" />
              </>
            ) : null}

            {step === "otp" ? (
              <>
                <Text className="text-sm" style={{ color: colors.textMuted }}>
                  Check <Text className="font-semibold" style={{ color: colors.text }}>{email}</Text> and enter the 6-digit verification code.
                </Text>
                <Input
                  label="6-Digit OTP"
                  icon="key-outline"
                  placeholder="123456"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={otp}
                  onChangeText={setOtp}
                />
                <Button title="Verify Code" onPress={handleVerifyOtp} loading={loading} icon="shield-checkmark-outline" />
                <Button title="Resend Code" onPress={handleSendOtp} variant="ghost" />
              </>
            ) : null}

            {step === "password" ? (
              <>
                <Input
                  label="New Password"
                  icon="lock-closed-outline"
                  placeholder="Minimum 6 characters"
                  isPassword
                  value={newPassword}
                  onChangeText={setNewPassword}
                />
                <Input
                  label="Confirm Password"
                  icon="lock-closed-outline"
                  placeholder="Repeat new password"
                  isPassword
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />
                <Button title="Update Password" onPress={handleResetPassword} loading={loading} icon="checkmark-done-outline" />
              </>
            ) : null}

            {step === "done" ? (
              <View className="items-center gap-4 py-4">
                <View className="h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20">
                  <Ionicons name="checkmark-circle" size={40} color="#10b981" />
                </View>
                <Text className="text-center text-lg font-bold" style={{ color: colors.text }}>
                  Password Updated!
                </Text>
                <Text className="text-center text-sm" style={{ color: colors.textMuted }}>
                  {message}
                </Text>
                <Button
                  title="Back to Sign In"
                  onPress={() => navigation.navigate("Login")}
                  className="w-full"
                />
              </View>
            ) : null}
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
