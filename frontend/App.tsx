import "./global.css";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppLockProvider, useAppLock } from "./src/context/AppLockContext";
import { AuthProvider } from "./src/context/AuthContext";
import { ThemeProvider, useTheme } from "./src/context/ThemeContext";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { AppLockScreen } from "./src/screens/AppLockScreen";

function AppShell() {
  const { isDark, colors } = useTheme();
  const { isReady, isLocked } = useAppLock();

  if (!isReady) {
    return (
      <View
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: colors.bg }}
      >
        <StatusBar style={isDark ? "light" : "dark"} />
        <ActivityIndicator color="#10b981" size="large" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      {isLocked ? <AppLockScreen /> : <RootNavigator />}
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppLockProvider>
          <AuthProvider>
            <AppShell />
          </AuthProvider>
        </AppLockProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
