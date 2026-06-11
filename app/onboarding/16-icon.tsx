import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { APP_ICONS, type AppIconId, setAppIcon } from "@/src/appIcon";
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

export default function IconStep() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
  const [userName, setUserName] = useState("");
  const [icon, setIcon] = useState<AppIconId>("default");
  const [lang, setLang] = useState("es");

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    OnboardingSession.getName().then(setUserName);
    Storage.getLanguage().then((saved) => {
      setLang(saved ?? getLocales()[0]?.languageCode ?? "es");
    });
    track("onboarding_style_viewed", { step: "icon" });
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

  async function selectIcon(id: AppIconId) {
    setIcon(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    track("onboarding_style_icon_selected", { icon_id: id });
    // Apply immediately — premiumGuard reverts to default if not premium.
    await setAppIcon(id);
  }

  function handleContinue() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.replace("/onboarding/17-theme");
  }

  const heading = userName
    ? t("onboarding.icon.heading_name", { name: userName })
    : t("onboarding.icon.heading");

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
            <Text style={styles.heading}>{heading}</Text>
            <Text style={styles.subheading}>{t("onboarding.icon.subheading")}</Text>
          </Animated.View>

          <View style={styles.grid}>
            {APP_ICONS.map((ic) => {
              const isSelected = icon === ic.id;
              return (
                <TouchableOpacity
                  key={ic.id}
                  style={styles.cell}
                  onPress={() => selectIcon(ic.id)}
                  activeOpacity={0.85}
                >
                  <View
                    style={[
                      styles.preview,
                      { backgroundColor: ic.bg },
                      isSelected && styles.previewSelected,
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
                    {isSelected && (
                      <View style={styles.selectedBadge}>
                        <Ionicons name="checkmark" size={12} color="#FFF5EE" />
                      </View>
                    )}
                  </View>
                  <Text
                    style={[styles.label, isSelected && styles.labelSelected]}
                    numberOfLines={1}
                  >
                    {lang === "en" ? ic.labelEn : ic.labelEs}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.bottom}>
          <OnboardingButton
            label={t("onboarding.icon.button")}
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
    rowGap: 18,
  },
  cell: { width: "30%", alignItems: "center", gap: 8 },
  preview: {
    width: 80,
    height: 80,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  previewSelected: { borderWidth: 2.5, borderColor: "#D4521C" },
  iconText: { fontSize: 38, fontWeight: "800" },
  iconTextWord: { fontSize: 12, fontWeight: "700", letterSpacing: 0.5 },
  selectedBadge: {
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
  label: { fontSize: 12, fontWeight: "500", color: "#8B5E3C", textAlign: "center" },
  labelSelected: { color: "#D4521C" },
  bottom: { paddingHorizontal: 24, paddingBottom: 24, paddingTop: 8 },
});
