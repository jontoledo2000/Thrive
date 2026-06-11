import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  ScrollView,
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

export default function Problem() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
  const [allVisible, setAllVisible] = useState(false);

  const animatedValues = useRef(
    SEGMENTS.map(() => new Animated.Value(0)),
  ).current;
  const bodyOpacity = useRef(new Animated.Value(0)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    track('onboarding_problem_viewed');

    const n = SEGMENTS.length;

    const segmentAnims = SEGMENTS.map((_, i) =>
      Animated.timing(animatedValues[i], {
        toValue: 1,
        duration: 800,
        delay: i * 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    );

    const bodyAnim = Animated.timing(bodyOpacity, {
      toValue: 1,
      duration: 1000,
      delay: n * 500 + 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    const buttonAnim = Animated.timing(buttonOpacity, {
      toValue: 1,
      duration: 800,
      delay: n * 500 + 1000,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    Animated.parallel([...segmentAnims, bodyAnim, buttonAnim]).start();

    SEGMENTS.forEach((_, i) => {
      setTimeout(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }, i * 500 + 400);
    });

    const doneTimer = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setAllVisible(true);
    }, n * 500 + 1000);

    return () => clearTimeout(doneTimer);
  }, []);

  function handlePress() {
    if (!allVisible) {
      animatedValues.forEach((v) => v.setValue(1));
      bodyOpacity.setValue(1);
      buttonOpacity.setValue(1);
      setAllVisible(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.replace("/onboarding/02-solution");
    }
  }

  return (
    <TouchableWithoutFeedback onPress={handlePress}>
      <SafeAreaView style={styles.container}>
        <View style={[styles.responsiveWrapper, { maxWidth }]}>
          <OnboardingProgress current={1} />

          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.top}>
              {SEGMENTS.map((seg, i) => (
                <Animated.View key={i} style={{ opacity: animatedValues[i] }}>
                  <Text style={seg.accent ? styles.headingAccent : styles.heading}>
                    {t(`onboarding.problem.${seg.key}`)}
                  </Text>
                </Animated.View>
              ))}

              <Animated.Text style={[styles.body, { opacity: bodyOpacity }]}>
                {t("onboarding.problem.body")}
              </Animated.Text>
            </View>
          </ScrollView>

          <View style={styles.bottom}>
            <Animated.View style={{ opacity: buttonOpacity }}>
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
  responsiveWrapper: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
  },
  flex: { flex: 1 },
  scrollContent: { paddingBottom: 24 },
  top: {
    paddingHorizontal: 28,
    paddingTop: 40,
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
    paddingBottom: 32,
    paddingTop: 12,
  },
});
