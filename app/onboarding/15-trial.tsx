import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { t } from "@/src/i18n";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const CHECK_KEYS = ["check_1", "check_2", "check_3"] as const;

function CheckItem({ label, delay }: { label: string; delay: number }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(-12)).current;

  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(translateX, {
          toValue: 0,
          duration: 350,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    }, delay);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View
      style={[styles.checkRow, { opacity, transform: [{ translateX }] }]}
    >
      <Text style={styles.checkMark}>✅</Text>
      <Text style={styles.checkLabel}>{label}</Text>
    </Animated.View>
  );
}

export default function Trial() {
  const router = useRouter();
  const [buttonVisible, setButtonVisible] = useState(false);
  const buttonOpacity = useRef(new Animated.Value(0)).current;
  const iconScale = useRef(new Animated.Value(0.8)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    track("onboarding_trial_viewed");

    Animated.parallel([
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.spring(iconScale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 14,
        bounciness: 10,
      }),
    ]).start();

    const timer = setTimeout(() => {
      setButtonVisible(true);
      Animated.timing(buttonOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }, 1200);

    return () => clearTimeout(timer);
  }, []);

  function handleContinue() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace("/onboarding/16-notification");
  }

  return (
    <SafeAreaView style={styles.container}>
      <OnboardingProgress current={15} fillColor="#F5F0E8" trackColor="#3A3226" />

      <View style={styles.content}>
        <Animated.View
          style={[
            styles.iconWrapper,
            { opacity: headerOpacity, transform: [{ scale: iconScale }] },
          ]}
        >
          <Text style={styles.icon}>🎁</Text>
        </Animated.View>

        <Animated.View style={{ opacity: headerOpacity }}>
          <Text style={styles.heading}>{t("onboarding.trial.heading")}</Text>
          <Text style={styles.subheading}>
            {t("onboarding.trial.subheading")}
          </Text>
        </Animated.View>

        <View style={styles.checks}>
          {CHECK_KEYS.map((key, i) => (
            <CheckItem
              key={key}
              label={t(`onboarding.trial.${key}`)}
              delay={500 + i * 250}
            />
          ))}
        </View>
      </View>

      {buttonVisible && (
        <Animated.View style={[styles.bottom, { opacity: buttonOpacity }]}>
          <OnboardingButton
            label={t("onboarding.trial.button")}
            onPress={handleContinue}
            variant="primary"
          />
          <Text style={styles.noCharge}>{t("onboarding.trial.no_charge")}</Text>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#1C1510" },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  iconWrapper: { marginBottom: 24 },
  icon: { fontSize: 72 },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#F5F0E8",
    textAlign: "center",
    lineHeight: 34,
  },
  subheading: {
    fontSize: 15,
    color: "#8B5E3C",
    textAlign: "center",
    marginTop: 12,
    lineHeight: 22,
  },
  checks: { marginTop: 32, gap: 16, alignSelf: "stretch" },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  checkMark: { fontSize: 18 },
  checkLabel: { fontSize: 14, color: "#F5F0E8", flex: 1, lineHeight: 20 },
  bottom: { paddingHorizontal: 24, paddingBottom: 16 },
  noCharge: {
    fontSize: 12,
    color: "#8B5E3C",
    textAlign: "center",
    marginTop: 12,
  },
});
