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
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Purchases, { PurchasesPackage } from "react-native-purchases";
import { SafeAreaView } from "react-native-safe-area-context";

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

    track("paywall_viewed", { source: "in_app" });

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
    track("paywall_trial_started", { source: "in_app" });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      if (customerInfo.entitlements.active["premium"]) {
        await Storage.setPremium(true);
        track("paywall_purchase_completed", { source: "in_app", price: priceString });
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
    <SafeAreaView style={styles.safeArea}>
      <Animated.View
        style={[
          styles.container,
          { maxWidth, opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        <TouchableOpacity
          style={styles.closeButton}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            track("paywall_skipped", { source: "in_app" });
            router.back();
          }}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close" size={20} color={theme.textMuted} />
        </TouchableOpacity>

        <View style={styles.topContent}>
          <View style={styles.headerSection}>
            <Text style={styles.headline}>{t("paywall.headline")}</Text>
            <Text style={styles.subheadline}>{t("paywall.subheadline")}</Text>
          </View>

          <View style={styles.benefitsCard}>
            {[
              t("paywall.bullet_sports"),
              t("paywall.bullet_modes"),
              t("paywall.bullet_personalization"),
              t("paywall.bullet_saved"),
            ].map((label, i) => (
              <View key={i} style={styles.benefitRow}>
                <View style={styles.checkCircle}>
                  <Ionicons name="checkmark" size={15} color="#FFF5EE" />
                </View>
                <Text style={styles.benefitLabel}>{label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.priceCard}>
            <View style={styles.trialBadge}>
              <Text style={styles.trialBadgeText}>{t("paywall.trial_short")}</Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.priceMain}>{priceString}</Text>
              <Text style={styles.priceYear}>{t("paywall.per_year")}</Text>
            </View>
            <Text style={styles.priceMonthly}>
              {t("paywall.monthly_equiv", { price: pricePerMonth })}
            </Text>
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
  closeButton: {
    alignSelf: "flex-end",
    padding: 8,
    marginBottom: 4,
  },
  topContent: {
    flex: 1,
    justifyContent: "center",
    gap: 20,
  },
  headerSection: {
    alignItems: "center",
  },
  headline: {
    fontSize: 26,
    fontWeight: "700",
    color: theme.text,
    textAlign: "center",
    lineHeight: 32,
    marginBottom: 8,
  },
  subheadline: {
    fontSize: 15,
    color: theme.textSecondary,
    textAlign: "center",
    lineHeight: 21,
  },
  benefitsCard: {
    backgroundColor: theme.backgroundCard,
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 18,
    gap: 15,
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#D4521C",
    alignItems: "center",
    justifyContent: "center",
  },
  benefitLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: theme.text,
  },
  priceCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 18,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "rgba(212, 82, 28, 0.35)",
    gap: 6,
  },
  trialBadge: {
    backgroundColor: "rgba(212, 82, 28, 0.15)",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  trialBadgeText: {
    fontSize: 12,
    color: "#D4521C",
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
    marginTop: 4,
  },
  priceMain: {
    fontSize: 44,
    fontWeight: "800",
    color: theme.text,
    lineHeight: 48,
  },
  priceYear: {
    fontSize: 16,
    color: theme.textSecondary,
  },
  priceMonthly: {
    fontSize: 13,
    color: theme.textMuted,
  },
  ctaSection: {
    gap: 10,
    paddingTop: 16,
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
});
