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

const GENDERS = [
  { id: "male", emoji: "💪" },
  { id: "female", emoji: "⚡" },
  { id: "other", emoji: "🔥" },
] as const;

export default function Gender() {
  const router = useRouter();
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
    }, 500);
  }

  return (
    <SafeAreaView style={styles.container}>
      <OnboardingProgress current={6} />

      <View style={styles.content}>
        <Animated.View
          style={[styles.top, { opacity, transform: [{ translateY }] }]}
        >
          <Text style={styles.heading}>{t("onboarding.gender.heading")}</Text>
          <Text style={styles.subheading}>
            {t("onboarding.gender.subheading")}
          </Text>

          <View style={styles.row}>
            {GENDERS.map((item) => {
              const isSelected = selected === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.card, isSelected && styles.cardSelected]}
                  onPress={() => handleSelect(item.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.emoji}>{item.emoji}</Text>
                  <Text
                    style={[
                      styles.cardLabel,
                      isSelected && styles.cardLabelSelected,
                    ]}
                  >
                    {t(`onboarding.gender.${item.id}`)}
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
  row: { flexDirection: "row", gap: 12 },
  card: {
    flex: 1,
    backgroundColor: "#E8DCC8",
    borderRadius: 16,
    paddingVertical: 24,
    alignItems: "center",
    gap: 10,
  },
  cardSelected: { backgroundColor: "#2D1F0E" },
  emoji: { fontSize: 30 },
  cardLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#6B5A40",
    textAlign: "center",
  },
  cardLabelSelected: { color: "#F5F0E8" },
});
