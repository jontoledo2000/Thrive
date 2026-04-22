import { posthogClient } from "@/src/analytics";
import { cancelAllNotifications } from "@/src/notifications";
import { enforceFreeLimit } from "@/src/premiumGuard";
import { initRevenueCat } from "@/src/revenue";
import { Storage } from "@/src/storage";
import { ThemeProvider } from "@/src/ThemeContext";
import { isRunningInExpoGo } from "expo";
import * as Notifications from "expo-notifications";
import { Stack } from "expo-router";
import { PostHogProvider } from "posthog-react-native";
import { useEffect } from "react";

export default function RootLayout() {
  useEffect(() => {
    async function init() {
      const isFirstRun = !(await Storage.isOnboardingDone());
      if (isFirstRun) {
        await cancelAllNotifications();
      }
      initRevenueCat();
      enforceFreeLimit();
    }
    init();

    if (isRunningInExpoGo()) return;

    const sub = Notifications.addNotificationResponseReceivedListener(() => {
      // User opened the app from a notification — expo-router handles navigation
    });
    return () => sub.remove();
  }, []);

  return (
    <PostHogProvider client={posthogClient}>
    <ThemeProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen
          name="onboarding/00-splash"
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen name="(tabs)" options={{ gestureEnabled: false }} />
        <Stack.Screen name="settings" />
        <Stack.Screen name="reminders" />
        <Stack.Screen name="feedback" />
        <Stack.Screen name="icon-selector" />
        <Stack.Screen name="widget-info" />
        <Stack.Screen
          name="paywall"
          options={{ presentation: "modal", headerShown: false }}
        />
      </Stack>
    </ThemeProvider>
    </PostHogProvider>
  );
}
