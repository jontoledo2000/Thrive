import { ScreenHeader } from "@/components/ScreenHeader";
import i18n, { t } from "@/src/i18n";
import { useTheme } from "@/src/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const STEP_KEYS = ["step_1", "step_2", "step_3", "step_4", "step_5"] as const;

export default function WidgetInfo() {
  const { theme } = useTheme();

  console.log("i18n locale:", i18n.locale);
  console.log("widget_info keys:", JSON.stringify(i18n.translations));
  console.log("t(widget_info.heading):", t("settings.widget_info.heading"));
  console.log("t(widget_info.step_1):", t("settings.widget_info.step_1"));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenHeader
        title={t("settings.widget_info.title") as string}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.iconWrap, { backgroundColor: theme.backgroundCard }]}>
          <Ionicons name="grid-outline" size={40} color="#D4521C" />
        </View>

        <Text style={[styles.heading, { color: theme.text }]}>
          {t("settings.widget_info.heading") as string}
        </Text>
        <Text style={[styles.subheading, { color: theme.textMuted }]}>
          {t("settings.widget_info.subheading") as string}
        </Text>

        <View style={styles.steps}>
          {STEP_KEYS.map((key, i) => (
            <View key={key} style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{i + 1}</Text>
              </View>
              <Text style={[styles.stepText, { color: theme.text }]}>
                {t(`settings.widget_info.${key}`) as string}
              </Text>
            </View>
          ))}
        </View>

        <View style={[styles.noteCard, { backgroundColor: theme.backgroundCard }]}>
          <Ionicons name="information-circle-outline" size={18} color="#D4521C" />
          <Text style={[styles.noteText, { color: theme.textMuted }]}>
            {t("settings.widget_info.note") as string}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: 24,
    paddingBottom: 40,
    alignItems: "center",
  },
  iconWrap: {
    width: 88,
    height: 88,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  heading: {
    fontSize: 20,
    fontWeight: "500",
    textAlign: "center",
    marginBottom: 8,
  },
  subheading: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginBottom: 32,
  },
  steps: {
    alignSelf: "stretch",
    gap: 20,
    marginBottom: 28,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
  },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#D4521C",
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberText: {
    color: "#FFF5EE",
    fontSize: 13,
    fontWeight: "700",
  },
  stepText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    paddingTop: 3,
  },
  noteCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    alignSelf: "stretch",
    borderRadius: 14,
    padding: 16,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
});
