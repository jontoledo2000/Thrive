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
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const BARRIERS = [
  { id: "motivation", emoji: "😴" },
  { id: "forget", emoji: "📱" },
  { id: "energy", emoji: "🪫" },
  { id: "habit", emoji: "🔄" },
  { id: "consistency", emoji: "📉" },
] as const;

export default function Barrier() {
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
      await OnboardingSession.setBarrier(id);
      track('onboarding_barrier_selected', { barrier: id });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      router.replace("/onboarding/06-commitment");
    }, 600);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
      <OnboardingProgress current={5} />

      <View style={styles.content}>
        <Animated.View
          style={[styles.top, { opacity, transform: [{ translateY }] }]}
        >
          <Text style={styles.eyebrow}>{t("onboarding.barrier.eyebrow")}</Text>
          <Text style={styles.heading}>
            {t("onboarding.barrier.heading_1")}{" "}
            <Text style={styles.headingAccent}>
              {t("onboarding.barrier.heading_accent")}
            </Text>
          </Text>
        </Animated.View>

        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {BARRIERS.map((barrier) => {
            const isSelected = selected === barrier.id;
            return (
              <TouchableOpacity
                key={barrier.id}
                style={[styles.option, isSelected && styles.optionSelected]}
                onPress={() => handleSelect(barrier.id)}
                activeOpacity={0.8}
              >
                <Text style={styles.emoji}>{barrier.emoji}</Text>
                <Text
                  style={[
                    styles.optionLabel,
                    isSelected && styles.optionLabelSelected,
                  ]}
                  numberOfLines={2}
                >
                  {t(`onboarding.barrier.${barrier.id}`)}
                </Text>
                <View
                  style={[styles.radio, isSelected && styles.radioSelected]}
                >
                  {isSelected && (
                    <Ionicons name="checkmark" size={12} color="#FFF5EE" />
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Text style={styles.hint}>{t("onboarding.barrier.hint")}</Text>
      </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F0E8" },
  responsiveWrapper: { flex: 1, width: "100%", alignSelf: "center" },
  content: { flex: 1 },
  top: { paddingHorizontal: 28, paddingTop: 40 },
  eyebrow: {
    fontSize: 13,
    color: "#C8A882",
    fontWeight: "400",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 34,
    marginBottom: 28,
  },
  headingAccent: {
    fontSize: 28,
    fontWeight: "700",
    color: "#D4521C",
    lineHeight: 34,
  },
  list: { flex: 1, paddingHorizontal: 28 },
  listContent: { paddingBottom: 8 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#E8DCC8",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 10,
  },
  optionSelected: { backgroundColor: "#2D1F0E" },
  emoji: { fontSize: 20 },
  optionLabel: { flex: 1, fontSize: 15, color: "#6B5A40" },
  optionLabelSelected: { color: "#F5F0E8" },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#C8A882",
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: { backgroundColor: "#D4521C", borderColor: "#D4521C" },
  hint: {
    fontSize: 12,
    color: "#C8A882",
    textAlign: "center",
    paddingBottom: 24,
  },
});
