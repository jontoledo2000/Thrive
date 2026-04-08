import { OnboardingButton } from "@/components/OnboardingButton";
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

const SPORT_LABEL: Record<string, string> = {
  running: "Running",
  gym: "Gym",
  yoga: "Yoga",
  cycling: "Ciclismo",
};

const MODE_LABEL: Record<string, string> = {
  calma: "Calma",
  impulso: "Impulso",
  humor: "Humor",
  militar: "Militar",
};

const TIMELINE_ICONS = [
  "lock-open-outline",
  "notifications-outline",
  "star-outline",
] as const;

export default function Paywall() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [sport, setSport] = useState("running");
  const [mode, setMode] = useState("impulso");
  const [notifCount, setNotifCount] = useState(3);
  const [pkg, setPkg] = useState<PurchasesPackage | null>(null);
  const [loading, setLoading] = useState(false);
  const [priceString, setPriceString] = useState("19,99€/año");

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(20)).current;
  const planOpacity = useRef(new Animated.Value(0)).current;
  const timelineOpacity = useRef(new Animated.Value(0)).current;
  const timelineY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    async function load() {
      const [n, s, m, c] = await Promise.all([
        OnboardingSession.getName(),
        OnboardingSession.getSport(),
        OnboardingSession.getRecommendedMode(),
        OnboardingSession.getNotifCount(),
      ]);
      setName(n);
      setSport(s || "running");
      setMode(m || "impulso");
      setNotifCount(c);
    }
    load();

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
      Animated.timing(planOpacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }).start();
    }, 300);

    const t2 = setTimeout(() => {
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
    }, 600);

    return () => [t1, t2].forEach(clearTimeout);
  }, []);

  async function finishOnboarding(hasPremium: boolean = false) {
    const [n, s, m] = await Promise.all([
      OnboardingSession.getName(),
      OnboardingSession.getSport(),
      OnboardingSession.getRecommendedMode(),
    ]);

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
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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
      Alert.alert(
        "Sin compras",
        "No encontramos compras anteriores asociadas a tu cuenta de App Store.",
      );
    }
  }

  async function handleSkip() {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await finishOnboarding();
  }

  const PLAN_ITEMS = [
    {
      icon: "flash-outline" as const,
      text: `Modo ${MODE_LABEL[mode] ?? mode} — personalizado para ti`,
    },
    {
      icon: "barbell-outline" as const,
      text: `${SPORT_LABEL[sport] ?? sport} — frases específicas`,
    },
    {
      icon: "notifications-outline" as const,
      text: `${notifCount} recordatorios diarios`,
    },
  ];

  const TIMELINE = [
    {
      icon: TIMELINE_ICONS[0],
      title: t("onboarding.paywall.timeline_today_title"),
      desc: t("onboarding.paywall.timeline_today_desc"),
      active: true,
    },
    {
      icon: TIMELINE_ICONS[1],
      title: t("onboarding.paywall.timeline_day2_title"),
      desc: t("onboarding.paywall.timeline_day2_desc"),
      active: false,
    },
    {
      icon: TIMELINE_ICONS[2],
      title: t("onboarding.paywall.timeline_day3_title"),
      desc: t("onboarding.paywall.timeline_day3_desc"),
      active: false,
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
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
          <Text style={styles.eyebrow}>{t("onboarding.paywall.eyebrow")}</Text>
          <Text style={styles.heading}>
            {t("onboarding.paywall.heading_1")}{" "}
            <Text style={styles.headingAccent}>
              {t("onboarding.paywall.heading_accent")}
            </Text>
          </Text>
          <Text style={styles.subheading}>
            {t("onboarding.paywall.subheading")}
          </Text>
        </Animated.View>

        <Animated.View style={[styles.planCard, { opacity: planOpacity }]}>
          <Text style={styles.planLabel}>
            {t("onboarding.paywall.plan_label")}
          </Text>
          {PLAN_ITEMS.map((item, i) => (
            <View key={i}>
              {i > 0 && <View style={styles.separator} />}
              <View style={styles.planRow}>
                <Ionicons name={item.icon} size={16} color="#D4521C" />
                <Text style={styles.planItemText}>{item.text}</Text>
              </View>
            </View>
          ))}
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
                  <Ionicons
                    name={step.icon}
                    size={18}
                    color={step.active ? "#FFF5EE" : "#8B5E3C"}
                  />
                </View>
                {i < TIMELINE.length - 1 && (
                  <View style={styles.timelineConnector} />
                )}
              </View>
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>{step.title}</Text>
                <Text style={styles.timelineDesc}>{step.desc}</Text>
              </View>
            </View>
          ))}
        </Animated.View>

        <Text style={styles.price}>{priceString} · Cancela cuando quieras</Text>
      </ScrollView>

      <View style={styles.bottom}>
        <Text style={styles.noPayment}>
          {t("onboarding.paywall.no_payment")}
        </Text>
        <OnboardingButton
          label={
            loading ? "Procesando..." : t("onboarding.paywall.button_trial")
          }
          onPress={handleStartTrial}
          disabled={loading}
          variant="primary"
        />
        <TouchableOpacity
          onPress={handleSkip}
          style={{ paddingVertical: 12, alignItems: "center", marginTop: 4 }}
          activeOpacity={0.7}
        >
          <Text style={{ fontSize: 13, color: "#C8A882" }}>
            {t("onboarding.paywall.maybe_later") as string}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleRestore} disabled={loading}>
          <Text style={styles.restore}>Restaurar compras</Text>
        </TouchableOpacity>
        <Text style={styles.legal}>{t("onboarding.paywall.legal")}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F0E8" },
  scroll: { paddingBottom: 8 },
  header: { paddingHorizontal: 28, paddingTop: 40 },
  eyebrow: {
    fontSize: 12,
    color: "#C8A882",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  heading: {
    fontSize: 26,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 32,
  },
  headingAccent: { color: "#D4521C" },
  subheading: { fontSize: 14, color: "#6B5A40", marginTop: 10, lineHeight: 20 },
  planCard: {
    backgroundColor: "#2D1F0E",
    borderRadius: 20,
    marginHorizontal: 24,
    marginTop: 24,
    padding: 20,
  },
  planLabel: {
    fontSize: 10,
    color: "#8B5E3C",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    marginBottom: 12,
  },
  planRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
  },
  planItemText: { fontSize: 13, color: "#F5F0E8", flex: 1 },
  separator: { height: 0.5, backgroundColor: "#3A3226" },
  timeline: { marginHorizontal: 24, marginTop: 24 },
  timelineRow: { flexDirection: "row", gap: 16 },
  timelineLeft: { alignItems: "center", width: 40 },
  timelineCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E8DCC8",
    alignItems: "center",
    justifyContent: "center",
  },
  timelineCircleActive: { backgroundColor: "#D4521C" },
  timelineConnector: {
    width: 2,
    flex: 1,
    minHeight: 16,
    backgroundColor: "#E8DCC8",
    marginVertical: 4,
  },
  timelineContent: { flex: 1, paddingBottom: 20 },
  timelineTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#2D1F0E",
    marginTop: 10,
  },
  timelineDesc: {
    fontSize: 13,
    color: "#6B5A40",
    marginTop: 3,
    lineHeight: 18,
  },
  price: {
    fontSize: 13,
    color: "#8B5E3C",
    textAlign: "center",
    marginTop: 20,
    marginBottom: 8,
  },
  bottom: { paddingHorizontal: 24, paddingBottom: 16, paddingTop: 8 },
  noPayment: {
    fontSize: 13,
    color: "#8B5E3C",
    textAlign: "center",
    marginBottom: 12,
  },
  restore: {
    fontSize: 12,
    color: "#C8A882",
    textAlign: "center",
    marginTop: 8,
  },
  legal: { fontSize: 11, color: "#C8A882", textAlign: "center", marginTop: 8 },
});
