import { router } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ProgressDots from "@/components/ProgressDots";
import { t } from "@/src/i18n";

export default function Welcome() {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.quote}>{t("onboarding.welcome.quote")}</Text>
        <Text style={styles.subtitle}>{t("onboarding.welcome.subtitle")}</Text>
      </View>

      <ProgressDots total={4} active={0} />

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push("/onboarding/sport")}
        activeOpacity={0.85}
      >
        <Text style={styles.buttonText}>{t("onboarding.welcome.button")}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F0E8",
    justifyContent: "center",
    padding: 24,
    gap: 32,
  },
  card: {
    backgroundColor: "#2D1F0E",
    borderRadius: 20,
    padding: 32,
    gap: 16,
    shadowColor: "#2D1F0E",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  quote: {
    fontSize: 28,
    fontWeight: "700",
    color: "#F5F0E8",
    lineHeight: 38,
  },
  subtitle: {
    fontSize: 15,
    color: "#8B5E3C",
    fontWeight: "400",
  },
  button: {
    backgroundColor: "#D4521C",
    borderRadius: 14,
    padding: 18,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFF5EE",
    fontWeight: "600",
    fontSize: 17,
    letterSpacing: 0.3,
  },
});
