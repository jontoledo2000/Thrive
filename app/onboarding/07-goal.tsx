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

const GOALS = [
  { id: "consistency", icon: "📅" },
  { id: "restart", icon: "🔄" },
  { id: "start", icon: "🌱" },
  { id: "maintain", icon: "🏆" },
] as const;

export default function Goal() {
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
      await OnboardingSession.setGoal(id);
      track("onboarding_goal_selected", { goal: id });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      router.replace("/onboarding/08-frequency");
    }, 500);
  }

  return (
    <SafeAreaView style={styles.container}>
      <OnboardingProgress current={7} />

      <View style={styles.content}>
        <Animated.View
          style={[styles.top, { opacity, transform: [{ translateY }] }]}
        >
          <Text style={styles.heading}>{t("onboarding.goal.heading")}</Text>
        </Animated.View>

        <View style={styles.list}>
          {GOALS.map((item) => {
            const isSelected = selected === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.card, isSelected && styles.cardSelected]}
                onPress={() => handleSelect(item.id)}
                activeOpacity={0.85}
              >
                <Text style={styles.icon}>{item.icon}</Text>
                <View style={styles.cardText}>
                  <Text
                    style={[
                      styles.cardTitle,
                      isSelected && styles.cardTitleSelected,
                    ]}
                  >
                    {t(`onboarding.goal.${item.id}_label`)}
                  </Text>
                  <Text
                    style={[
                      styles.cardDesc,
                      isSelected && styles.cardDescSelected,
                    ]}
                  >
                    {t(`onboarding.goal.${item.id}_desc`)}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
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
    marginBottom: 28,
  },
  list: { paddingHorizontal: 28, gap: 12 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "#E8DCC8",
    borderRadius: 16,
    padding: 16,
  },
  cardSelected: { backgroundColor: "#2D1F0E" },
  icon: { fontSize: 28 },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: "600", color: "#2D1F0E" },
  cardTitleSelected: { color: "#F5F0E8" },
  cardDesc: { fontSize: 13, color: "#6B5A40", marginTop: 3 },
  cardDescSelected: { color: "#C8A882" },
});
