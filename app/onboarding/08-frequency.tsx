import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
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

const FREQUENCIES = [
  { id: "2-3", icon: "🌱" },
  { id: "4-5", icon: "🔥" },
  { id: "daily", icon: "⚡" },
];

export default function Frequency() {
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
      await OnboardingSession.setFrequency(id);
      track("onboarding_frequency_selected", { frequency: id });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      router.replace("/onboarding/09-barrier");
    }, 600);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
        <OnboardingProgress current={8} />

        <View style={styles.content}>
          <Animated.View
            style={[styles.top, { opacity, transform: [{ translateY }] }]}
          >
            <Text style={styles.heading}>{t("onboarding.frequency.heading")}</Text>
            <Text style={styles.subheading}>
              {t("onboarding.frequency.subheading")}
            </Text>
          </Animated.View>

          <View style={styles.list}>
            {FREQUENCIES.map((freq) => {
              const isSelected = selected === freq.id;
              return (
                <TouchableOpacity
                  key={freq.id}
                  style={[styles.card, isSelected && styles.cardSelected]}
                  onPress={() => handleSelect(freq.id)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.icon}>{freq.icon}</Text>
                  <View style={styles.cardText}>
                    <Text
                      style={[
                        styles.cardTitle,
                        isSelected && styles.cardTitleSelected,
                      ]}
                    >
                      {t(`onboarding.frequency.${freq.id}`)}
                    </Text>
                    <Text
                      style={[
                        styles.cardDesc,
                        isSelected && styles.cardDescSelected,
                      ]}
                    >
                      {t(`onboarding.frequency.${freq.id}_desc`)}
                    </Text>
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
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: "#E8DCC8",
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  cardSelected: { backgroundColor: "#2D1F0E", borderColor: "#D4521C" },
  icon: { fontSize: 30 },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 17, fontWeight: "600", color: "#2D1F0E" },
  cardTitleSelected: { color: "#F5F0E8" },
  cardDesc: { fontSize: 13, color: "#8B5E3C", marginTop: 3 },
  cardDescSelected: { color: "#C8A882" },
});
