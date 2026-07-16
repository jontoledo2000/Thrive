import { track } from "@/src/analytics";
import { t } from "@/src/i18n";
import { OnboardingSession } from "@/src/onboardingSession";
import { FREE_LIMITS } from "@/src/premium";
import type { Mode } from "@/src/quotes";
import {
    getAnnualPackage,
    purchasePackage,
    restorePurchases,
} from "@/src/revenue";
import { setAppIcon } from "@/src/appIcon";
import type { AppIconId } from "@/src/appIcon";
import { Storage } from "@/src/storage";
import type { ThemeId } from "@/src/theme";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Animated,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { PurchasesPackage } from "react-native-purchases";
import { SafeAreaView } from "react-native-safe-area-context";

const TIMELINE_ICONS = ["🔓", "🔔", "✨"] as const;

export default function Paywall() {
  const router = useRouter();
  const [pkg, setPkg] = useState<PurchasesPackage | null>(null);
  const [loading, setLoading] = useState(false);
  const [priceString, setPriceString] = useState("19,99€/año");

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(20)).current;
  const timelineOpacity = useRef(new Animated.Value(0)).current;
  const timelineY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    track("onboarding_paywall_viewed");

    getAnnualPackage().then((p) => {
      if (p) {
        setPkg(p);
        setPriceString(p.product.priceString + "/año");
      }
    });

    Animated.parallel([
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(headerY, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    const t1 = setTimeout(() => {
      Animated.parallel([
        Animated.timing(timelineOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(timelineY, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }, 300);

    return () => clearTimeout(t1);
  }, []);

  async function finishOnboarding(hasPremium: boolean = false) {
    const [n, s, m] = await Promise.all([
      OnboardingSession.getName(),
      OnboardingSession.getSport(),
      OnboardingSession.getRecommendedMode(),
    ]);

    const rawSport = s || "running";
    const finalSport =
      hasPremium || FREE_LIMITS.sports.includes(rawSport) ? rawSport : "running";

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

    if (hasPremium) {
      const preferredTheme = await OnboardingSession.getPreferredTheme();
      const preferredIcon = await OnboardingSession.getPreferredIcon();
      if (preferredTheme) await Storage.setTheme(preferredTheme as ThemeId);
      if (preferredIcon) await setAppIcon(preferredIcon as AppIconId);
    } else {
      await Storage.setColorScheme("system");
      await Storage.setSelectedIcon("default");
    }

    await OnboardingSession.clear();
    router.replace("/(tabs)/home");
  }

  async function handleStartTrial() {
    setLoading(true);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    track("onboarding_paywall_trial_started");
    if (pkg) {
      const success = await purchasePackage(pkg);
      if (success) await Storage.setPremium(true);
    } else {
      // Fallback desarrollo — sin RevenueCat disponible en Expo Go
      await Storage.setPremium(true);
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
    }
  }

  async function handleClose() {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    track("onboarding_paywall_dismissed");
    await finishOnboarding();
  }

  const TIMELINE = [
    {
      icon: TIMELINE_ICONS[0],
      day: t("onboarding.paywall.timeline_today_day"),
      title: t("onboarding.paywall.timeline_today_title"),
      desc: t("onboarding.paywall.timeline_today_desc"),
      active: true,
    },
    {
      icon: TIMELINE_ICONS[1],
      day: t("onboarding.paywall.timeline_day2_day"),
      title: t("onboarding.paywall.timeline_day2_title"),
      desc: t("onboarding.paywall.timeline_day2_desc"),
      active: false,
    },
    {
      icon: TIMELINE_ICONS[2],
      day: t("onboarding.paywall.timeline_day4_day"),
      title: t("onboarding.paywall.timeline_day4_title"),
      desc: t("onboarding.paywall.timeline_day4_desc", { price: priceString }),
      active: false,
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity
        style={styles.closeButton}
        onPress={handleClose}
        disabled={loading}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <Ionicons name="close" size={22} color="#8B5E3C" />
      </TouchableOpacity>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.header,
            { opacity: headerOpacity, transform: [{ translateY: headerY }] },
          ]}
        >
          <Text style={styles.heading}>{t("onboarding.paywall.heading")}</Text>
          <Text style={styles.subheading}>
            {t("onboarding.paywall.subheading")}
          </Text>
        </Animated.View>

        <Animated.View
          style={[
            styles.timeline,
            {
              opacity: timelineOpacity,
              transform: [{ translateY: timelineY }],
            },
          ]}
        >
          {TIMELINE.map((step, i) => (
            <View key={i} style={styles.timelineRow}>
              <View style={styles.timelineLeft}>
                <View
                  style={[
                    styles.timelineCircle,
                    step.active && styles.timelineCircleActive,
                  ]}
                >
                  <Text style={styles.timelineEmoji}>{step.icon}</Text>
                </View>
                {i < TIMELINE.length - 1 && (
                  <View style={styles.timelineConnector} />
                )}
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
          ))}
        </Animated.View>

        <Text style={styles.priceNote}>
          {t("onboarding.paywall.after_trial", { price: priceString })}
        </Text>
      </ScrollView>

      <View style={styles.bottom}>
        <TouchableOpacity
          style={styles.cta}
          onPress={handleStartTrial}
          disabled={loading}
          activeOpacity={0.9}
        >
          <Text style={styles.ctaText}>
            {loading
              ? t("onboarding.paywall.processing")
              : t("onboarding.paywall.button_trial")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleRestore} disabled={loading}>
          <Text style={styles.restore}>
            {t("onboarding.paywall.restore")}
          </Text>
        </TouchableOpacity>
        <Text style={styles.legal}>{t("onboarding.paywall.legal")}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F0E8" },
  closeButton: {
    position: "absolute",
    top: 16,
    right: 20,
    zIndex: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#E8DCC8",
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: { paddingBottom: 8 },
  header: { paddingHorizontal: 28, paddingTop: 56 },
  heading: {
    fontSize: 26,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 32,
  },
  subheading: { fontSize: 14, color: "#6B5A40", marginTop: 10, lineHeight: 20 },
  timeline: { marginHorizontal: 24, marginTop: 32 },
  timelineRow: { flexDirection: "row", gap: 16 },
  timelineLeft: { alignItems: "center", width: 40 },
  timelineCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "#D4521C",
    alignItems: "center",
    justifyContent: "center",
  },
  timelineCircleActive: { backgroundColor: "#D4521C" },
  timelineEmoji: { fontSize: 16 },
  timelineConnector: {
    width: 2,
    flex: 1,
    minHeight: 20,
    backgroundColor: "#D4521C",
    marginVertical: 4,
  },
  timelineContent: { flex: 1, paddingBottom: 22 },
  timelineDay: {
    fontSize: 11,
    fontWeight: "600",
    color: "#8B5E3C",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: 8,
  },
  timelineDayActive: { color: "#D4521C" },
  timelineTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#2D1F0E",
    marginTop: 3,
  },
  timelineDesc: {
    fontSize: 13,
    color: "#6B5A40",
    marginTop: 3,
    lineHeight: 18,
  },
  priceNote: {
    fontSize: 13,
    color: "#8B5E3C",
    textAlign: "center",
    marginTop: 12,
  },
  bottom: { paddingHorizontal: 24, paddingBottom: 16, paddingTop: 8 },
  cta: {
    backgroundColor: "#D4521C",
    borderRadius: 16,
    padding: 18,
    alignItems: "center",
  },
  ctaText: { fontSize: 16, fontWeight: "600", color: "#FFF5EE" },
  restore: {
    fontSize: 12,
    color: "#C8A882",
    textAlign: "center",
    marginTop: 14,
  },
  legal: { fontSize: 11, color: "#C8A882", textAlign: "center", marginTop: 8 },
});
