import { ScreenHeader } from "@/components/ScreenHeader";
import { useTheme } from "@/src/ThemeContext";
import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const STEPS = [
  {
    number: "1",
    text: "Mantén pulsada la pantalla de inicio hasta que los iconos tiemblen.",
  },
  {
    number: "2",
    text: "Pulsa el botón + en la esquina superior izquierda.",
  },
  {
    number: "3",
    text: 'Busca "Thrive" en la lista de widgets.',
  },
  {
    number: "4",
    text: "Elige el tamaño — pequeño o mediano.",
  },
  {
    number: "5",
    text: 'Pulsa "Añadir widget" y colócalo donde quieras.',
  },
];

export default function WidgetInfo() {
  const { theme } = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenHeader title="Widget" onBack={() => router.back()} />

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header visual */}
        <View
          style={[styles.preview, { backgroundColor: theme.backgroundCard }]}
        >
          <View style={[styles.widgetMock, { backgroundColor: "#1C1510" }]}>
            <Text style={styles.widgetMockText}>
              {'"Cada entreno cuenta. Hoy es el día."'}
            </Text>
            <Text style={styles.widgetMockBrand}>THRIVE</Text>
          </View>
        </View>

        <Text style={[styles.heading, { color: theme.text }]}>
          Añade Thrive a tu pantalla de inicio
        </Text>
        <Text style={[styles.subheading, { color: theme.textMuted }]}>
          Recibe una frase motivadora cada vez que mires el móvil.
        </Text>

        {/* Pasos */}
        <View style={styles.steps}>
          {STEPS.map((step, i) => (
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
            El widget muestra la frase más reciente de Thrive y se actualiza
            cada hora automáticamente.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
