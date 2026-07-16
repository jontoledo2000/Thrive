import { ScreenHeader } from "@/components/ScreenHeader";
import { t } from "@/src/i18n";
import { useTheme } from "@/src/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function WidgetInfo() {
  const { theme } = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenHeader
        title={t("widget_info.title") as string}
        onBack={() => router.back()}
      />

      <View style={styles.content}>
        <View style={[styles.iconWrap, { backgroundColor: theme.backgroundCard }]}>
          <Ionicons name="grid-outline" size={40} color="#D4521C" />
        </View>

        <Text style={[styles.subtitle, { color: theme.text }]}>
          {t("widget_info.subtitle") as string}
        </Text>
        <Text style={[styles.body, { color: theme.textMuted }]}>
          {t("widget_info.body") as string}
        </Text>

        <TouchableOpacity
          style={styles.cta}
          onPress={() => router.back()}
          activeOpacity={0.85}
        >
          <Text style={styles.ctaText}>{t("widget_info.cta") as string}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  iconWrap: {
    width: 88,
    height: 88,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: "500",
    textAlign: "center",
    marginBottom: 12,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginBottom: 32,
  },
  cta: {
    backgroundColor: "#D4521C",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignSelf: "stretch",
    alignItems: "center",
  },
  ctaText: {
    color: "#FFF5EE",
    fontSize: 16,
    fontWeight: "500",
  },
});
