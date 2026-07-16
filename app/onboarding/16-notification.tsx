import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { t } from "@/src/i18n";
import { scheduleReminders } from "@/src/notifications";
import { OnboardingSession } from "@/src/onboardingSession";
import { Reminder, Storage } from "@/src/storage";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const TRIAL_REMINDER_DAY = 2; // día antes de que termine la prueba de 3 días

async function saveDefaultReminder(): Promise<Reminder> {
  const reminder: Reminder = {
    id: Date.now().toString(),
    days: [0, 1, 2, 3, 4],
    count: 3,
    fromHour: 9,
    fromMinute: 0,
    toHour: 21,
    toMinute: 0,
    enabled: true,
  };
  await Storage.setReminders([reminder]);
  await OnboardingSession.setNotifCount(3);
  return reminder;
}

export default function NotificationReminder() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;
  const previewOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.timing(previewOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  async function proceedToPaywall() {
    const currentSport = (await OnboardingSession.getSport()) || "running";
    const reminder = await saveDefaultReminder();
    await scheduleReminders([reminder], currentSport);
    router.replace("/onboarding/17-paywall");
  }

  async function handleEnable() {
    setLoading(true);
    const { status } = await Notifications.requestPermissionsAsync();

    if (status === "granted") {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Thrive",
          body: t("onboarding.notification.push_body"),
          data: { type: "trial_reminder" },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: TRIAL_REMINDER_DAY * 24 * 60 * 60,
          repeats: false,
        },
      });
    }

    track("onboarding_trial_reminder_enabled");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await proceedToPaywall();
    setLoading(false);
  }

  async function handleSkip() {
    track("onboarding_trial_reminder_skipped");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await proceedToPaywall();
  }

  return (
    <SafeAreaView style={styles.container}>
      <OnboardingProgress current={16} fillColor="#F5F0E8" trackColor="#3A3226" />

      <View style={styles.content}>
        <Animated.View
          style={[styles.top, { opacity, transform: [{ translateY }] }]}
        >
          <Text style={styles.icon}>🔔</Text>
          <Text style={styles.heading}>{t("onboarding.notification.heading")}</Text>
          <Text style={styles.subheading}>
            {t("onboarding.notification.subheading")}
          </Text>
        </Animated.View>

        <Animated.View
          style={[styles.previewCard, { opacity: previewOpacity }]}
        >
          <Text style={styles.previewApp}>{t("onboarding.notification.preview_app")}</Text>
          <Text style={styles.previewTitle}>
            {t("onboarding.notification.preview_title")}
          </Text>
          <Text style={styles.previewBody}>
            {t("onboarding.notification.preview_body")}
          </Text>
        </Animated.View>
      </View>

      <View style={styles.bottom}>
        <OnboardingButton
          label={t("onboarding.notification.button_enable")}
          onPress={handleEnable}
          disabled={loading}
          variant="primary"
        />
        <OnboardingButton
          label={t("onboarding.notification.button_skip")}
          onPress={handleSkip}
          variant="text"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#1C1510" },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  top: { alignItems: "center" },
  icon: { fontSize: 56, marginBottom: 20 },
  heading: {
    fontSize: 26,
    fontWeight: "700",
    color: "#F5F0E8",
    textAlign: "center",
    lineHeight: 32,
  },
  subheading: {
    fontSize: 14,
    color: "#8B5E3C",
    textAlign: "center",
    marginTop: 12,
    lineHeight: 20,
  },
  previewCard: {
    backgroundColor: "#2D1F0E",
    borderRadius: 16,
    padding: 16,
    marginTop: 32,
    borderWidth: 1,
    borderColor: "#3A3226",
  },
  previewApp: {
    fontSize: 11,
    color: "#8B5E3C",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#F5F0E8",
    marginBottom: 3,
  },
  previewBody: { fontSize: 13, color: "#C8A882", lineHeight: 18 },
  bottom: { paddingHorizontal: 24, paddingBottom: 16, gap: 4 },
});
