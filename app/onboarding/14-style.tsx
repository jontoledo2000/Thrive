import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { APP_ICONS, AppIconId } from "@/src/appIcon";
import { track } from "@/src/analytics";
import { t } from "@/src/i18n";
import { OnboardingSession } from "@/src/onboardingSession";
import { ThemeId, THEMES } from "@/src/theme";
import * as Haptics from "expo-haptics";
import { getLocales } from "expo-localization";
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

export default function Style() {
  const router = useRouter();
  const [userName, setUserName] = useState("");
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>("noche");
  const [selectedIcon, setSelectedIcon] = useState<AppIconId>("default");
  const [lang, setLang] = useState("es");

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    OnboardingSession.getName().then(setUserName);
    setLang(getLocales()[0]?.languageCode ?? "es");
    track("onboarding_style_viewed");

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

  async function handleSelectTheme(id: ThemeId) {
    setSelectedTheme(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await OnboardingSession.setPreferredTheme(id);
    track("onboarding_style_theme_selected", { theme: id });
  }

  async function handleSelectIcon(id: AppIconId) {
    setSelectedIcon(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await OnboardingSession.setPreferredIcon(id);
    track("onboarding_style_icon_selected", { icon_id: id });
  }

  function handleContinue() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.replace("/onboarding/15-trial");
  }

  const heading = t("onboarding.style.heading", { name: userName });

  return (
    <SafeAreaView style={styles.container}>
      <OnboardingProgress current={14} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[styles.top, { opacity, transform: [{ translateY }] }]}
        >
          <Text style={styles.heading}>{heading}</Text>
          <Text style={styles.subheading}>{t("onboarding.style.subheading")}</Text>
        </Animated.View>

        <Text style={styles.sectionLabel}>
          {t("onboarding.style.theme_label")}
        </Text>
        <View style={styles.themeGrid}>
          {THEME_IDS.map((id) => {
            const theme = THEMES[id];
            const isSelected = selectedTheme === id;
            return (
              <TouchableOpacity
                key={id}
                style={styles.themeCard}
                onPress={() => handleSelectTheme(id)}
                activeOpacity={0.85}
              >
                <View
                  style={[
                    styles.themeSwatch,
                    { backgroundColor: theme.bg },
                    isSelected && styles.themeSwatchSelected,
                  ]}
                >
                  <View
                    style={[styles.themeDot, { backgroundColor: theme.text }]}
                  />
                  {isSelected && (
                    <View style={styles.themeCheck}>
                      <Text style={styles.themeCheckText}>✓</Text>
                    </View>
                  )}
                </View>
                <Text
                  style={[
                    styles.themeLabel,
                    isSelected && styles.themeLabelSelected,
                  ]}
                >
                  {t(`themes.${id}`)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>
          {t("onboarding.style.icon_label")}
        </Text>
        <View style={styles.iconGrid}>
          {APP_ICONS.map((icon) => {
            const isSelected = selectedIcon === icon.id;
            const label = lang === "en" ? icon.labelEn : icon.labelEs;
            return (
              <TouchableOpacity
                key={icon.id}
                style={styles.iconCard}
                onPress={() => handleSelectIcon(icon.id)}
                activeOpacity={0.85}
              >
                <View
                  style={[
                    styles.iconPreview,
                    { backgroundColor: icon.bg },
                    isSelected && styles.iconPreviewSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.iconText,
                      { color: icon.textColor },
                      icon.text === "Thrive" && styles.iconTextWord,
                    ]}
                  >
                    {icon.text}
                  </Text>
                  {isSelected && (
                    <View style={styles.iconCheckBadge}>
                      <Text style={styles.iconCheckBadgeText}>✓</Text>
                    </View>
                  )}
                </View>
                <Text
                  style={[
                    styles.iconLabel,
                    isSelected && styles.iconLabelSelected,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.bottom}>
        <OnboardingButton
          label={t("onboarding.style.button")}
          onPress={handleContinue}
          variant="primary"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F0E8" },
  scroll: { paddingBottom: 16 },
  top: { paddingHorizontal: 28, paddingTop: 40 },
  heading: {
    fontSize: 26,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 32,
  },
  subheading: { fontSize: 14, color: "#6B5A40", marginTop: 10, lineHeight: 20 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#8B5E3C",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    paddingHorizontal: 28,
    marginTop: 28,
    marginBottom: 14,
  },
  themeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 24,
    gap: 12,
  },
  themeCard: { width: "22%", alignItems: "center", gap: 6 },
  themeSwatch: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  themeSwatchSelected: { borderColor: "#D4521C" },
  themeDot: { width: 12, height: 12, borderRadius: 6, opacity: 0.7 },
  themeCheck: {
    position: "absolute",
    bottom: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#D4521C",
    alignItems: "center",
    justifyContent: "center",
  },
  themeCheckText: { color: "#FFF5EE", fontSize: 10, fontWeight: "700" },
  themeLabel: { fontSize: 11, color: "#6B5A40", fontWeight: "500" },
  themeLabelSelected: { color: "#D4521C" },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 24,
    gap: 12,
  },
  iconCard: { width: "28%", alignItems: "center", gap: 8 },
  iconPreview: {
    width: 68,
    height: 68,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  iconPreviewSelected: {
    borderWidth: 2,
    borderColor: "#D4521C",
  },
  iconText: { fontSize: 34, fontWeight: "800" },
  iconTextWord: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
  iconCheckBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#D4521C",
    alignItems: "center",
    justifyContent: "center",
  },
  iconCheckBadgeText: { color: "#FFF5EE", fontSize: 9, fontWeight: "700" },
  iconLabel: {
    fontSize: 11,
    color: "#6B5A40",
    fontWeight: "500",
    textAlign: "center",
  },
  iconLabelSelected: { color: "#D4521C" },
  bottom: { paddingHorizontal: 24, paddingBottom: 16, paddingTop: 8 },
});
