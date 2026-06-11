import { OnboardingButton } from "@/components/OnboardingButton";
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

const COMMITMENTS = [
  { id: "all_in", emoji: "🚀", mode: "militar" },
  { id: "ready", emoji: "💪", mode: "impulso" },
  { id: "trying", emoji: "🙏", mode: "calma" },
  { id: "curious", emoji: "🤔", mode: "calma" },
  { id: "browsing", emoji: "👀", mode: "humor" },
] as const;

export default function Barrier() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
  const [barrier, setBarrier] = useState<string | null>(null);
  const [commitment, setCommitment] = useState<string | null>(null);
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

  function handleBarrier(id: string) {
    setBarrier(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function handleCommitment(id: string) {
    setCommitment(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  async function handleContinue() {
    if (!barrier || !commitment || navigating.current) return;
    navigating.current = true;
    const mode =
      COMMITMENTS.find((c) => c.id === commitment)?.mode ?? "impulso";
    await OnboardingSession.setBarrier(barrier);
    await OnboardingSession.setCommitment(commitment);
    await OnboardingSession.setRecommendedMode(mode);
    track("onboarding_barrier_selected", { barrier });
    track("onboarding_commitment_selected", {
      commitment,
      recommended_mode: mode,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace("/onboarding/10-loading");
  }

  const ready = !!barrier && !!commitment;
  const commitmentEyebrow = t("onboarding.commitment.eyebrow", {
    name: userName,
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
        <OnboardingProgress current={9} />

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[styles.section, { opacity, transform: [{ translateY }] }]}
          >
            {/* Barrier */}
            <Text style={styles.eyebrow}>{t("onboarding.barrier.eyebrow")}</Text>
            <Text style={styles.heading}>
              {t("onboarding.barrier.heading_1")}{" "}
              <Text style={styles.headingAccent}>
                {t("onboarding.barrier.heading_accent")}
              </Text>
            </Text>

            <View style={styles.list}>
              {BARRIERS.map((item) => {
                const isSelected = barrier === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.option, isSelected && styles.optionSelected]}
                    onPress={() => handleBarrier(item.id)}
                    activeOpacity={0.85}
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

            {/* Commitment */}
            <Text style={[styles.eyebrow, styles.eyebrowGap]}>
              {commitmentEyebrow}
            </Text>
            <Text style={styles.heading}>
              {t("onboarding.commitment.heading_1")}{" "}
              <Text style={styles.headingAccent}>
                {t("onboarding.commitment.heading_accent")}
              </Text>{" "}
              {t("onboarding.commitment.heading_2")}
            </Text>

            <View style={styles.list}>
              {COMMITMENTS.map((item) => {
                const isSelected = commitment === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.option, isSelected && styles.optionSelected]}
                    onPress={() => handleCommitment(item.id)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.emoji}>{item.emoji}</Text>
                    <Text
                      style={[
                        styles.optionLabel,
                        isSelected && styles.optionLabelSelected,
                      ]}
                      numberOfLines={2}
                    >
                      {t(`onboarding.commitment.${item.id}`)}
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
          </Animated.View>
        </ScrollView>

        <View style={styles.bottom}>
          <OnboardingButton
            label={t("onboarding.barrier.button")}
            onPress={handleContinue}
            variant="primary"
            disabled={!ready}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F0E8" },
  responsiveWrapper: { flex: 1, width: "100%", alignSelf: "center" },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 28, paddingTop: 32, paddingBottom: 16 },
  section: {},
  eyebrow: {
    fontSize: 13,
    color: "#D4521C",
    fontWeight: "500",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  eyebrowGap: { marginTop: 32 },
  heading: {
    fontSize: 24,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 30,
    marginBottom: 20,
  },
  headingAccent: { color: "#D4521C" },
  list: { gap: 10 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#E8DCC8",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  optionSelected: { backgroundColor: "#2D1F0E", borderColor: "#D4521C" },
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
  bottom: { paddingHorizontal: 24, paddingBottom: 24, paddingTop: 8 },
});
