import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ProgressDots from "@/components/ProgressDots";
import { t } from "@/src/i18n";

// Keys passed as URL params; display names are localized
const SPORT_KEYS = ["running", "gym", "yoga", "cycling"] as const;
type SportKey = typeof SPORT_KEYS[number];

export default function Sport() {
  const [selected, setSelected] = useState<SportKey | null>(null);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.top}>
          <Text style={styles.title}>{t("onboarding.sport.title")}</Text>
          <View style={styles.list}>
            {SPORT_KEYS.map((key) => {
              const isSelected = selected === key;
              return (
                <TouchableOpacity
                  key={key}
                  style={[styles.item, isSelected && styles.itemSelected]}
                  onPress={() => setSelected(key)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.itemText, isSelected && styles.itemTextSelected]}>
                    {t(`onboarding.sport.sports.${key}`)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.bottom}>
          <ProgressDots total={4} active={1} />
          <TouchableOpacity
            style={[styles.button, !selected && styles.buttonDisabled]}
            onPress={() =>
              selected &&
              router.push({
                pathname: "/onboarding/notifications",
                params: { sport: selected },
              })
            }
            activeOpacity={selected ? 0.85 : 1}
          >
            <Text style={styles.buttonText}>{t("onboarding.sport.button")}</Text>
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
    gap: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: "500",
    color: "#2D1F0E",
  },
  list: {
    gap: 12,
  },
  item: {
    backgroundColor: "#E8DCC8",
    borderRadius: 14,
    padding: 18,
  },
  itemSelected: {
    backgroundColor: "#2D1F0E",
  },
  itemText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#6B5A40",
  },
  itemTextSelected: {
    color: "#FFFFFF",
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
  buttonDisabled: {
    backgroundColor: "#C8A882",
  },
  buttonText: {
    color: "#FFF5EE",
    fontWeight: "600",
    fontSize: 17,
    letterSpacing: 0.3,
  },
});
