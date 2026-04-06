import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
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

const SEGMENTS = [
  { key: "heading_1", accent: false },
  { key: "heading_accent", accent: true },
  { key: "heading_2", accent: false },
] as const;

function AnimatedSegment({
  text,
  accent,
  visible,
}: {
  text: string;
  accent: boolean;
  visible: boolean;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (visible && !hasAnimated.current) {
      hasAnimated.current = true;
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
    } else if (!visible) {
      opacity.setValue(0);
      translateY.setValue(8);
      hasAnimated.current = false;
    }
  }, [visible]);

  return (
    <Animated.Text
      style={[
        accent ? styles.headingAccent : styles.heading,
        { opacity, transform: [{ translateY }] },
      ]}
    >
      {text}
    </Animated.Text>
  );
}

export default function Problem() {
  const router = useRouter();
  const [visibleSegments, setVisibleSegments] = useState(0);
  const [showBody, setShowBody] = useState(false);
  const [showButton, setShowButton] = useState(false);
  const animationDone = useRef(false);

  const bodyOpacity = useRef(new Animated.Value(0)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(0.95)).current;

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const t1 = setTimeout(() => {
      setVisibleSegments(1);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }, 300);

    const t2 = setTimeout(() => {
      setVisibleSegments(2);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }, 1200);

    const t3 = setTimeout(() => {
      setVisibleSegments(3);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }, 2000);

    const t4 = setTimeout(() => {
      setShowBody(true);
    }, 2800);

    const t5 = setTimeout(() => {
      setShowButton(true);
      animationDone.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, 3600);

    timers.current = [t1, t2, t3, t4, t5];
    return () => timers.current.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (showBody) {
      Animated.timing(bodyOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }
  }, [showBody]);

  useEffect(() => {
    if (showButton) {
      Animated.parallel([
        Animated.timing(buttonOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(buttonScale, {
          toValue: 1,
          duration: 400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [showButton]);

  function skipToEnd() {
    timers.current.forEach(clearTimeout);
    setVisibleSegments(3);
    setShowBody(true);
    setShowButton(true);
    animationDone.current = true;
    bodyOpacity.setValue(1);
    buttonOpacity.setValue(1);
    buttonScale.setValue(1);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }

  function handlePress() {
    if (!animationDone.current) {
      skipToEnd();
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.replace("/onboarding/02-solution");
    }
  }

  return (
    <TouchableWithoutFeedback onPress={handlePress}>
      <SafeAreaView style={styles.container}>
        <OnboardingProgress current={1} />

        <View style={styles.content}>
          <View style={styles.top}>
            <Text style={styles.headingWrapper}>
              <AnimatedSegment
                text={t("onboarding.problem.heading_1") + " "}
                accent={false}
                visible={visibleSegments >= 1}
              />
              <AnimatedSegment
                text={t("onboarding.problem.heading_accent")}
                accent={true}
                visible={visibleSegments >= 2}
              />
              <AnimatedSegment
                text={t("onboarding.problem.heading_2")}
                accent={false}
                visible={visibleSegments >= 3}
              />
            </Text>

            <Animated.Text style={[styles.body, { opacity: bodyOpacity }]}>
              {t("onboarding.problem.body")}
            </Animated.Text>
          </View>

          <View style={styles.bottom}>
            <Animated.View
              style={{
                opacity: buttonOpacity,
                transform: [{ scale: buttonScale }],
              }}
            >
              <OnboardingButton
                label={t("onboarding.problem.button")}
                onPress={handlePress}
                variant="primary"
              />
            </Animated.View>
          </View>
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
    justifyContent: "space-between",
  },
  top: {
    paddingHorizontal: 28,
    paddingTop: 40,
  },
  headingWrapper: {
    fontSize: 32,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 40,
  },
  heading: {
    fontSize: 32,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 40,
  },
  headingAccent: {
    fontSize: 32,
    fontWeight: "700",
    color: "#D4521C",
    lineHeight: 40,
  },
  body: {
    fontSize: 16,
    fontWeight: "400",
    color: "#6B5A40",
    lineHeight: 26,
    marginTop: 24,
  },
  bottom: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  hint: {
    fontSize: 13,
    color: "#C8A882",
    textAlign: "center",
    letterSpacing: 0.5,
    marginBottom: 12,
  },
});
