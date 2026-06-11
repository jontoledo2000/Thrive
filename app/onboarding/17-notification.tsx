import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { scheduleReminders } from "@/src/notifications";
import { OnboardingSession } from "@/src/onboardingSession";
import { Reminder, Storage } from "@/src/storage";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Animated,
    Easing,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Default daily reminder created so the core reminders feature has data.
function buildDefaultReminder(): Reminder {
  return {
    id: Date.now().toString(),
    days: [0, 1, 2, 3, 4, 5, 6],
    count: 3,
    fromHour: 9,
    fromMinute: 0,
    toHour: 21,
    toMinute: 0,
    enabled: true,
  };
}

export default function NotificationReminder() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
  const [busy, setBusy] = useState(false);

  const iconScale = useRef(new Animated.Value(0.6)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(12)).current;
  const previewOpacity = useRef(new Animated.Value(0)).current;
  const previewY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.spring(iconScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 12,
      bounciness: 12,
    }).start();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Animated.parallel([
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 500,
        delay: 150,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(headerY, {
        toValue: 0,
        duration: 500,
        delay: 150,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(previewOpacity, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(previewY, {
          toValue: 0,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }, 450);
    return () => clearTimeout(timer);
  }, []);

  async function persistDefaultReminder(schedule: boolean) {
    const reminder = buildDefaultReminder();
    await Storage.setReminders([reminder]);
    await OnboardingSession.setNotifCount(reminder.count);
    if (schedule) {
      const sport = await OnboardingSession.getSport();
      await scheduleReminders([reminder], sport || "running");
    }
  }

  async function handleAllow() {
    if (busy) return;
    setBusy(true);
    const { status } = await Notifications.requestPermissionsAsync();
    const granted = status === "granted";
    await persistDefaultReminder(granted);
    track("onboarding_trial_reminder_enabled", { granted });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setBusy(false);
    router.replace("/onboarding/18-paywall");
  }

  async function handleSkip() {
    if (busy) return;
    setBusy(true);
    await persistDefaultReminder(false);
    track("onboarding_trial_reminder_skipped");
    setBusy(false);
    router.replace("/onboarding/18-paywall");
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
        <OnboardingProgress current={17} fillColor="#D4521C" trackColor="#3A3226" />

        <View style={styles.content}>
          <Animated.View
            style={[styles.iconWrapper, { transform: [{ scale: iconScale }] }]}
          >
            <Text style={styles.bell}>🔔</Text>
          </Animated.View>

          <Animated.View
            style={{
              opacity: headerOpacity,
              transform: [{ translateY: headerY }],
              alignItems: "center",
            }}
          >
            <Text style={styles.heading}>
              {t("onboarding.notification_reminder.heading")}
            </Text>
            <Text style={styles.subheading}>
              {t("onboarding.notification_reminder.subheading")}
            </Text>
          </Animated.View>

          {/* Mock notification preview */}
          <Animated.View
            style={[
              styles.notifPreview,
              { opacity: previewOpacity, transform: [{ translateY: previewY }] },
            ]}
          >
            <View style={styles.notifIcon}>
              <Text style={styles.notifIconText}>T</Text>
            </View>
            <View style={styles.notifBody}>
              <View style={styles.notifTitleRow}>
                <Text style={styles.notifApp}>Thrive</Text>
                <Text style={styles.notifTime}>
                  {t("onboarding.notification_reminder.preview_time")}
                </Text>
              </View>
              <Text style={styles.notifTitle}>
                {t("onboarding.notification_reminder.preview_title")}
              </Text>
              <Text style={styles.notifMessage}>
                {t("onboarding.notification_reminder.preview_body")}
              </Text>
            </View>
          </Animated.View>
        </View>

        <View style={styles.bottom}>
          <OnboardingButton
            label={t("onboarding.notification_reminder.button_allow")}
            onPress={handleAllow}
            variant="primary"
            disabled={busy}
          />
          <OnboardingButton
            label={t("onboarding.notification_reminder.button_skip")}
            onPress={handleSkip}
            variant="text"
            disabled={busy}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#1C1510" },
  responsiveWrapper: { flex: 1, width: "100%", alignSelf: "center" },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  iconWrapper: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "#2D1F0E",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 32,
  },
  bell: { fontSize: 48 },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#F5F0E8",
    textAlign: "center",
    lineHeight: 36,
  },
  subheading: {
    fontSize: 15,
    color: "#C8A882",
    textAlign: "center",
    marginTop: 14,
    lineHeight: 22,
  },
  notifPreview: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: "#F5F0E8",
    borderRadius: 16,
    padding: 14,
    marginTop: 40,
    alignSelf: "stretch",
  },
  notifIcon: {
    width: 38,
    height: 38,
    borderRadius: 9,
    backgroundColor: "#2D1F0E",
    alignItems: "center",
    justifyContent: "center",
  },
  notifIconText: { fontSize: 18, fontWeight: "700", color: "#D4521C" },
  notifBody: { flex: 1 },
  notifTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  notifApp: { fontSize: 13, fontWeight: "700", color: "#2D1F0E", letterSpacing: 0.3 },
  notifTime: { fontSize: 11, color: "#8B5E3C" },
  notifTitle: { fontSize: 14, fontWeight: "600", color: "#2D1F0E" },
  notifMessage: { fontSize: 13, color: "#6B5A40", marginTop: 2, lineHeight: 18 },
  bottom: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    paddingTop: 8,
    gap: 4,
  },
});
