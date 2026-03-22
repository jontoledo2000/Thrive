import DateTimePicker from "@react-native-community/datetimepicker";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ProgressDots from "@/components/ProgressDots";
import { t } from "@/src/i18n";
import { requestPermissions, scheduleDailyNotification } from "@/src/notifications";

function formatTime(date: Date): string {
  if (!(date instanceof Date) || isNaN(date.getTime())) return "07:00";
  const h = date.getHours().toString().padStart(2, "0");
  const m = date.getMinutes().toString().padStart(2, "0");
  return `${h}:${m}`;
}

export default function Notifications() {
  const { sport } = useLocalSearchParams<{ sport: string }>();
  const [time, setTime] = useState<Date>(() => {
    const d = new Date();
    d.setHours(7, 0, 0, 0);
    return d;
  });
  const [permissionDenied, setPermissionDenied] = useState(false);

  const formattedTime = formatTime(time);

  const handleActivate = async () => {
    const granted = await requestPermissions();
    if (granted) {
      await scheduleDailyNotification(formattedTime);
      router.push({
        pathname: "/onboarding/ready",
        params: { sport, hour: formattedTime },
      });
    } else {
      setPermissionDenied(true);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.top}>
          <Text style={styles.title}>{t("onboarding.notifications.title")}</Text>
          <Text style={styles.subtitle}>{t("onboarding.notifications.subtitle")}</Text>

          <View style={styles.card}>
            <DateTimePicker
              value={time}
              mode="time"
              display="spinner"
              themeVariant="dark"
              onChange={(_, selected) => {
                if (selected) setTime(selected);
              }}
              style={styles.picker}
            />
          </View>

          <Text style={styles.arrivalText}>
            {t("onboarding.notifications.arrival")}{" "}
            <Text style={styles.arrivalTime}>{formattedTime}</Text>
          </Text>
        </View>

        <View style={styles.bottom}>
          <ProgressDots total={4} active={2} />
          <TouchableOpacity
            style={styles.buttonPrimary}
            onPress={handleActivate}
            activeOpacity={0.85}
          >
            <Text style={styles.buttonPrimaryText}>
              {t("onboarding.notifications.activate")}
            </Text>
          </TouchableOpacity>
          {permissionDenied && (
            <Text style={styles.permissionError}>
              {t("onboarding.notifications.permission_denied")}
            </Text>
          )}
          <TouchableOpacity
            style={styles.buttonSecondary}
            onPress={() =>
              router.push({ pathname: "/onboarding/ready", params: { sport } })
            }
            activeOpacity={0.7}
          >
            <Text style={styles.buttonSecondaryText}>
              {t("onboarding.notifications.skip")}
            </Text>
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
    gap: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "500",
    color: "#2D1F0E",
  },
  subtitle: {
    fontSize: 14,
    color: "#8B5E3C",
  },
  card: {
    backgroundColor: "#2D1F0E",
    borderRadius: 20,
    overflow: "hidden",
    alignItems: "center",
    marginTop: 8,
  },
  picker: {
    width: "100%",
    height: 160,
  },
  arrivalText: {
    fontSize: 16,
    color: "#6B5A40",
    textAlign: "center",
    marginTop: 4,
  },
  arrivalTime: {
    color: "#D4521C",
    fontWeight: "700",
  },
  bottom: {
    gap: 12,
  },
  buttonPrimary: {
    backgroundColor: "#D4521C",
    borderRadius: 14,
    padding: 18,
    alignItems: "center",
  },
  buttonPrimaryText: {
    color: "#FFF5EE",
    fontWeight: "600",
    fontSize: 17,
    letterSpacing: 0.3,
  },
  buttonSecondary: {
    borderRadius: 14,
    padding: 18,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#C8A882",
  },
  buttonSecondaryText: {
    color: "#8B5E3C",
    fontWeight: "500",
    fontSize: 16,
  },
  permissionError: {
    fontSize: 13,
    color: "#C0392B",
    textAlign: "center",
  },
});
