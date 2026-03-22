import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ProgressDots from "@/components/ProgressDots";
import { t } from "@/src/i18n";
import { Storage } from "@/src/storage";

export default function Ready() {
  const { sport, hour } = useLocalSearchParams<{ sport: string; hour?: string }>();

  const quote = sport
    ? t(`onboarding.ready.quotes.${sport}`)
    : t("onboarding.ready.quotes.default");

  const sportLabel = sport
    ? t(`onboarding.sport.sports.${sport}`).toUpperCase()
    : null;

  const handleEnter = async () => {
    await Promise.all([
      Storage.setOnboardingDone(),
      Storage.setSport(sport ?? "running"),
      Storage.setNotificationHour(hour ?? "07:00"),
      Storage.setStreak(1),
      Storage.setLastOpen(new Date().toDateString()),
      Storage.setTotalViews(0),
    ]);
    router.replace("/home");
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.top}>
          <View style={styles.card}>
            {sportLabel && (
              <Text style={styles.sportLabel}>{sportLabel}</Text>
            )}
            <Text style={styles.quote}>{quote}</Text>
          </View>
          <Text style={styles.tagline}>{t("onboarding.ready.subtitle")}</Text>
        </View>

        <View style={styles.bottom}>
          <ProgressDots total={4} active={3} />
          <TouchableOpacity
            style={styles.button}
            onPress={handleEnter}
            activeOpacity={0.85}
          >
            <Text style={styles.buttonText}>{t("onboarding.ready.button")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#F5F0E8",
  },
  container: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 60,
  },
  top: {
    gap: 20,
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
  sportLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#D4521C",
    letterSpacing: 2,
  },
  quote: {
    fontSize: 24,
    fontWeight: "700",
    color: "#FFFFFF",
    lineHeight: 34,
  },
  tagline: {
    fontSize: 15,
    color: "#6B5A40",
    textAlign: "center",
  },
  bottom: {
    gap: 16,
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
