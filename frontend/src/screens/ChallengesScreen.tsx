import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { ScreenHeader } from "../components/ScreenHeader";
import { STATUS_META } from "../constants/fitness";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import type { MainStackParamList } from "../navigation/types";
import { getApiErrorMessage } from "../services/api";
import { fetchChallenges } from "../services/challenge.service";
import type { Challenge } from "../types";
import { formatShortDate } from "../utils/date";

export function ChallengesScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const list = await fetchChallenges();
      setChallenges(list);
    } catch (err) {
      Alert.alert("Error", getApiErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData(false);
    }, [loadData])
  );

  const unit = user?.weightUnit || "kg";

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.bg }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 32, gap: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor="#10b981"
          />
        }
      >
        <ScreenHeader
          title="Challenges"
          subtitle="Calendar plans, daily photos & weight goals"
          rightSlot={
            <TouchableOpacity
              onPress={() => navigation.navigate("CreateChallenge")}
              activeOpacity={0.85}
              className="h-10 flex-row items-center gap-1 rounded-full bg-emerald-500 px-3.5"
            >
              <Ionicons name="add" size={18} color="#ffffff" />
              <Text className="text-xs font-bold text-white">New</Text>
            </TouchableOpacity>
          }
        />

        {loading ? (
          <View className="items-center py-12">
            <ActivityIndicator color="#10b981" size="large" />
          </View>
        ) : challenges.length === 0 ? (
          <Card className="items-center gap-3 py-10">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-indigo-500/15">
              <Ionicons name="calendar-outline" size={28} color="#6366f1" />
            </View>
            <Text className="text-lg font-bold" style={{ color: colors.text }}>
              No Challenges Yet
            </Text>
            <Text className="px-4 text-center text-xs" style={{ color: colors.textMuted }}>
              Create a named challenge from any start date to end date, set your aimed weight, and check in daily with photos.
            </Text>
            <Button
              title="Create Challenge"
              icon="add-circle-outline"
              onPress={() => navigation.navigate("CreateChallenge")}
            />
          </Card>
        ) : (
          <View className="gap-3">
            {challenges.map((c) => (
              <TouchableOpacity
                key={c.id}
                activeOpacity={0.85}
                onPress={() =>
                  navigation.navigate("ChallengeDetail", { challengeId: c.id })
                }
              >
                <Card className="gap-3">
                  <View className="flex-row items-start justify-between gap-2">
                    <View className="flex-1">
                      <View className="flex-row items-center gap-2">
                        <View
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: c.color || "#10b981" }}
                        />
                        <Text
                          className="text-[11px] font-bold uppercase tracking-wide"
                          style={{ color: colors.textMuted }}
                        >
                          {c.workoutKind || "Challenge"}
                        </Text>
                      </View>
                      <Text className="mt-1 text-lg font-bold" style={{ color: colors.text }}>
                        {c.name}
                      </Text>
                      <Text className="text-xs" style={{ color: colors.textMuted }}>
                        {formatShortDate(c.startDate)} → {formatShortDate(c.endDate)} •{" "}
                        {c.stats.totalDays} days
                      </Text>
                    </View>
                    <View
                      className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
                      style={{ backgroundColor: colors.surfaceAlt }}
                    >
                      <Ionicons name="flame" size={13} color="#f59e0b" />
                      <Text className="text-xs font-bold" style={{ color: colors.text }}>
                        {c.stats.currentStreak}
                      </Text>
                    </View>
                  </View>

                  <View
                    className="h-2.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: colors.surfaceAlt }}
                  >
                    <View
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, c.stats.completionPercent)}%`,
                        backgroundColor: c.color || "#10b981",
                      }}
                    />
                  </View>

                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-3">
                      <Text className="text-xs font-semibold" style={{ color: STATUS_META.present.color }}>
                        {c.stats.presentCount} P
                      </Text>
                      <Text className="text-xs font-semibold" style={{ color: STATUS_META.absent.color }}>
                        {c.stats.absentCount} A
                      </Text>
                      <Text className="text-xs font-semibold" style={{ color: STATUS_META.rest.color }}>
                        {c.stats.restCount} R
                      </Text>
                    </View>
                    <Text className="text-xs font-semibold" style={{ color: colors.textMuted }}>
                      Goal:{" "}
                      <Text className="font-bold" style={{ color: colors.accent }}>
                        {c.aimedWeight} {unit}
                      </Text>
                    </Text>
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
