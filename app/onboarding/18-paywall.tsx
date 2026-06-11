import { OnboardingProgress } from "@/components/OnboardingProgress";
import { identify, track } from "@/src/analytics";
import { setAppIcon, type AppIconId } from "@/src/appIcon";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { OnboardingSession } from "@/src/onboardingSession";
import { FREE_LIMITS } from "@/src/premium";
import type { Mode } from "@/src/quotes";
import {
    getAnnualPackage,
    purchasePackage,
    restorePurchases,
} from "@/src/revenue";
import { Storage } from "@/src/storage";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { PurchasesPackage } from "react-native-purchases";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OnboardingPaywall() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
  const [pkg, setPkg] = useState<PurchasesPackage | null>(null);
  const [loading, setLoading] = useState(false);
  const [priceString, setPriceString] = useState("19,99€");

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    getAnnualPackage().then((p) => {
      if (p) {
        setPkg(p);
        setPriceString(p.product.priceString);
      }
    });

    track("paywall_viewed", { source: "onboarding" });

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 380,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 380,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  async function finishOnboarding(hasPremium: boolean = false) {
    const [n, s, m] = await Promise.all([
      OnboardingSession.getName(),
      OnboardingSession.getSport(),
      OnboardingSession.getRecommendedMode(),
    ]);

    const existingReminders = await Storage.getReminders();
    const notificationsEnabled = existingReminders.some((r) => r.enabled);

    identify(Date.now().toString(), {
      sport: s || "running",
      mode: m || "impulso",
      is_premium: hasPremium,
      language: await Storage.getLanguage(),
    });
    track("onboarding_completed", {
      sport: s || "running",
      mode: m || "impulso",
      is_premium: hasPremium,
      notifications_enabled: notificationsEnabled,
    });

    const rawSport = s || "running";
    const finalSport =
      hasPremium || FREE_LIMITS.sports.includes(rawSport)
        ? rawSport
        : "running";

    const rawMode = m || "impulso";
    const finalMode =
      hasPremium || FREE_LIMITS.modes.includes(rawMode) ? rawMode : "impulso";

    await Storage.setOnboardingDone();
    await Storage.setName(n);
    await Storage.setSport(finalSport);
    await Storage.setModes([finalMode as Mode]);
    await Storage.setStreak(1);
    await Storage.setLastOpen(new Date().toISOString());
    await Storage.setTotalViews(0);

    // Apply visual preferences chosen in 15-style.
    const preferredTheme = await OnboardingSession.getPreferredTheme();
    const preferredIcon = await OnboardingSession.getPreferredIcon();

    if (hasPremium) {
      if (preferredTheme === "light" || preferredTheme === "dark" || preferredTheme === "system") {
        await Storage.setColorScheme(preferredTheme);
      }
      if (preferredIcon) {
        await setAppIcon(preferredIcon as AppIconId);
      }
    } else {
      await Storage.setColorScheme("system");
      await Storage.setSelectedIcon("default");
    }

    await OnboardingSession.clear();
    router.replace("/(tabs)/home");
  }

  async function handleStartTrial() {
    setLoading(true);
    track("paywall_trial_started", { source: "onboarding" });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (pkg) {
      const success = await purchasePackage(pkg);
      if (success) {
        await Storage.setPremium(true);
        track("paywall_purchase_completed", { source: "onboarding", price: priceString });
      } else {
        track("paywall_skipped", { source: "onboarding" });
      }
    } else {
      await Storage.setPremium(true);
      track("paywall_purchase_completed", { source: "onboarding", price: priceString });
    }
    setLoading(false);
    await finishOnboarding(true);
  }

  async function handleRestore() {
    setLoading(true);
    const success = await restorePurchases();
    if (success) {
      await Storage.setPremium(true);
      setLoading(false);
      await finishOnboarding(true);
    } else {
      setLoading(false);
      Alert.alert(
        t("onboarding.paywall.restore_empty_title"),
        t("onboarding.paywall.restore_empty_body"),
      );
    }
  }

  const TIMELINE = [
    {
      day: t("onboarding.paywall.tl_today"),
      icon: "🔓",
      title: t("onboarding.paywall.tl_today_title"),
      desc: t("onboarding.paywall.tl_today_desc"),
      active: true,
    },
    {
      day: t("onboarding.paywall.tl_day2"),
      icon: "🔔",
      title: t("onboarding.paywall.tl_day2_title"),
      desc: t("onboarding.paywall.tl_day2_desc"),
      active: false,
    },
    {
      day: t("onboarding.paywall.tl_day4"),
      icon: "✨",
      title: t("onboarding.paywall.tl_day4_title"),
      desc: t("onboarding.paywall.tl_day4_desc", { price: priceString }),
      active: false,
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <OnboardingProgress current={18} />
      <Animated.View
        style={[
          styles.container,
          { maxWidth, opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        <View style={styles.topContent}>
          <View style={styles.headerSection}>
            <Text style={styles.headline}>{t("onboarding.paywall.headline")}</Text>
            <Text style={styles.subheadline}>
              {t("onboarding.paywall.subheadline")}
            </Text>
          </View>

          <View style={styles.timeline}>
            {TIMELINE.map((step, i) => {
              const isLast = i === TIMELINE.length - 1;
              return (
                <View key={i} style={styles.timelineRow}>
                  <View style={styles.timelineMarker}>
                    <View
                      style={[
                        styles.dot,
                        step.active ? styles.dotActive : styles.dotFuture,
                      ]}
                    >
                      <Text style={styles.dotIcon}>{step.icon}</Text>
                    </View>
                    {!isLast && <View style={styles.line} />}
                  </View>
                  <View style={styles.timelineContent}>
                    <Text
                      style={[
                        styles.timelineDay,
                        step.active && styles.timelineDayActive,
                      ]}
                    >
                      {step.day}
                    </Text>
                    <Text style={styles.timelineTitle}>{step.title}</Text>
                    <Text style={styles.timelineDesc}>{step.desc}</Text>
                  </View>
                </View>
              );
            })}
          </View>

          <Text style={styles.priceNote}>
            {t("onboarding.paywall.after_trial", { price: priceString })}
          </Text>
        </View>

        <View style={styles.ctaSection}>
          <TouchableOpacity
            style={[styles.ctaButton, loading && styles.ctaButtonDisabled]}
            onPress={handleStartTrial}
            disabled={loading}
            activeOpacity={0.85}
          >
            <Text style={styles.ctaText}>
              {loading ? t("paywall.loading") : t("onboarding.paywall.cta")}
            </Text>
          </TouchableOpacity>

          <View style={styles.legalLinks}>
            <TouchableOpacity
              onPress={() => Linking.openURL("https://project-tr21h.vercel.app/terms-en.html")}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Text style={styles.legalLink}>{t("paywall.terms")}</Text>
            </TouchableOpacity>
            <Text style={styles.legalSeparator}> · </Text>
            <TouchableOpacity
              onPress={() => Linking.openURL("https://project-tr21h.vercel.app/privacy-en.html")}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Text style={styles.legalLink}>{t("paywall.privacy")}</Text>
            </TouchableOpacity>
            <Text style={styles.legalSeparator}> · </Text>
            <TouchableOpacity onPress={handleRestore} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <Text style={styles.legalLink}>{t("paywall.restore")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const theme = {
  background: "#F5F0E8",
  text: "#2D1F0E",
  textSecondary: "#6B5A40",
  textMuted: "#8B5E3C",
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.background },
  container: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
    paddingHorizontal: 24,
    justifyContent: "space-between",
    paddingBottom: 16,
    paddingTop: 8,
  },
  topContent: {
    flex: 1,
    justifyContent: "center",
    gap: 28,
  },
  headerSection: {
    alignItems: "center",
  },
  headline: {
    fontSize: 27,
    fontWeight: "700",
    color: theme.text,
    textAlign: "center",
    lineHeight: 33,
    marginBottom: 8,
  },
  subheadline: {
    fontSize: 15,
    color: theme.textSecondary,
    textAlign: "center",
    lineHeight: 21,
  },
  timeline: {
    paddingHorizontal: 4,
  },
  timelineRow: {
    flexDirection: "row",
    gap: 16,
  },
  timelineMarker: {
    alignItems: "center",
    width: 48,
  },
  dot: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  dotActive: {
    backgroundColor: "#D4521C",
  },
  dotFuture: {
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "#D4521C",
  },
  dotIcon: { fontSize: 20 },
  line: {
    flex: 1,
    width: 2,
    minHeight: 22,
    backgroundColor: "#D4521C",
    marginVertical: 4,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 24,
    paddingTop: 4,
  },
  timelineDay: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  timelineDayActive: {
    color: "#D4521C",
  },
  timelineTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.text,
    marginBottom: 4,
  },
  timelineDesc: {
    fontSize: 14,
    color: theme.textSecondary,
    lineHeight: 20,
  },
  priceNote: {
    fontSize: 13,
    color: theme.textMuted,
    textAlign: "center",
  },
  ctaSection: {
    gap: 12,
    paddingTop: 8,
  },
  ctaButton: {
    backgroundColor: "#D4521C",
    borderRadius: 16,
    padding: 17,
    alignItems: "center",
  },
  ctaButtonDisabled: {
    backgroundColor: "#C8A882",
  },
  ctaText: {
    fontSize: 17,
    fontWeight: "700",
    color: "#FFF5EE",
    letterSpacing: 0.3,
  },
  legalLinks: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  legalLink: {
    fontSize: 11,
    color: theme.textMuted,
    textDecorationLine: "underline",
  },
  legalSeparator: {
    fontSize: 11,
    color: theme.textMuted,
  },
});
