import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Animated,
    Easing,
    StyleSheet,
    Text,
    TouchableWithoutFeedback,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const STEP_KEYS = [
  "step_sport",
  "step_age",
  "step_gender",
  "step_goal",
  "step_frequency",
  "step_barrier",
  "step_profile",
] as const;
// Evenly distributed across the ~3s window
const STEP_TIMINGS = [300, 700, 1100, 1500, 1900, 2300, 2700];
const TOTAL_MS = 3000;

function CheckItem({ label, visible }: { label: string; visible: boolean }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(-16)).current;
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (visible && !hasAnimated.current) {
      hasAnimated.current = true;
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(translateX, {
          toValue: 0,
          duration: 250,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  return (
    <Animated.View
      style={[styles.checkItem, { opacity, transform: [{ translateX }] }]}
    >
      <View style={styles.checkCircle}>
        <Text style={styles.checkMark}>✓</Text>
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Animated.View>
  );
}

export default function Loading() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
  const [progress, setProgress] = useState(0);
  const [visibleSteps, setVisibleSteps] = useState(0);
  const [showDone, setShowDone] = useState(false);

  const animatedProgress = useRef(new Animated.Value(0)).current;
  const circlePulse = useRef(new Animated.Value(1)).current;
  const doneOpacity = useRef(new Animated.Value(0)).current;

  const navigated = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  function goNext() {
    if (navigated.current) return;
    navigated.current = true;
    timers.current.forEach(clearTimeout);
    router.replace("/onboarding/11-summary");
  }

  useEffect(() => {
    track("onboarding_loading_viewed");

    // Progress counter
    Animated.timing(animatedProgress, {
      toValue: 100,
      duration: TOTAL_MS,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: false,
    }).start();

    const listener = animatedProgress.addListener(({ value }) => {
      setProgress(Math.round(value));
    });

    // Circle pulse loop
    Animated.loop(
      Animated.sequence([
        Animated.timing(circlePulse, {
          toValue: 1.04,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(circlePulse, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    ).start();

    // Steps
    const stepTimers = STEP_TIMINGS.map((delay, i) =>
      setTimeout(() => {
        setVisibleSteps(i + 1);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }, delay),
    );

    // Done text
    const doneTimer = setTimeout(() => {
      setShowDone(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Animated.timing(doneOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }, TOTAL_MS - 200);

    // Navigate
    const navTimer = setTimeout(goNext, TOTAL_MS + 400);

    timers.current = [...stepTimers, doneTimer, navTimer];

    return () => {
      animatedProgress.removeListener(listener);
      timers.current.forEach(clearTimeout);
    };
  }, []);

  function handleSkip() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    goNext();
  }

  return (
    <TouchableWithoutFeedback onPress={handleSkip}>
      <SafeAreaView style={styles.container}>
        <View style={[styles.responsiveWrapper, { maxWidth }]}>
          <View style={styles.content}>
            <Animated.View
              style={[
                styles.circleWrapper,
                { transform: [{ scale: circlePulse }] },
              ]}
            >
              <View style={styles.circle}>
                <Text style={styles.percentage}>{progress}%</Text>
              </View>
            </Animated.View>

            <View style={styles.steps}>
              {STEP_KEYS.map((key, i) => (
                <CheckItem
                  key={key}
                  label={t(`onboarding.loading.${key}`)}
                  visible={visibleSteps > i}
                />
              ))}
            </View>

            <Animated.Text style={[styles.done, { opacity: doneOpacity }]}>
              {t("onboarding.loading.done")}
            </Animated.Text>
          </View>

          <Text style={styles.hint}>{t("onboarding.loading.tap_skip")}</Text>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F0E8",
  },
  responsiveWrapper: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  circleWrapper: {
    marginBottom: 40,
  },
  circle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 6,
    borderColor: "#D4521C",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EDE8DF",
  },
  percentage: {
    fontSize: 40,
    fontWeight: "700",
    color: "#2D1F0E",
  },
  steps: {
    width: "100%",
    gap: 11,
  },
  checkItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#D4521C",
    alignItems: "center",
    justifyContent: "center",
  },
  checkMark: {
    fontSize: 11,
    color: "#FFF5EE",
    fontWeight: "700",
  },
  checkLabel: {
    fontSize: 13,
    color: "#6B5A40",
  },
  done: {
    marginTop: 24,
    fontSize: 16,
    fontWeight: "500",
    color: "#2D1F0E",
  },
  hint: {
    fontSize: 13,
    color: "#C8A882",
    textAlign: "center",
    paddingBottom: 28,
  },
});
