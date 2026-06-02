import { identify, track } from "@/src/analytics";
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
  const [pricePerMonth, setPricePerMonth] = useState("1,67€");

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    getAnnualPackage().then((p) => {
      if (p) {
        setPkg(p);
        setPriceString(p.product.priceString);

        const monthlyPrice = p.product.price / 12;
        const currencyCode = p.product.currencyCode ?? "EUR";
        const formatted = new Intl.NumberFormat(undefined, {
          style: "currency",
          currency: currencyCode,
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(monthlyPrice);
        setPricePerMonth(formatted);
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

    if (!hasPremium) {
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

  async function handleContinueWithoutPremium() {
    track("paywall_skipped", { source: "onboarding" });
    await finishOnboarding(false);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <Animated.View
        style={[
          styles.container,
          { maxWidth, opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        <View style={styles.headerSection}>
          <Text style={styles.headline}>{t("paywall.headline")}</Text>
          <Text style={styles.subheadline}>{t("paywall.subheadline")}</Text>
        </View>

        <View style={styles.featuresRow}>
          {[
            { icon: "🏃", label: t("paywall.feature_sports") },
            { icon: "🔥", label: t("paywall.feature_modes") },
            { icon: "⚡", label: t("paywall.feature_streak") },
          ].map((feature, i) => (
            <View key={i} style={styles.featurePill}>
              <Text style={styles.featureIcon}>{feature.icon}</Text>
              <Text style={styles.featureLabel}>{feature.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.priceSection}>
          <Text style={styles.priceMain}>{priceString}</Text>
          <Text style={styles.priceYear}>{t("paywall.per_year")}</Text>
          <Text style={styles.priceMonthly}>
            {t("paywall.monthly_equiv", { price: pricePerMonth })}
          </Text>
          <View style={styles.trialBadge}>
            <Text style={styles.trialBadgeText}>{t("paywall.trial_badge")}</Text>
          </View>
        </View>

        <View style={styles.ctaSection}>
          <TouchableOpacity
            style={[styles.ctaButton, loading && styles.ctaButtonDisabled]}
            onPress={handleStartTrial}
            disabled={loading}
            activeOpacity={0.85}
          >
            <Text style={styles.ctaText}>
              {loading ? t("paywall.loading") : t("paywall.cta")}
            </Text>
          </TouchableOpacity>

          <Text style={styles.legalText}>
            {t("paywall.trial_warning", { price: priceString })}
          </Text>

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

          <TouchableOpacity
            onPress={handleContinueWithoutPremium}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.skipLink}>{t("paywall.skip")}</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const theme = {
  background: "#F5F0E8",
  backgroundCard: "#E8DCC8",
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
  headerSection: {
    flex: 0.28,
    justifyContent: "center",
  },
  headline: {
    fontSize: 28,
    fontWeight: "700",
    color: theme.text,
    textAlign: "center",
    lineHeight: 34,
    marginBottom: 10,
  },
  subheadline: {
    fontSize: 15,
    color: theme.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
  featuresRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    flex: 0.15,
    alignItems: "center",
  },
  featurePill: {
    backgroundColor: theme.backgroundCard,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
  },
  featureIcon: {
    fontSize: 14,
  },
  featureLabel: {
    fontSize: 12,
    color: theme.textSecondary,
    fontWeight: "500",
  },
  priceSection: {
    flex: 0.32,
    alignItems: "center",
    justifyContent: "center",
  },
  priceMain: {
    fontSize: 56,
    fontWeight: "800",
    color: theme.text,
    textAlign: "center",
    lineHeight: 60,
  },
  priceYear: {
    fontSize: 16,
    color: theme.textSecondary,
    textAlign: "center",
    marginTop: 2,
  },
  priceMonthly: {
    fontSize: 13,
    color: theme.textMuted,
    textAlign: "center",
    marginTop: 4,
  },
  trialBadge: {
    backgroundColor: "rgba(212, 82, 28, 0.15)",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: 10,
  },
  trialBadgeText: {
    fontSize: 12,
    color: "#D4521C",
    fontWeight: "600",
  },
  ctaSection: {
    flex: 0.25,
    justifyContent: "flex-end",
    gap: 10,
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
  legalText: {
    fontSize: 11,
    color: theme.textMuted,
    textAlign: "center",
    lineHeight: 15,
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
  skipLink: {
    fontSize: 12,
    color: theme.textMuted,
    textAlign: "center",
  },
});
