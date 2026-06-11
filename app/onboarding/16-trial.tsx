import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Animated,
    Easing,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const CHECK_KEYS = ["check_1", "check_2", "check_3"] as const;
const CHECK_TIMINGS = [500, 800, 1100];

function Check({ label, visible }: { label: string; visible: boolean }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(-12)).current;
  const animated = useRef(false);

  useEffect(() => {
    if (visible && !animated.current) {
      animated.current = true;
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(translateX, {
          toValue: 0,
          duration: 300,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  return (
    <Animated.View
      style={[styles.checkRow, { opacity, transform: [{ translateX }] }]}
    >
      <View style={styles.checkCircle}>
        <Ionicons name="checkmark" size={16} color="#FFF5EE" />
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Animated.View>
  );
}

export default function Trial() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
  const [visibleChecks, setVisibleChecks] = useState(0);

  const iconScale = useRef(new Animated.Value(0.6)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    track("onboarding_trial_viewed");

    Animated.spring(iconScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 12,
      bounciness: 12,
    }).start();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Animated.parallel([
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 500,
        delay: 150,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(headerY, {
        toValue: 0,
        duration: 500,
        delay: 150,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    const timers = CHECK_TIMINGS.map((delay, i) =>
      setTimeout(() => {
        setVisibleChecks(i + 1);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }, delay),
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  function handleStart() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.replace("/onboarding/17-notification");
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
        <OnboardingProgress current={16} fillColor="#D4521C" trackColor="#3A3226" />

        <View style={styles.content}>
          <Animated.View
            style={[styles.iconWrapper, { transform: [{ scale: iconScale }] }]}
          >
            <Text style={styles.gift}>🎁</Text>
          </Animated.View>

          <Animated.View
            style={{
              opacity: headerOpacity,
              transform: [{ translateY: headerY }],
              alignItems: "center",
            }}
          >
            <Text style={styles.heading}>{t("onboarding.trial.heading")}</Text>
            <Text style={styles.subheading}>{t("onboarding.trial.subheading")}</Text>
          </Animated.View>

          <View style={styles.checks}>
            {CHECK_KEYS.map((key, i) => (
              <Check
                key={key}
                label={t(`onboarding.trial.${key}`)}
                visible={visibleChecks > i}
              />
            ))}
          </View>
        </View>

        <View style={styles.bottom}>
          <TouchableOpacity
            style={styles.cta}
            onPress={handleStart}
            activeOpacity={0.85}
          >
            <Text style={styles.ctaText}>{t("onboarding.trial.button")}</Text>
          </TouchableOpacity>
          <Text style={styles.note}>{t("onboarding.trial.note")}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#1C1510" },
  responsiveWrapper: { flex: 1, width: "100%", alignSelf: "center" },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  iconWrapper: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "#2D1F0E",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 32,
  },
  gift: { fontSize: 52 },
  heading: {
    fontSize: 30,
    fontWeight: "700",
    color: "#F5F0E8",
    textAlign: "center",
    lineHeight: 38,
  },
  subheading: {
    fontSize: 16,
    color: "#C8A882",
    textAlign: "center",
    marginTop: 12,
    lineHeight: 22,
  },
  checks: {
    marginTop: 40,
    gap: 18,
    alignSelf: "stretch",
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#D4521C",
    alignItems: "center",
    justifyContent: "center",
  },
  checkLabel: {
    flex: 1,
    fontSize: 15,
    color: "#F5F0E8",
    lineHeight: 21,
  },
  bottom: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    paddingTop: 8,
    gap: 10,
  },
  cta: {
    backgroundColor: "#D4521C",
    borderRadius: 16,
    padding: 17,
    alignItems: "center",
  },
  ctaText: {
    fontSize: 17,
    fontWeight: "700",
    color: "#FFF5EE",
    letterSpacing: 0.3,
  },
  note: {
    fontSize: 12,
    color: "#8B5E3C",
    textAlign: "center",
  },
});
