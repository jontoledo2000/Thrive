import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const DAY_LABELS = ["L", "M", "X", "J", "V", "S", "D"];
const TODAY_INDEX = (() => {
  const d = new Date().getDay(); // 0=Sun
  return d === 0 ? 6 : d - 1; // convert to Mon=0
})();

function SunLines({
  rotate,
}: {
  rotate: Animated.AnimatedInterpolation<string>;
}) {
  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        {
          alignItems: "center",
          justifyContent: "center",
          transform: [{ rotate }],
        },
      ]}
    >
      {Array.from({ length: 8 }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.sunLine,
            { transform: [{ rotate: `${i * 45}deg` }, { translateY: -76 }] },
          ]}
        />
      ))}
    </Animated.View>
  );
}

export default function Streak() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
  const [showCircle, setShowCircle] = useState(false);
  const [showText, setShowText] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const [showButton, setShowButton] = useState(false);

  const circleScale = useRef(new Animated.Value(0.8)).current;
  const auraOpacity = useRef(new Animated.Value(0.15)).current;
  const sunRotate = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textY = useRef(new Animated.Value(8)).current;
  const calOpacity = useRef(new Animated.Value(0)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const cardY = useRef(new Animated.Value(8)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    track('onboarding_streak_viewed');

    // Sun slow rotation — always running
    Animated.loop(
      Animated.timing(sunRotate, {
        toValue: 1,
        duration: 8000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();

    const t1 = setTimeout(() => {
      setShowCircle(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      Animated.spring(circleScale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 14,
        bounciness: 10,
      }).start();
      // Aura pulse loop
      Animated.loop(
        Animated.sequence([
          Animated.timing(auraOpacity, {
            toValue: 0.35,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(auraOpacity, {
            toValue: 0.12,
            duration: 1000,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    }, 300);

    const t2 = setTimeout(() => {
      setShowText(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(textY, {
          toValue: 0,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }, 900);

    const t3 = setTimeout(() => {
      setShowCalendar(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Animated.timing(calOpacity, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    }, 1500);

    const t4 = setTimeout(() => {
      setShowCard(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Animated.parallel([
        Animated.timing(cardOpacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(cardY, {
          toValue: 0,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }, 2100);

    const t5 = setTimeout(() => {
      setShowButton(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Animated.timing(buttonOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }, 2700);

    return () => [t1, t2, t3, t4, t5].forEach(clearTimeout);
  }, []);

  const sunRotateInterp = sunRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  function handleContinue() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace("/onboarding/13-graph");
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
      <OnboardingProgress current={12} />

      <View style={styles.content}>
        {/* Circle + aura */}
        <View style={styles.circleContainer}>
          <SunLines rotate={sunRotateInterp} />
          <Animated.View style={[styles.aura, { opacity: auraOpacity }]} />
          <Animated.View
            style={[styles.circle, { transform: [{ scale: circleScale }] }]}
          >
            <Text style={styles.number}>1</Text>
          </Animated.View>
        </View>

        {/* Title + subtitle */}
        <Animated.View
          style={{ opacity: textOpacity, transform: [{ translateY: textY }] }}
        >
          <Text style={styles.title}>{t("onboarding.streak.title")}</Text>
          <Text style={styles.subtitle}>{t("onboarding.streak.subtitle")}</Text>
        </Animated.View>

        {/* Mini calendar */}
        <Animated.View style={[styles.calendar, { opacity: calOpacity }]}>
          {DAY_LABELS.map((label, i) => {
            const isToday = i === TODAY_INDEX;
            return (
              <View key={i} style={styles.dayCol}>
                <View
                  style={[styles.dayCircle, isToday && styles.dayCircleToday]}
                >
                  {isToday && <Text style={styles.dayCheck}>✓</Text>}
                </View>
                <Text style={styles.dayLabel}>{label}</Text>
              </View>
            );
          })}
        </Animated.View>

        {/* Motivational card */}
        <Animated.View
          style={[
            styles.card,
            { opacity: cardOpacity, transform: [{ translateY: cardY }] },
          ]}
        >
          <Text style={styles.cardText}>
            {t("onboarding.streak.motivation")}
          </Text>
        </Animated.View>
      </View>

      {/* Button */}
      <Animated.View style={[styles.bottom, { opacity: buttonOpacity }]}>
        <OnboardingButton
          label={t("onboarding.streak.button")}
          onPress={handleContinue}
          variant="primary"
        />
      </Animated.View>
      </View>
    </SafeAreaView>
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
    paddingHorizontal: 24,
  },
  circleContainer: {
    width: 180,
    height: 180,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  aura: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "#D4521C",
  },
  circle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#D4521C",
    alignItems: "center",
    justifyContent: "center",
  },
  number: {
    fontSize: 52,
    fontWeight: "700",
    color: "#FFF5EE",
  },
  sunLine: {
    position: "absolute",
    width: 16,
    height: 2,
    borderRadius: 1,
    backgroundColor: "#D4521C",
    opacity: 0.4,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#2D1F0E",
    textAlign: "center",
    marginTop: 28,
  },
  subtitle: {
    fontSize: 15,
    color: "#6B5A40",
    textAlign: "center",
    lineHeight: 22,
    marginTop: 8,
  },
  calendar: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 0,
    marginTop: 24,
    width: "100%",
    paddingHorizontal: 8,
  },
  dayCol: {
    alignItems: "center",
    gap: 6,
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#E8DCC8",
    alignItems: "center",
    justifyContent: "center",
  },
  dayCircleToday: {
    backgroundColor: "#D4521C",
  },
  dayCheck: {
    fontSize: 14,
    color: "#FFF5EE",
    fontWeight: "700",
  },
  dayLabel: {
    fontSize: 10,
    color: "#8B5E3C",
    fontWeight: "500",
  },
  card: {
    backgroundColor: "#2D1F0E",
    borderRadius: 14,
    padding: 16,
    marginTop: 20,
    width: "100%",
  },
  cardText: {
    fontSize: 14,
    color: "#F5F0E8",
    textAlign: "center",
    lineHeight: 20,
  },
  bottom: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
});
