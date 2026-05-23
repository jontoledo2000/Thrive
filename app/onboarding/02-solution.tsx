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
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const SEGMENTS = [
  { key: "segment_1", accent: false },
  { key: "segment_2", accent: true },
  { key: "segment_3", accent: false },
  { key: "segment_4", accent: true },
] as const;

export default function Solution() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
  const [allVisible, setAllVisible] = useState(false);

  const animatedValues = useRef(
    SEGMENTS.map(() => new Animated.Value(0)),
  ).current;
  const bodyOpacity = useRef(new Animated.Value(0)).current;
  const hintOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    track('onboarding_solution_viewed');

    const n = SEGMENTS.length;

    const segmentAnims = SEGMENTS.map((_, i) =>
      Animated.timing(animatedValues[i], {
        toValue: 1,
        duration: 800,
        delay: i * 900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    );

    const bodyAnim = Animated.timing(bodyOpacity, {
      toValue: 1,
      duration: 1000,
      delay: n * 900 + 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    const hintAnim = Animated.timing(hintOpacity, {
      toValue: 1,
      duration: 800,
      delay: n * 900 + 1000,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    Animated.parallel([...segmentAnims, bodyAnim, hintAnim]).start();

    SEGMENTS.forEach((_, i) => {
      setTimeout(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }, i * 900 + 400);
    });

    const doneTimer = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setAllVisible(true);
    }, n * 900 + 1000);

    return () => clearTimeout(doneTimer);
  }, []);

  function handlePress() {
    if (!allVisible) {
      animatedValues.forEach((v) => v.setValue(1));
      bodyOpacity.setValue(1);
      hintOpacity.setValue(1);
      setAllVisible(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      router.replace("/onboarding/03-name");
    }
  }

  return (
    <TouchableWithoutFeedback onPress={handlePress}>
      <SafeAreaView style={styles.container}>
        <View style={[styles.responsiveWrapper, { maxWidth }]}>
          <OnboardingProgress current={2} fillColor="#F5F0E8" trackColor="#3A3226" />

          <SafeAreaView style={styles.content} edges={[]}>
            {SEGMENTS.map((seg, i) => (
              <Animated.View key={i} style={{ opacity: animatedValues[i] }}>
                <Text style={seg.accent ? styles.headingAccent : styles.heading}>
                  {t(`onboarding.solution.${seg.key}`)}
                </Text>
              </Animated.View>
            ))}

            <Animated.Text style={[styles.body, { opacity: bodyOpacity }]}>
              {t("onboarding.solution.body")}
            </Animated.Text>
          </SafeAreaView>

          <Animated.Text style={[styles.hint, { opacity: hintOpacity }]}>
            {t("onboarding.solution.tap")}
          </Animated.Text>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1C1510",
  },
  responsiveWrapper: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  heading: {
    fontSize: 30,
    fontWeight: "700",
    color: "#F5F0E8",
    lineHeight: 38,
  },
  headingAccent: {
    fontSize: 30,
    fontWeight: "700",
    color: "#D4521C",
    lineHeight: 38,
  },
  body: {
    fontSize: 15,
    color: "#8B5E3C",
    lineHeight: 24,
    marginTop: 24,
  },
  hint: {
    position: "absolute",
    bottom: 48,
    alignSelf: "center",
    fontSize: 13,
    color: "#3A3226",
    letterSpacing: 1,
  },
});
