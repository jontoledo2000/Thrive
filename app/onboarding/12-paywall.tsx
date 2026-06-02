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
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    ScrollView,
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

    track('paywall_viewed', { source: 'onboarding' });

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
      sport: s || 'running',
      mode: m || 'impulso',
      is_premium: hasPremium,
      language: await Storage.getLanguage(),
    });
    track('onboarding_completed', {
      sport: s || 'running',
      mode: m || 'impulso',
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
    track('paywall_trial_started', { source: 'onboarding' });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (pkg) {
      const success = await purchasePackage(pkg);
      if (success) {
        await Storage.setPremium(true);
        track('paywall_purchase_completed', { source: 'onboarding', price: priceString });
      } else {
        track('paywall_skipped', { source: 'onboarding' });
      }
    } else {
      await Storage.setPremium(true);
      track('paywall_purchase_completed', { source: 'onboarding', price: priceString });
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

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
          >
            <Text style={styles.subscriptionTitle}>
              {t("paywall.subscription_title")}
            </Text>

            <Text style={styles.priceMain}>{priceString}</Text>
            <Text style={styles.priceYear}>{t("paywall.per_year")}</Text>

            <Text style={styles.priceMonthly}>
              {t("paywall.monthly_equiv", { price: pricePerMonth })}
            </Text>

            <View style={styles.benefitsList}>
              {[
                t("paywall.benefit_sports"),
                t("paywall.benefit_modes"),
                t("paywall.benefit_themes"),
                t("paywall.benefit_icons"),
                t("paywall.benefit_saved"),
              ].map((benefit, i) => (
                <View key={i} style={styles.benefitRow}>
                  <Ionicons name="checkmark-circle" size={16} color="#D4521C" />
                  <Text style={styles.benefitText}>{benefit}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.trialBadge}>{t("paywall.trial_badge")}</Text>

            <Text style={styles.trialWarning}>
              {t("paywall.trial_warning", { price: priceString })}
            </Text>

            <TouchableOpacity
              style={[styles.ctaBtn, loading && styles.ctaBtnDisabled]}
              onPress={handleStartTrial}
              disabled={loading}
              activeOpacity={0.85}
            >
              <Text style={styles.ctaText}>
                {loading
                  ? t("onboarding.paywall.tl_loading")
                  : t("paywall.cta")}
              </Text>
            </TouchableOpacity>

            <View style={styles.legalLinks}>
              <TouchableOpacity
                onPress={() => Linking.openURL("https://project-tr21h.vercel.app/terms-en.html")}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Text style={styles.legalLink}>{t("onboarding.paywall.tl_terms")}</Text>
              </TouchableOpacity>
              <Text style={styles.legalSeparator}> · </Text>
              <TouchableOpacity
                onPress={() => Linking.openURL("https://project-tr21h.vercel.app/privacy-en.html")}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Text style={styles.legalLink}>{t("onboarding.paywall.tl_privacy")}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.footer}>
              <TouchableOpacity onPress={handleRestore} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                <Text style={styles.footerLink}>
                  {t("onboarding.paywall.restore")}
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const theme = {
  textSecondary: "#6B5A40",
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F0E8" },
  responsiveWrapper: { flex: 1, width: "100%", alignSelf: "center" },
  scroll: { paddingHorizontal: 28, paddingBottom: 24, paddingTop: 48 },
  subscriptionTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "#8B5E3C",
    textAlign: "center",
    marginBottom: 8,
  },
  priceMain: {
    fontSize: 64,
    fontWeight: "800",
    color: "#2D1F0E",
    textAlign: "center",
    lineHeight: 70,
  },
  priceYear: {
    fontSize: 18,
    fontWeight: "400",
    color: "#6B5A40",
    textAlign: "center",
    marginBottom: 8,
  },
  priceMonthly: {
    fontSize: 13,
    color: "#8B5E3C",
    textAlign: "center",
    marginBottom: 12,
  },
  benefitsList: {
    marginVertical: 16,
    gap: 8,
    alignSelf: "center",
    width: "100%",
    maxWidth: 320,
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  benefitText: {
    fontSize: 14,
    color: theme.textSecondary,
    flex: 1,
  },
  trialBadge: {
    fontSize: 12,
    color: "#8B5E3C",
    textAlign: "center",
    marginBottom: 8,
    fontStyle: "italic",
  },
  trialWarning: {
    fontSize: 11,
    color: "#8B5E3C",
    textAlign: "center",
    lineHeight: 16,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  ctaBtn: {
    backgroundColor: "#D4521C",
    borderRadius: 50,
    paddingVertical: 18,
    alignItems: "center",
    marginBottom: 20,
  },
  ctaBtnDisabled: {
    backgroundColor: "#C8A882",
  },
  ctaText: {
    fontSize: 17,
    fontWeight: "700",
    color: "#FFF5EE",
    letterSpacing: 0.4,
  },
  legalLinks: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  legalLink: {
    fontSize: 13,
    color: "#8B5E3C",
    textDecorationLine: "underline",
  },
  legalSeparator: {
    fontSize: 13,
    color: "#D4C5A9",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  footerLink: {
    fontSize: 12,
    color: "#C8A882",
  },
});
