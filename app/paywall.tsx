import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import {
    getAnnualPackage,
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
import Purchases, { PurchasesPackage } from "react-native-purchases";
import { SafeAreaView } from "react-native-safe-area-context";

const TIMELINE = [
  {
    iconName: "lock-open-outline" as const,
    titleKey: "onboarding.paywall.tl_today_title",
    descKey: "onboarding.paywall.tl_today_desc",
    active: true,
  },
  {
    iconName: "notifications-outline" as const,
    titleKey: "onboarding.paywall.tl_day2_title",
    descKey: "onboarding.paywall.tl_day2_desc",
    active: false,
  },
  {
    iconName: "sparkles-outline" as const,
    titleKey: "onboarding.paywall.tl_day3_title",
    descKey: "onboarding.paywall.tl_day3_desc",
    active: false,
  },
] as const;

export default function PaywallModal() {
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
      console.log("Package loaded:", p?.product.identifier, p?.product.priceString);
      setPkg(p);
      if (p) {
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

    track('paywall_viewed', { source: 'in_app' });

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

  async function handleStartTrial() {
    if (!pkg) {
      Alert.alert(
        t("onboarding.paywall.unavailable_title"),
        t("onboarding.paywall.unavailable_body"),
        [{ text: "OK" }],
      );
      return;
    }
    setLoading(true);
    track('paywall_trial_started', { source: 'in_app' });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      if (customerInfo.entitlements.active["premium"]) {
        await Storage.setPremium(true);
        track('paywall_purchase_completed', { source: 'in_app', price: priceString });
        router.back();
      }
    } catch (e: any) {
      if (!e.userCancelled) {
        console.error("Purchase error:", e);
        Alert.alert(
          t("onboarding.paywall.purchase_error_title"),
          t("onboarding.paywall.purchase_error_body"),
        );
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleRestore() {
    setLoading(true);
    const success = await restorePurchases();
    if (success) {
      await Storage.setPremium(true);
      setLoading(false);
      router.back();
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
      {/* Close button */}
      <TouchableOpacity
        style={styles.closeBtn}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          track('paywall_skipped', { source: 'in_app' });
          router.back();
        }}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="close" size={24} color="#8B5E3C" />
      </TouchableOpacity>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
        >
          {/* Headline */}
          <Text style={styles.headline}>
            {t("onboarding.paywall.tl_headline")}
          </Text>
          <Text style={styles.subtitle}>
            {t("onboarding.paywall.tl_subtitle")}
          </Text>

          {/* Timeline */}
          <View style={styles.timeline}>
            {TIMELINE.map((step, i) => (
              <View key={i} style={styles.timelineRow}>
                {/* Left column: badge + connector */}
                <View style={styles.timelineLeft}>
                  <View
                    style={[
                      styles.badge,
                      step.active ? styles.badgeActive : styles.badgeInactive,
                    ]}
                  >
                    <Ionicons
                      name={step.iconName}
                      size={18}
                      color={step.active ? "#FFF5EE" : "#8B5E3C"}
                    />
                  </View>
                  {i < TIMELINE.length - 1 && (
                    <View style={styles.connector} />
                  )}
                </View>

                {/* Right column: text */}
                <View style={styles.timelineContent}>
                  <Text style={styles.stepTitle}>{t(step.titleKey)}</Text>
                  <Text style={styles.stepDesc}>{t(step.descKey)}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Subscription info */}
          <Text style={styles.subscriptionTitle}>
            {t("onboarding.paywall.tl_subscription_title")}
          </Text>
          <Text style={styles.subscriptionDuration}>
            {t("onboarding.paywall.tl_subscription_duration")}
          </Text>

          {/* Price — most prominent */}
          <Text style={styles.priceMain}>{priceString}</Text>
          <Text style={styles.pricePeriod}>
            {t("onboarding.paywall.price_period_dynamic", { monthly: pricePerMonth })}
          </Text>
          <Text style={styles.trialText}>
            {t("onboarding.paywall.tl_trial_text")}
          </Text>

          {/* Legal links */}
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

          <Text style={styles.trialWarning}>
            {t("paywall.trial_warning", { price: priceString })}
          </Text>

          {/* CTA */}
          <TouchableOpacity
            style={[styles.ctaBtn, loading && styles.ctaBtnDisabled]}
            onPress={handleStartTrial}
            disabled={loading}
            activeOpacity={0.85}
          >
            <Text style={styles.ctaText}>
              {loading
                ? t("onboarding.paywall.tl_loading")
                : t("onboarding.paywall.tl_cta")}
            </Text>
          </TouchableOpacity>
          <Text style={styles.trialNote}>
            {t("onboarding.paywall.tl_trial_note", { price: priceString })}
          </Text>

          {/* Footer */}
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

const BADGE_SIZE = 44;
const CONNECTOR_WIDTH = 2;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F0E8" },
  responsiveWrapper: { flex: 1, width: "100%", alignSelf: "center" },
  scroll: { paddingHorizontal: 28, paddingBottom: 40 },
  closeBtn: {
    marginTop: 12,
    marginLeft: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#E8DCC8",
    alignItems: "center",
    justifyContent: "center",
  },
  headline: {
    fontSize: 26,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 34,
    marginTop: 28,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: "#8B5E3C",
    marginBottom: 36,
  },
  timeline: { marginBottom: 28 },
  timelineRow: { flexDirection: "row", gap: 16 },
  timelineLeft: {
    alignItems: "center",
    width: BADGE_SIZE,
  },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: BADGE_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeActive: {
    backgroundColor: "#D4521C",
  },
  badgeInactive: {
    backgroundColor: "#E8DCC8",
    borderWidth: 1.5,
    borderColor: "#C8A882",
  },
  connector: {
    width: CONNECTOR_WIDTH,
    flex: 1,
    minHeight: 20,
    backgroundColor: "#D4C5A9",
    marginVertical: 4,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 28,
    paddingTop: 4,
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#2D1F0E",
    marginBottom: 3,
  },
  stepDesc: {
    fontSize: 13,
    color: "#6B5A40",
    lineHeight: 18,
  },
  subscriptionTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#2D1F0E",
    marginBottom: 4,
  },
  subscriptionDuration: {
    fontSize: 14,
    color: "#6B5A40",
    marginBottom: 16,
  },
  priceMain: {
    fontSize: 48,
    fontWeight: "700",
    color: "#2D1F0E",
  },
  pricePeriod: {
    fontSize: 15,
    color: "#6B5A40",
    marginTop: 4,
    marginBottom: 8,
  },
  trialText: {
    fontSize: 13,
    color: "#8B5E3C",
    marginTop: 4,
    marginBottom: 20,
  },
  legalLinks: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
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
  trialNote: {
    fontSize: 13,
    color: "#8B5E3C",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 4,
  },
  trialWarning: {
    fontSize: 12,
    color: "#6B5A40",
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 16,
    paddingHorizontal: 8,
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
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  footerLink: {
    fontSize: 12,
    color: "#C8A882",
  },
  footerSep: {
    fontSize: 12,
    color: "#D4C5A9",
  },
});
