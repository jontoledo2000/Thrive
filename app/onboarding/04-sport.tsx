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

const SPORTS = [
  { id: "running", icon: "walk-outline" as const },
  { id: "gym", icon: "barbell-outline" as const },
  { id: "yoga", icon: "leaf-outline" as const },
  { id: "cycling", icon: "bicycle-outline" as const },
  { id: "pilates", icon: "fitness-outline" as const },
  { id: "crossfit", icon: "flash-outline" as const },
];

function SportCard({
  id,
  icon,
  label,
  selected,
  onSelect,
  cardSize,
}: {
  id: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  selected: boolean;
  onSelect: (id: string) => void;
  cardSize: number;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  function handlePress() {
    Animated.sequence([
      Animated.spring(scale, {
        toValue: 0.95,
        useNativeDriver: true,
        speed: 50,
        bounciness: 0,
      }),
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 20,
        bounciness: 8,
      }),
    ]).start();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSelect(id);
  }

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={1}>
      <Animated.View
        style={[
          styles.card,
          { width: cardSize },
          selected && styles.cardSelected,
          { transform: [{ scale }] },
        ]}
      >
        <Ionicons
          name={icon}
          size={32}
          color={selected ? "#D4521C" : "#C8A882"}
        />
        <Text style={[styles.cardLabel, selected && styles.cardLabelSelected]}>
          {label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

export default function Sport() {
  const router = useRouter();
  const { maxWidth, width: screenWidth } = useDeviceType();
  const effectiveWidth = Math.min(screenWidth, maxWidth);
  const cardSize = (effectiveWidth - 72) / 2;
  const [selected, setSelected] = useState<string | null>(null);
  const [userName, setUserName] = useState("");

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

  async function handleContinue() {
    if (!selected) return;
    await OnboardingSession.setSport(selected);
    track('onboarding_sport_selected', { sport: selected });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.replace("/onboarding/05-barrier");
  }

  const eyebrow = userName
    ? t("onboarding.sport.eyebrow_with_name", { name: userName })
    : t("onboarding.sport.eyebrow");

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
        <OnboardingProgress current={4} />

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[styles.top, { opacity, transform: [{ translateY }] }]}
          >
            <Text style={styles.eyebrow}>{eyebrow}</Text>
            <Text style={styles.heading}>{t("onboarding.sport.heading")}</Text>

            <View style={styles.grid}>
              {SPORTS.map((sport) => (
                <SportCard
                  key={sport.id}
                  id={sport.id}
                  icon={sport.icon}
                  label={t(`onboarding.sport.${sport.id}`)}
                  selected={selected === sport.id}
                  onSelect={setSelected}
                  cardSize={cardSize}
                />
              ))}
            </View>
          </Animated.View>
        </ScrollView>

        <View style={styles.bottom}>
          <OnboardingButton
            label={t("onboarding.sport.button")}
            onPress={handleContinue}
            variant="primary"
            disabled={!selected}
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
  scrollContent: { paddingBottom: 24 },
  top: { paddingHorizontal: 28, paddingTop: 40 },
  eyebrow: {
    fontSize: 13,
    color: "#D4521C",
    fontWeight: "500",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 34,
    marginBottom: 32,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  card: {
    aspectRatio: 1,
    backgroundColor: "#E8DCC8",
    borderRadius: 20,
    padding: 20,
    justifyContent: "space-between",
  },
  cardSelected: { backgroundColor: "#2D1F0E" },
  cardLabel: { fontSize: 18, fontWeight: "600", color: "#6B5A40" },
  cardLabelSelected: { color: "#F5F0E8" },
  bottom: { paddingHorizontal: 24, paddingBottom: 32, paddingTop: 12 },
});
