import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Input } from "../components/Input";
import { ScreenHeader } from "../components/ScreenHeader";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import type { AuthStackParamList } from "../navigation/types";
import { getApiErrorMessage } from "../services/api";
import {
  sendRegisterOtpRequest,
  verifyRegisterOtpRequest,
} from "../services/auth.service";
import type { WeightUnit } from "../types";

type Props = NativeStackScreenProps<AuthStackParamList, "Register">;
type Step = "details" | "otp";

export function RegisterScreen({ navigation }: Props) {
  const { setSession } = useAuth();
  const { colors } = useTheme();
  const [step, setStep] = useState<Step>("details");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fitnessGoal, setFitnessGoal] = useState("");
  const [weightUnit, setWeightUnit] = useState<WeightUnit>("kg");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleSendOtp = async () => {
    setError("");
    setInfo("");
    if (name.trim().length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }
    if (!email.trim().includes("@")) {
      setError("Please enter a valid email.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await sendRegisterOtpRequest({
        name: name.trim(),
        email: email.trim(),
        password,
        fitnessGoal: fitnessGoal.trim() || undefined,
        weightUnit,
      });
      setInfo(res.message);
      setStep("otp");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to send verification code"));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError("");
    if (otp.trim().length !== 6) {
      setError("Enter the 6-digit verification code sent to your email.");
      return;
    }
    setLoading(true);
    try {
      const res = await verifyRegisterOtpRequest(email.trim(), otp.trim());
      await setSession(res.token, res.user);
    } catch (err) {
      setError(getApiErrorMessage(err, "Verification failed"));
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
            title={step === "details" ? "Create Account" : "Verify Email"}
            subtitle={
              step === "details"
                ? "We'll send a 6-digit OTP to verify your email"
                : `Enter the code sent to ${email.trim()}`
            }
            showBack
            onBack={() => {
              if (step === "otp") {
                setStep("details");
                setError("");
              } else {
                navigation.goBack();
              }
            }}
            showThemeToggle
          />

          <Card className="gap-4 p-5">
            {error ? (
              <View className="flex-row items-center gap-2 rounded-2xl bg-rose-500/15 px-3.5 py-2.5">
                <Ionicons name="alert-circle" size={18} color="#f43f5e" />
                <Text className="flex-1 text-xs font-medium text-rose-500">{error}</Text>
              </View>
            ) : null}

            {info ? (
              <View className="flex-row items-center gap-2 rounded-2xl bg-emerald-500/15 px-3.5 py-2.5">
                <Ionicons name="checkmark-circle" size={18} color="#10b981" />
                <Text className="flex-1 text-xs font-medium text-emerald-500">{info}</Text>
              </View>
            ) : null}

            {step === "details" ? (
              <>
                <Input
                  label="Full Name"
                  icon="person-outline"
                  placeholder="Your name"
                  value={name}
                  onChangeText={setName}
                />

                <Input
                  label="Email"
                  icon="mail-outline"
                  placeholder="you@example.com"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />

                <Input
                  label="Password"
                  icon="lock-closed-outline"
                  placeholder="Minimum 6 characters"
                  isPassword
                  value={password}
                  onChangeText={setPassword}
                />

                <Input
                  label="Confirm Password"
                  icon="lock-closed-outline"
                  placeholder="Re-enter your password"
                  isPassword
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  error={
                    confirmPassword.length > 0 && confirmPassword !== password
                      ? "Passwords do not match"
                      : undefined
                  }
                />

                <Input
                  label="Personal Goal (optional)"
                  icon="trophy-outline"
                  placeholder="e.g. Lose 5 kg & build lean muscle"
                  value={fitnessGoal}
                  onChangeText={setFitnessGoal}
                />

                <View className="gap-1.5">
                  <Text
                    className="text-xs font-semibold uppercase tracking-wide"
                    style={{ color: colors.textMuted }}
                  >
                    Preferred Weight Unit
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

                <Button
                  title="Send Verification OTP"
                  onPress={handleSendOtp}
                  loading={loading}
                  icon="mail-unread-outline"
                />
              </>
            ) : (
              <>
                <Text className="text-sm" style={{ color: colors.textMuted }}>
                  Check your inbox for a 6-digit verification code from PulseFit. It expires in 15 minutes.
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
                <Button
                  title="Verify & Create Account"
                  onPress={handleVerifyOtp}
                  loading={loading}
                  icon="shield-checkmark-outline"
                />
                <Button
                  title="Resend OTP"
                  variant="ghost"
                  disabled={loading}
                  onPress={handleSendOtp}
                />
              </>
            )}
          </Card>

          <View className="mt-6 flex-row items-center justify-center gap-1.5">
            <Text className="text-sm" style={{ color: colors.textMuted }}>
              Already have an account?
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate("Login")}>
              <Text className="text-sm font-bold text-emerald-500">Sign in</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
