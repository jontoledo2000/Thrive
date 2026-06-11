import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { Storage } from "@/src/storage";
import { THEMES, type ThemeId } from "@/src/theme";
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

const THEME_IDS = Object.keys(THEMES) as ThemeId[];

export default function ThemeStep() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
  const [selected, setSelected] = useState<ThemeId>("noche");

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    Storage.getTheme().then(setSelected);
    track("onboarding_style_viewed", { step: "theme" });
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

  async function selectTheme(id: ThemeId) {
    setSelected(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    track("onboarding_style_theme_selected", { theme: id });
    // Apply immediately — premiumGuard reverts to default if not premium.
    await Storage.setTheme(id);
  }

  function handleContinue() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.replace("/onboarding/17-trial");
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
        <OnboardingProgress current={16} />

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[styles.top, { opacity, transform: [{ translateY }] }]}
          >
            <Text style={styles.heading}>{t("onboarding.theme.heading")}</Text>
            <Text style={styles.subheading}>{t("onboarding.theme.subheading")}</Text>
          </Animated.View>

          <View style={styles.grid}>
            {THEME_IDS.map((id) => {
              const th = THEMES[id];
              const isSelected = selected === id;
              return (
                <TouchableOpacity
                  key={id}
                  style={styles.cell}
                  onPress={() => selectTheme(id)}
                  activeOpacity={0.85}
                >
                  <View
                    style={[
                      styles.preview,
                      { backgroundColor: th.bg },
                      isSelected && styles.previewSelected,
                    ]}
                  >
                    <Text
                      style={[styles.previewQuote, { color: th.text }]}
                      numberOfLines={2}
                    >
                      {t("onboarding.theme.preview")}
                    </Text>
                    <View style={[styles.previewBar, { backgroundColor: th.navBg }]} />
                    {isSelected && (
                      <View style={styles.selectedBadge}>
                        <Ionicons name="checkmark" size={13} color="#FFF5EE" />
                      </View>
                    )}
                  </View>
                  <Text
                    style={[styles.label, isSelected && styles.labelSelected]}
                    numberOfLines={1}
                  >
                    {t(`themes.${id}`)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.bottom}>
          <OnboardingButton
            label={t("onboarding.theme.button")}
            onPress={handleContinue}
            variant="primary"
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
  scroll: { paddingHorizontal: 24, paddingBottom: 24 },
  top: { paddingTop: 40, marginBottom: 24, paddingHorizontal: 4 },
  heading: { fontSize: 28, fontWeight: "700", color: "#2D1F0E", lineHeight: 34 },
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
    rowGap: 16,
  },
  cell: { width: "48%", gap: 8 },
  preview: {
    width: "100%",
    height: 96,
    borderRadius: 16,
    padding: 14,
    justifyContent: "space-between",
    overflow: "hidden",
    borderWidth: 2.5,
    borderColor: "transparent",
  },
  previewSelected: { borderColor: "#D4521C" },
  previewQuote: { fontSize: 14, fontWeight: "600", lineHeight: 18 },
  previewBar: {
    height: 10,
    borderRadius: 5,
    width: "60%",
  },
  selectedBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#D4521C",
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#8B5E3C",
    textAlign: "center",
  },
  labelSelected: { color: "#D4521C" },
  bottom: { paddingHorizontal: 24, paddingBottom: 24, paddingTop: 8 },
});
