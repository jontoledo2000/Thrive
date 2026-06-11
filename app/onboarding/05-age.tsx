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
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const AGE_RANGES = [
  { id: "under18", label: "Menos de 18" },
  { id: "18-25", label: "18 – 25" },
  { id: "26-35", label: "26 – 35" },
  { id: "36-45", label: "36 – 45" },
  { id: "over45", label: "Más de 45" },
];

export default function Age() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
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
    }, 600);
  }

  const heading = userName
    ? t("onboarding.age.heading_name", { name: userName })
    : t("onboarding.age.heading");

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
        <OnboardingProgress current={5} />

        <View style={styles.content}>
          <Animated.View
            style={[styles.top, { opacity, transform: [{ translateY }] }]}
          >
            <Text style={styles.heading}>{heading}</Text>
            <Text style={styles.subheading}>{t("onboarding.age.subheading")}</Text>
          </Animated.View>

          <View style={styles.grid}>
            {AGE_RANGES.map((range) => {
              const isSelected = selected === range.id;
              return (
                <TouchableOpacity
                  key={range.id}
                  style={[styles.pill, isSelected && styles.pillSelected]}
                  onPress={() => handleSelect(range.id)}
                  activeOpacity={0.85}
                >
                  <Text
                    style={[
                      styles.pillLabel,
                      isSelected && styles.pillLabelSelected,
                    ]}
                  >
                    {t(`onboarding.age.${range.id}`)}
                  </Text>
                  {isSelected && (
                    <Ionicons name="checkmark-circle" size={20} color="#D4521C" />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F0E8" },
  responsiveWrapper: { flex: 1, width: "100%", alignSelf: "center" },
  content: { flex: 1, paddingHorizontal: 28 },
  top: { paddingTop: 40, marginBottom: 28 },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 34,
  },
  subheading: {
    fontSize: 15,
    color: "#6B5A40",
    marginTop: 10,
    lineHeight: 21,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  pill: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#E8DCC8",
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 18,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  pillSelected: { backgroundColor: "#2D1F0E", borderColor: "#D4521C" },
  pillLabel: { fontSize: 16, fontWeight: "600", color: "#6B5A40" },
  pillLabelSelected: { color: "#F5F0E8" },
});
