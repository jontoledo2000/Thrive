import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { t } from "@/src/i18n";
import { OnboardingSession } from "@/src/onboardingSession";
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

const AGE_RANGES = [
  "under18",
  "18-25",
  "26-35",
  "36-45",
  "over45",
] as const;

export default function Age() {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const [userName, setUserName] = useState("");
  const navigating = useRef(false);

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    OnboardingSession.getName().then(setUserName);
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
  }, []);

  async function handleSelect(id: string) {
    if (navigating.current) return;
    setSelected(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    setTimeout(async () => {
      if (navigating.current) return;
      navigating.current = true;
      await OnboardingSession.setAge(id);
      track("onboarding_age_selected", { age: id });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      router.replace("/onboarding/06-gender");
    }, 500);
  }

  const heading = userName
    ? t("onboarding.age.heading_with_name", { name: userName })
    : t("onboarding.age.heading");

  return (
    <SafeAreaView style={styles.container}>
      <OnboardingProgress current={5} />

      <View style={styles.content}>
        <Animated.View
          style={[styles.top, { opacity, transform: [{ translateY }] }]}
        >
          <Text style={styles.heading}>{heading}</Text>
          <Text style={styles.subheading}>{t("onboarding.age.subheading")}</Text>

          <View style={styles.grid}>
            {AGE_RANGES.map((id) => {
              const isSelected = selected === id;
              return (
                <TouchableOpacity
                  key={id}
                  style={[styles.pill, isSelected && styles.pillSelected]}
                  onPress={() => handleSelect(id)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.pillLabel,
                      isSelected && styles.pillLabelSelected,
                    ]}
                  >
                    {t(`onboarding.age.${id}`)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F0E8" },
  content: { flex: 1 },
  top: { paddingHorizontal: 28, paddingTop: 40 },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 34,
  },
  subheading: {
    fontSize: 14,
    color: "#6B5A40",
    marginTop: 10,
    marginBottom: 28,
    lineHeight: 20,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  pill: {
    width: "47%",
    backgroundColor: "#E8DCC8",
    borderRadius: 14,
    paddingVertical: 20,
    alignItems: "center",
  },
  pillSelected: { backgroundColor: "#2D1F0E" },
  pillLabel: { fontSize: 16, fontWeight: "600", color: "#6B5A40" },
  pillLabelSelected: { color: "#F5F0E8" },
});
