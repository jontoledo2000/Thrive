import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { APP_ICONS } from "@/src/appIcon";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { OnboardingSession } from "@/src/onboardingSession";
import { Storage } from "@/src/storage";
import { Ionicons } from "@expo/vector-icons";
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

const THEMES = [
  { id: "system", preview: "⚙️", premium: false },
  { id: "dark", preview: "🌙", premium: true },
  { id: "light", preview: "☀️", premium: true },
] as const;

export default function Style() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
  const [userName, setUserName] = useState("");
  const [theme, setTheme] = useState<string>("system");
  const [icon, setIcon] = useState<string>("default");
  const [lang, setLang] = useState("es");

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    OnboardingSession.getName().then(setUserName);
    Storage.getLanguage().then((saved) => {
      setLang(saved ?? getLocales()[0]?.languageCode ?? "es");
    });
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

  function selectTheme(id: string) {
    setTheme(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    track("onboarding_style_theme_selected", { theme: id });
  }

  function selectIcon(id: string) {
    setIcon(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    track("onboarding_style_icon_selected", { icon_id: id });
  }

  async function handleContinue() {
    await OnboardingSession.setPreferredTheme(theme);
    await OnboardingSession.setPreferredIcon(icon);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.replace("/onboarding/15-trial");
  }

  const heading = userName
    ? t("onboarding.style.heading_name", { name: userName })
    : t("onboarding.style.heading");

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
        <OnboardingProgress current={14} />

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[styles.top, { opacity, transform: [{ translateY }] }]}
          >
            <Text style={styles.heading}>{heading}</Text>
            <Text style={styles.subheading}>{t("onboarding.style.subheading")}</Text>
          </Animated.View>

          {/* Theme section */}
          <Text style={styles.sectionLabel}>{t("onboarding.style.theme_label")}</Text>
          <View style={styles.themeRow}>
            {THEMES.map((th) => {
              const isSelected = theme === th.id;
              return (
                <TouchableOpacity
                  key={th.id}
                  style={[styles.themePill, isSelected && styles.themePillSelected]}
                  onPress={() => selectTheme(th.id)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.themeEmoji}>{th.preview}</Text>
                  <Text
                    style={[
                      styles.themeLabel,
                      isSelected && styles.themeLabelSelected,
                    ]}
                  >
                    {t(`onboarding.style.theme_${th.id}`)}
                  </Text>
                  {th.premium && (
                    <View style={styles.lockBadge}>
                      <Text style={styles.lockText}>🔒</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Icon section */}
          <Text style={styles.sectionLabel}>{t("onboarding.style.icon_label")}</Text>
          <View style={styles.iconGrid}>
            {APP_ICONS.map((ic) => {
              const isSelected = icon === ic.id;
              return (
                <TouchableOpacity
                  key={ic.id}
                  style={styles.iconCell}
                  onPress={() => selectIcon(ic.id)}
                  activeOpacity={0.85}
                >
                  <View
                    style={[
                      styles.iconPreview,
                      { backgroundColor: ic.bg },
                      isSelected && styles.iconPreviewSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.iconText,
                        { color: ic.textColor },
                        ic.text === "Thrive" && styles.iconTextWord,
                      ]}
                    >
                      {ic.text}
                    </Text>
                    {ic.premium && (
                      <View style={styles.iconLockOverlay}>
                        <Text style={styles.lockText}>🔒</Text>
                      </View>
                    )}
                    {isSelected && (
                      <View style={styles.iconSelectedBadge}>
                        <Ionicons name="checkmark" size={12} color="#FFF5EE" />
                      </View>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.iconLabel,
                      isSelected && styles.iconLabelSelected,
                    ]}
                    numberOfLines={1}
                  >
                    {lang === "en" ? ic.labelEn : ic.labelEs}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.note}>{t("onboarding.style.premium_note")}</Text>
        </ScrollView>

        <View style={styles.bottom}>
          <OnboardingButton
            label={t("onboarding.style.button")}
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
  top: { paddingTop: 40, marginBottom: 20, paddingHorizontal: 4 },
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
  sectionLabel: {
    fontSize: 11,
    color: "#8B5E3C",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  themeRow: { flexDirection: "row", gap: 10 },
  themePill: {
    flex: 1,
    backgroundColor: "#E8DCC8",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    gap: 6,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  themePillSelected: { backgroundColor: "#2D1F0E", borderColor: "#D4521C" },
  themeEmoji: { fontSize: 24 },
  themeLabel: { fontSize: 13, fontWeight: "600", color: "#6B5A40" },
  themeLabelSelected: { color: "#F5F0E8" },
  lockBadge: { position: "absolute", top: 8, right: 8 },
  lockText: { fontSize: 13 },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 16,
  },
  iconCell: { width: "30%", alignItems: "center", gap: 6 },
  iconPreview: {
    width: 72,
    height: 72,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  iconPreviewSelected: {
    borderWidth: 2.5,
    borderColor: "#D4521C",
  },
  iconText: { fontSize: 34, fontWeight: "800" },
  iconTextWord: { fontSize: 11, fontWeight: "700", letterSpacing: 0.5 },
  iconLockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  iconSelectedBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#D4521C",
    alignItems: "center",
    justifyContent: "center",
  },
  iconLabel: { fontSize: 11, fontWeight: "500", color: "#8B5E3C", textAlign: "center" },
  iconLabelSelected: { color: "#D4521C" },
  note: {
    fontSize: 12,
    color: "#C8A882",
    textAlign: "center",
    marginTop: 20,
    lineHeight: 17,
  },
  bottom: { paddingHorizontal: 24, paddingBottom: 24, paddingTop: 8 },
});
