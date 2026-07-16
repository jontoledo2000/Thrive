import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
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

const COMMITMENTS = [
  { id: "all_in", emoji: "🚀", mode: "militar" },
  { id: "ready", emoji: "💪", mode: "impulso" },
  { id: "trying", emoji: "🙏", mode: "calma" },
  { id: "curious", emoji: "🤔", mode: "calma" },
  { id: "browsing", emoji: "👀", mode: "humor" },
] as const;

export default function Barrier() {
  const router = useRouter();
  const [barrier, setBarrier] = useState<string | null>(null);
  const [commitment, setCommitment] = useState<string | null>(null);

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;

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

  useEffect(() => {
    if (barrier && commitment) {
      Animated.timing(buttonOpacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }).start();
    }
  }, [barrier, commitment]);

  function handleSelectBarrier(id: string) {
    setBarrier(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function handleSelectCommitment(id: string) {
    setCommitment(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  async function handleContinue() {
    if (!barrier || !commitment) return;
    const item = COMMITMENTS.find((c) => c.id === commitment);
    await OnboardingSession.setBarrier(barrier);
    await OnboardingSession.setCommitment(commitment);
    await OnboardingSession.setRecommendedMode(item?.mode ?? "impulso");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.replace("/onboarding/10-loading");
  }

  return (
    <SafeAreaView style={styles.container}>
      <OnboardingProgress current={9} />

      <View style={styles.content}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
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

          <View style={styles.list}>
            {BARRIERS.map((item) => {
              const isSelected = barrier === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.option, isSelected && styles.optionSelected]}
                  onPress={() => handleSelectBarrier(item.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.emoji}>{item.emoji}</Text>
                  <Text
                    style={[
                      styles.optionLabel,
                      isSelected && styles.optionLabelSelected,
                    ]}
                    numberOfLines={2}
                  >
                    {t(`onboarding.barrier.${item.id}`)}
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
          </View>

          <Text style={styles.heading2}>
            {t("onboarding.barrier.commitment_heading_1")}{" "}
            <Text style={styles.headingAccent}>
              {t("onboarding.barrier.commitment_heading_accent")}
            </Text>
          </Text>

          <View style={styles.list}>
            {COMMITMENTS.map((item) => {
              const isSelected = commitment === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.option, isSelected && styles.optionSelected]}
                  onPress={() => handleSelectCommitment(item.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.emoji}>{item.emoji}</Text>
                  <Text
                    style={[
                      styles.optionLabel,
                      isSelected && styles.optionLabelSelected,
                    ]}
                    numberOfLines={2}
                  >
                    {t(`onboarding.barrier.commitment_${item.id}`)}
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
          </View>
        </ScrollView>

        {barrier && commitment && (
          <Animated.View style={[styles.bottom, { opacity: buttonOpacity }]}>
            <OnboardingButton
              label={t("onboarding.barrier.button")}
              onPress={handleContinue}
              variant="primary"
            />
          </Animated.View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F0E8" },
  content: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24 },
  top: { paddingHorizontal: 28, paddingTop: 40 },
  eyebrow: {
    fontSize: 13,
    color: "#C8A882",
    fontWeight: "400",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  heading: {
    fontSize: 26,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 32,
    marginBottom: 20,
  },
  heading2: {
    fontSize: 20,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 26,
    paddingHorizontal: 28,
    marginTop: 12,
    marginBottom: 16,
  },
  headingAccent: {
    fontSize: 26,
    fontWeight: "700",
    color: "#D4521C",
    lineHeight: 32,
  },
  list: { paddingHorizontal: 28 },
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
  bottom: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 16,
    backgroundColor: "#F5F0E8",
  },
});
