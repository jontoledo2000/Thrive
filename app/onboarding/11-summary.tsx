import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { t } from "@/src/i18n";
import { OnboardingSession } from "@/src/onboardingSession";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Animated,
    Easing,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const SPORT_ICONS: Record<
  string,
  React.ComponentProps<typeof Ionicons>["name"]
> = {
  running: "walk-outline",
  gym: "barbell-outline",
  yoga: "leaf-outline",
  cycling: "bicycle-outline",
  pilates: "fitness-outline",
  crossfit: "flash-outline",
};

function AnimatedCard({
  children,
  delay,
  style,
}: {
  children: React.ReactNode;
  delay: number;
  style?: object;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    const timer = setTimeout(() => {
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
    }, delay);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View style={[{ opacity, transform: [{ translateY }] }, style]}>
      {children}
    </Animated.View>
  );
}

export default function Summary() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [sport, setSport] = useState("running");
  const [barrier, setBarrier] = useState("motivation");
  const [mode, setMode] = useState("impulso");
  const [goal, setGoal] = useState("consistency");
  const [frequency, setFrequency] = useState("2-3");

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    async function load() {
      const [n, s, b, m, g, f] = await Promise.all([
        OnboardingSession.getName(),
        OnboardingSession.getSport(),
        OnboardingSession.getBarrier(),
        OnboardingSession.getRecommendedMode(),
        OnboardingSession.getGoal(),
        OnboardingSession.getFrequency(),
      ]);
      setName(n);
      setSport(s || "running");
      setBarrier(b || "motivation");
      setMode(m || "impulso");
      setGoal(g || "consistency");
      setFrequency(f || "2-3");
    }
    load();

    Animated.parallel([
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(headerY, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  function handleContinue() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace("/onboarding/12-streak");
  }

  const sportName = t(`onboarding.sport.${sport}`);
  const sportIcon = SPORT_ICONS[sport] ?? "barbell-outline";
  const modeName = t(`modes.${mode}`);
  const modeDesc = t(`onboarding.summary.mode_desc_${mode}`);
  const barrierText = t(`onboarding.summary.barrier_${barrier}`);
  const goalName = t(`onboarding.goal.${goal}_label`);
  const frequencyName = t(`onboarding.frequency.${frequency}_label`);
  const buttonLabel = t("onboarding.summary.button", { name });
  const heading1 = t("onboarding.summary.heading_1", { name });

  return (
    <SafeAreaView style={styles.container}>
      <OnboardingProgress current={11} />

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
          <Text style={styles.heading}>
            {heading1}
            {"\n"}
            <Text style={styles.headingAccent}>
              {t("onboarding.summary.heading_accent")}
            </Text>
          </Text>
          <Text style={styles.subheading}>
            {t("onboarding.summary.subheading")}
          </Text>
        </Animated.View>

        <AnimatedCard delay={300} style={styles.cardDark}>
          <Text style={styles.cardLabel}>
            {t("onboarding.summary.sport_label")}
          </Text>
          <View style={styles.cardRow}>
            <Ionicons name={sportIcon} size={28} color="#D4521C" />
            <Text style={styles.cardValueLight}>{sportName}</Text>
          </View>
        </AnimatedCard>

        <AnimatedCard delay={450} style={styles.cardLight}>
          <Text style={styles.cardLabel}>
            {t("onboarding.summary.goal_label")}
          </Text>
          <View style={styles.cardRow}>
            <Ionicons name="flag-outline" size={28} color="#D4521C" />
            <Text style={styles.cardValueDark}>{goalName}</Text>
          </View>
        </AnimatedCard>

        <AnimatedCard delay={600} style={styles.cardLight}>
          <Text style={styles.cardLabel}>
            {t("onboarding.summary.frequency_label")}
          </Text>
          <View style={styles.cardRow}>
            <Ionicons name="calendar-outline" size={28} color="#D4521C" />
            <Text style={styles.cardValueDark}>{frequencyName}</Text>
          </View>
        </AnimatedCard>

        <AnimatedCard delay={750} style={styles.cardLight}>
          <Text style={styles.cardLabel}>
            {t("onboarding.summary.mode_label")}
          </Text>
          <View style={styles.cardRow}>
            <Ionicons name="flash-outline" size={28} color="#D4521C" />
            <Text style={styles.cardValueDark}>{modeName}</Text>
          </View>
          <Text style={styles.modeDesc}>{modeDesc}</Text>
        </AnimatedCard>

        <AnimatedCard delay={900} style={styles.cardLight}>
          <Text style={styles.cardLabel}>
            {t("onboarding.summary.barrier_label")}
          </Text>
          <Text style={styles.barrierText}>{barrierText}</Text>
        </AnimatedCard>

        <AnimatedCard delay={1050} style={styles.metric}>
          <Text style={styles.metricText}>
            {t("onboarding.summary.metric")}
          </Text>
        </AnimatedCard>
      </ScrollView>

      <View style={styles.bottom}>
        <OnboardingButton
          label={buttonLabel}
          onPress={handleContinue}
          variant="primary"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F0E8" },
  scroll: { paddingBottom: 16 },
  header: { paddingHorizontal: 28, paddingTop: 40 },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 34,
  },
  headingAccent: { color: "#D4521C" },
  subheading: { fontSize: 15, color: "#6B5A40", marginTop: 12, lineHeight: 22 },
  cardDark: {
    backgroundColor: "#2D1F0E",
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 24,
    marginTop: 24,
  },
  cardLight: {
    backgroundColor: "#E8DCC8",
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 24,
    marginTop: 12,
  },
  cardLabel: {
    fontSize: 10,
    color: "#8B5E3C",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    marginBottom: 12,
  },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardValueLight: { fontSize: 22, fontWeight: "600", color: "#F5F0E8" },
  cardValueDark: { fontSize: 22, fontWeight: "600", color: "#2D1F0E" },
  modeDesc: { fontSize: 13, color: "#6B5A40", marginTop: 10, lineHeight: 18 },
  barrierText: { fontSize: 15, color: "#2D1F0E", lineHeight: 22 },
  metric: { marginHorizontal: 24, marginTop: 20 },
  metricText: {
    fontSize: 13,
    color: "#8B5E3C",
    textAlign: "center",
    fontStyle: "italic",
    lineHeight: 18,
  },
  bottom: { paddingHorizontal: 24, paddingBottom: 16, paddingTop: 8 },
});
