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

const GENDERS = [
  { id: "male", emoji: "💪" },
  { id: "female", emoji: "⚡" },
  { id: "other", emoji: "🔥" },
];

export default function Gender() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
  const [selected, setSelected] = useState<string | null>(null);
  const navigating = useRef(false);

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;

  useEffect(() => {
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
      await OnboardingSession.setGender(id);
      track("onboarding_gender_selected", { gender: id });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      router.replace("/onboarding/07-goal");
    }, 600);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
        <OnboardingProgress current={6} />

        <View style={styles.content}>
          <Animated.View
            style={[styles.top, { opacity, transform: [{ translateY }] }]}
          >
            <Text style={styles.heading}>{t("onboarding.gender.heading")}</Text>
            <Text style={styles.subheading}>
              {t("onboarding.gender.subheading")}
            </Text>
          </Animated.View>

          <View style={styles.list}>
            {GENDERS.map((g) => {
              const isSelected = selected === g.id;
              return (
                <TouchableOpacity
                  key={g.id}
                  style={[styles.option, isSelected && styles.optionSelected]}
                  onPress={() => handleSelect(g.id)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.emoji}>{g.emoji}</Text>
                  <Text
                    style={[
                      styles.optionLabel,
                      isSelected && styles.optionLabelSelected,
                    ]}
                  >
                    {t(`onboarding.gender.${g.id}`)}
                  </Text>
                  <View style={[styles.radio, isSelected && styles.radioSelected]}>
                    {isSelected && (
                      <Ionicons name="checkmark" size={14} color="#FFF5EE" />
                    )}
                  </View>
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
  list: { gap: 14 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: "#E8DCC8",
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 22,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  optionSelected: { backgroundColor: "#2D1F0E", borderColor: "#D4521C" },
  emoji: { fontSize: 28 },
  optionLabel: { flex: 1, fontSize: 17, fontWeight: "600", color: "#6B5A40" },
  optionLabelSelected: { color: "#F5F0E8" },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#C8A882",
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: { backgroundColor: "#D4521C", borderColor: "#D4521C" },
});
