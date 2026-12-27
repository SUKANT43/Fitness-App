import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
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
import { ThemeToggle } from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import type { AuthStackParamList } from "../navigation/types";
import { getApiErrorMessage } from "../services/api";

type Props = NativeStackScreenProps<AuthStackParamList, "Login">;

export function LoginScreen({ navigation }: Props) {
  const { login } = useAuth();
  const { colors } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to sign in"));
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
          contentContainerStyle={{ flexGrow: 1, padding: 20, justifyContent: "center" }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="absolute right-5 top-3">
            <ThemeToggle />
          </View>

          <View className="mb-8 items-center">
            <LinearGradient
              colors={["#10b981", "#6366f1"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                width: 64,
                height: 64,
                borderRadius: 20,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 16,
              }}
            >
              <Ionicons name="barbell" size={32} color="#ffffff" />
            </LinearGradient>
            <Text className="text-3xl font-extrabold tracking-tight" style={{ color: colors.text }}>
              PulseFit
            </Text>
            <Text className="mt-1 text-center text-sm" style={{ color: colors.textMuted }}>
              Track exercises, daily challenges & your weight goal
            </Text>
          </View>

          <Card className="gap-4 p-5">
            <Text className="text-xl font-bold" style={{ color: colors.text }}>
              Welcome back
            </Text>

            {error ? (
              <View className="flex-row items-center gap-2 rounded-2xl bg-rose-500/15 px-3.5 py-2.5">
                <Ionicons name="alert-circle" size={18} color="#f43f5e" />
                <Text className="flex-1 text-xs font-medium text-rose-500">{error}</Text>
              </View>
            ) : null}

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
              placeholder="Enter your password"
              isPassword
              value={password}
              onChangeText={setPassword}
            />

            <TouchableOpacity
              onPress={() => navigation.navigate("ForgotPassword")}
              className="self-end"
            >
              <Text className="text-xs font-semibold text-emerald-500">Forgot password?</Text>
            </TouchableOpacity>

            <Button
              title="Sign In"
              onPress={handleLogin}
              loading={loading}
              icon="log-in-outline"
            />
          </Card>

          <View className="mt-6 flex-row items-center justify-center gap-1.5">
            <Text className="text-sm" style={{ color: colors.textMuted }}>
              New here?
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate("Register")}>
              <Text className="text-sm font-bold text-emerald-500">Create account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
