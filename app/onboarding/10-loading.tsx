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

const STEP_KEYS = ["step_1", "step_2", "step_3", "step_4"] as const;
const STEP_TIMINGS = [400, 1000, 1700, 2400];
const DONE_DELAY = 2800;
const NAV_DELAY = 3000;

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
    } else if (visible) {
      opacity.setValue(1);
      translateX.setValue(0);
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
  const [progress, setProgress] = useState(0);
  const [visibleSteps, setVisibleSteps] = useState(0);
  const [showDone, setShowDone] = useState(false);
  const skipped = useRef(false);
  const navigated = useRef(false);

  const animatedProgress = useRef(new Animated.Value(0)).current;
  const circlePulse = useRef(new Animated.Value(1)).current;
  const doneOpacity = useRef(new Animated.Value(0)).current;

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  function goToSummary() {
    if (navigated.current) return;
    navigated.current = true;
    router.replace("/onboarding/11-summary");
  }

  useEffect(() => {
    Animated.timing(animatedProgress, {
      toValue: 100,
      duration: NAV_DELAY,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: false,
    }).start();

    const listener = animatedProgress.addListener(({ value }) => {
      setProgress(Math.round(value));
    });

    Animated.loop(
      Animated.sequence([
        Animated.timing(circlePulse, {
          toValue: 1.04,
          duration: 500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(circlePulse, {
          toValue: 1,
          duration: 500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    ).start();

    const stepTimers = STEP_TIMINGS.map((delay, i) =>
      setTimeout(() => {
        setVisibleSteps(i + 1);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }, delay),
    );

    const doneTimer = setTimeout(() => {
      setShowDone(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Animated.timing(doneOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }, DONE_DELAY);

    const navTimer = setTimeout(goToSummary, NAV_DELAY);

    timers.current = [...stepTimers, doneTimer, navTimer];

    return () => {
      animatedProgress.removeListener(listener);
      timers.current.forEach(clearTimeout);
    };
  }, []);

  function handleSkip() {
    if (skipped.current || navigated.current) return;
    skipped.current = true;
    timers.current.forEach(clearTimeout);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    animatedProgress.stopAnimation();
    animatedProgress.setValue(100);
    setProgress(100);
    setVisibleSteps(STEP_KEYS.length);
    setShowDone(true);
    doneOpacity.setValue(1);

    setTimeout(goToSummary, 200);
  }

  return (
    <TouchableWithoutFeedback onPress={handleSkip}>
      <SafeAreaView style={styles.container}>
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

          {!showDone && (
            <Text style={styles.skipHint}>{t("onboarding.loading.skip")}</Text>
          )}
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
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  circleWrapper: {
    marginBottom: 48,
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
    gap: 12,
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
    marginTop: 28,
    fontSize: 16,
    fontWeight: "500",
    color: "#2D1F0E",
  },
  skipHint: {
    marginTop: 28,
    fontSize: 12,
    color: "#C8A882",
  },
});
