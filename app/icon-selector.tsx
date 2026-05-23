import { ScreenHeader } from "@/components/ScreenHeader";
import {
    APP_ICONS,
    AppIconId,
    AppIconOption,
    getSelectedIcon,
    setAppIcon,
} from "@/src/appIcon";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { Storage } from "@/src/storage";
import { useTheme } from "@/src/ThemeContext";
import { usePremium } from "@/src/usePremium";
import * as Haptics from "expo-haptics";
import { getLocales } from "expo-localization";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function IconSelector() {
  const { theme } = useTheme();
  const { isPremium } = usePremium();
  const { maxWidth } = useDeviceType();
  const [selectedIcon, setSelectedIcon] = useState<AppIconId>("default");
  const [loading, setLoading] = useState(false);
  const [lang, setLang] = useState("es");

  useEffect(() => {
    if (!isPremium) {
      setSelectedIcon("default");
    } else {
      getSelectedIcon().then(setSelectedIcon);
    }
    Storage.getLanguage().then((saved) => {
      const l = saved ?? getLocales()[0]?.languageCode ?? "es";
      setLang(l);
    });
  }, [isPremium]);

  const getLabel = (icon: AppIconOption) =>
    lang === "en" ? icon.labelEn : icon.labelEs;

  async function handleSelectIcon(iconId: AppIconId, isPremiumIcon: boolean) {
    if (isPremiumIcon && !isPremium) {
      Alert.alert(
        "Thrive Premium",
        t("icon_selector.premium_alert_msg") as string,
        [
          { text: t("common.cancel") as string, style: "cancel" },
          {
            text: t("icon_selector.see_premium") as string,
            onPress: () => router.push("/paywall"),
          },
        ],
      );
      return;
    }

    setLoading(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const success = await setAppIcon(iconId);
    setLoading(false);

    if (success) {
      setSelectedIcon(iconId);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Alert.alert(
        t("common.error") as string,
        t("icon_selector.error_msg") as string,
      );
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
      <ScreenHeader
        title={t("icon_selector.title") as string}
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          {t("icon_selector.subtitle") as string}
        </Text>

        {/* Grid de iconos — 3 columnas */}
        <View style={styles.grid}>
          {APP_ICONS.map((icon) => {
            const isSelected = selectedIcon === icon.id;
            const isLocked = icon.premium && !isPremium;

            return (
              <TouchableOpacity
                key={icon.id}
                style={[
                  styles.iconCard,
                  { backgroundColor: theme.backgroundCard },
                  isSelected && styles.iconCardSelected,
                ]}
                onPress={() => handleSelectIcon(icon.id, icon.premium)}
                activeOpacity={0.8}
                disabled={loading}
              >
                {/* Preview del icono */}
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

                  {/* Lock overlay para iconos premium bloqueados */}
                  {isLocked && (
                    <View style={styles.lockOverlay}>
                      <Text style={styles.lockIcon}>🔒</Text>
                    </View>
                  )}
                </View>

                <Text
                  style={[
                    styles.iconLabel,
                    { color: isSelected ? "#D4521C" : theme.textSecondary },
                  ]}
                >
                  {getLabel(icon)}
                </Text>

                {isSelected && (
                  <View style={styles.selectedBadge}>
                    <Text style={styles.selectedBadgeText}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {!isPremium && (
          <TouchableOpacity
            style={styles.premiumBanner}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/paywall");
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.premiumBannerText}>
              {t("icon_selector.premium_banner") as string}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  responsiveWrapper: { flex: 1, width: "100%", alignSelf: "center" },
  scroll: { padding: 20, paddingBottom: 40 },
  subtitle: { fontSize: 14, lineHeight: 20, marginBottom: 24 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  iconCard: {
    width: "30%",
    borderRadius: 16,
    padding: 12,
    alignItems: "center",
    gap: 8,
  },
  iconCardSelected: {
    borderWidth: 2,
    borderColor: "#D4521C",
  },
  iconPreview: {
    width: 72,
    height: 72,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  iconPreviewSelected: {
    shadowColor: "#D4521C",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  iconText: {
    fontSize: 36,
    fontWeight: "800",
  },
  iconTextWord: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  iconLabel: {
    fontSize: 11,
    fontWeight: "500",
    textAlign: "center",
  },
  selectedBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#D4521C",
    alignItems: "center",
    justifyContent: "center",
  },
  selectedBadgeText: {
    color: "#FFF",
    fontSize: 10,
    fontWeight: "700",
  },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
  },
  lockIcon: { fontSize: 20 },
  premiumBanner: {
    backgroundColor: "#2D1F0E",
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
  },
  premiumBannerText: {
    color: "#D4521C",
    fontSize: 14,
    fontWeight: "500",
  },
});
