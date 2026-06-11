import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { OnboardingSession } from "@/src/onboardingSession";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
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

const GOAL_ICONS: Record<string, string> = {
  consistency: "📅",
  restart: "🔄",
  start: "🌱",
  maintain: "🏆",
};

const FREQUENCY_ICONS: Record<string, string> = {
  "2-3": "🌱",
  "4-5": "🔥",
  daily: "⚡",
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
          duration: 450,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 450,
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
  const { maxWidth } = useDeviceType();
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
      track("onboarding_summary_viewed", {
        sport: s || "running",
        mode: m || "impulso",
        barrier: b || "motivation",
        goal: g || "consistency",
        frequency: f || "2-3",
      });
    }
    load();

    Animated.parallel([
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(headerY, {
        toValue: 0,
        duration: 450,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  function handleContinue() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace("/onboarding/13-streak");
  }

  const sportName = t(`onboarding.sport.${sport}`);
  const sportIcon = SPORT_ICONS[sport] ?? "barbell-outline";
  const modeName = t(`modes.${mode}`);
  const barrierText = t(`onboarding.summary.barrier_${barrier}`);
  const goalName = t(`onboarding.goal.${goal}`);
  const frequencyName = t(`onboarding.frequency.${frequency}`);
  const buttonLabel = t("onboarding.summary.button", { name });
  const heading1 = t("onboarding.summary.heading_1", { name });

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
        <OnboardingProgress current={12} />

        <View style={styles.content}>
          <Animated.View
            style={[
              styles.header,
              { opacity: headerOpacity, transform: [{ translateY: headerY }] },
            ]}
          >
            <Text style={styles.heading}>
              {heading1}{" "}
              <Text style={styles.headingAccent}>
                {t("onboarding.summary.heading_accent")}
              </Text>
            </Text>
          </Animated.View>

          {/* 2×2 grid — compact, no scroll */}
          <View style={styles.grid}>
            <AnimatedCard delay={250} style={[styles.cell, styles.cellDark]}>
              <Text style={styles.cellLabel}>
                {t("onboarding.summary.sport_label")}
              </Text>
              <Ionicons name={sportIcon} size={26} color="#D4521C" />
              <Text style={styles.cellValueLight}>{sportName}</Text>
            </AnimatedCard>

            <AnimatedCard delay={350} style={[styles.cell, styles.cellLight]}>
              <Text style={styles.cellLabel}>
                {t("onboarding.summary.mode_label")}
              </Text>
              <Ionicons name="flash-outline" size={26} color="#D4521C" />
              <Text style={styles.cellValueDark}>{modeName}</Text>
            </AnimatedCard>

            <AnimatedCard delay={450} style={[styles.cell, styles.cellLight]}>
              <Text style={styles.cellLabel}>
                {t("onboarding.summary.goal_label")}
              </Text>
              <Text style={styles.cellEmoji}>{GOAL_ICONS[goal] ?? "🎯"}</Text>
              <Text style={styles.cellValueDark}>{goalName}</Text>
            </AnimatedCard>

            <AnimatedCard delay={550} style={[styles.cell, styles.cellLight]}>
              <Text style={styles.cellLabel}>
                {t("onboarding.summary.frequency_label")}
              </Text>
              <Text style={styles.cellEmoji}>
                {FREQUENCY_ICONS[frequency] ?? "🔥"}
              </Text>
              <Text style={styles.cellValueDark}>{frequencyName}</Text>
            </AnimatedCard>
          </View>

          {/* Personalized challenge line */}
          <AnimatedCard delay={650} style={styles.barrierCard}>
            <Text style={styles.barrierText}>{barrierText}</Text>
          </AnimatedCard>
        </View>

        <View style={styles.bottom}>
          <OnboardingButton
            label={buttonLabel}
            onPress={handleContinue}
            variant="primary"
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F0E8" },
  responsiveWrapper: { flex: 1, width: "100%", alignSelf: "center" },
  content: { flex: 1, paddingHorizontal: 24, justifyContent: "center" },
  header: { marginBottom: 20, paddingHorizontal: 4 },
  heading: {
    fontSize: 26,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 32,
  },
  headingAccent: { color: "#D4521C" },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  cell: {
    width: "48%",
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  cellDark: { backgroundColor: "#2D1F0E" },
  cellLight: { backgroundColor: "#E8DCC8" },
  cellLabel: {
    fontSize: 10,
    color: "#8B5E3C",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  cellEmoji: { fontSize: 26, lineHeight: 30 },
  cellValueLight: { fontSize: 17, fontWeight: "700", color: "#F5F0E8" },
  cellValueDark: { fontSize: 17, fontWeight: "700", color: "#2D1F0E" },
  barrierCard: {
    backgroundColor: "#F0E6D6",
    borderRadius: 16,
    padding: 18,
    marginTop: 12,
  },
  barrierText: {
    fontSize: 14,
    color: "#6B5A40",
    lineHeight: 20,
    textAlign: "center",
  },
  bottom: { paddingHorizontal: 24, paddingBottom: 24, paddingTop: 12 },
});
