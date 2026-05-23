import { ScreenHeader } from "@/components/ScreenHeader";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { useTheme } from "@/src/ThemeContext";
import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function WidgetInfo() {
  const { theme } = useTheme();
  const { maxWidth } = useDeviceType();

  const steps = [
    { number: "1", text: t("widget_info.step_1") as string },
    { number: "2", text: t("widget_info.step_2") as string },
    { number: "3", text: t("widget_info.step_3") as string },
    { number: "4", text: t("widget_info.step_4") as string },
    { number: "5", text: t("widget_info.step_5") as string },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
      <ScreenHeader
        title={t("widget_info.title") as string}
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header visual */}
        <View
          style={[styles.preview, { backgroundColor: theme.backgroundCard }]}
        >
          <View style={[styles.widgetMock, { backgroundColor: "#1C1510" }]}>
            <Text style={styles.widgetMockText}>
              {`"${t("widget_info.preview_quote") as string}"`}
            </Text>
            <Text style={styles.widgetMockBrand}>THRIVE</Text>
          </View>
        </View>

        <Text style={[styles.heading, { color: theme.text }]}>
          {t("widget_info.heading") as string}
        </Text>
        <Text style={[styles.subheading, { color: theme.textMuted }]}>
          {t("widget_info.subheading") as string}
        </Text>

        {/* Pasos */}
        <View style={styles.steps}>
          {steps.map((step, i) => (
            <View key={i} style={styles.step}>
              <View style={[styles.stepNumber, { backgroundColor: "#D4521C" }]}>
                <Text style={styles.stepNumberText}>{step.number}</Text>
              </View>
              <Text style={[styles.stepText, { color: theme.textSecondary }]}>
                {step.text}
              </Text>
            </View>
          ))}
        </View>

        {/* Nota */}
        <View style={[styles.note, { backgroundColor: theme.backgroundCard }]}>
          <Text style={[styles.noteText, { color: theme.textMuted }]}>
            {t("widget_info.note") as string}
          </Text>
        </View>
      </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  responsiveWrapper: { flex: 1, width: "100%", alignSelf: "center" },
  scroll: { padding: 24, paddingBottom: 40 },
  preview: {
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    marginBottom: 24,
  },
  widgetMock: {
    width: "100%",
    borderRadius: 16,
    padding: 20,
    minHeight: 100,
    justifyContent: "space-between",
  },
  widgetMockText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#F5F0E8",
    lineHeight: 22,
  },
  widgetMockBrand: {
    fontSize: 9,
    color: "#8B5E3C",
    letterSpacing: 2,
    marginTop: 12,
  },
  heading: {
    fontSize: 22,
    fontWeight: "500",
    marginBottom: 8,
  },
  subheading: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 28,
  },
  steps: { gap: 16, marginBottom: 24 },
  step: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginTop: 1,
  },
  stepNumberText: { color: "#FFF", fontSize: 13, fontWeight: "600" },
  stepText: { fontSize: 15, lineHeight: 22, flex: 1 },
  note: {
    borderRadius: 14,
    padding: 16,
  },
  noteText: { fontSize: 13, lineHeight: 20 },
});
