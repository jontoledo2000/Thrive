import StreakCalendar from "@/components/StreakCalendar";
import i18n, { t } from "@/src/i18n";
import {
    cancelNotifications,
    requestPermissions,
    scheduleDailyNotification,
} from "@/src/notifications";
import { Storage } from "@/src/storage";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Animated,
    Modal,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const SPORT_KEYS = ["running", "gym", "yoga", "cycling"] as const;
type SportKey = (typeof SPORT_KEYS)[number];

const LANG_KEYS = ["es", "en"] as const;
type LangKey = (typeof LANG_KEYS)[number];

function formatTime(date: Date): string {
  if (!(date instanceof Date) || isNaN(date.getTime())) return "07:00";
  const h = date.getHours().toString().padStart(2, "0");
  const m = date.getMinutes().toString().padStart(2, "0");
  return `${h}:${m}`;
}

// ─── Flame icon ───────────────────────────────────────────────────────────────

function FlameIcon() {
  return (
    <View style={{ alignItems: "center" }}>
      <View
        style={{
          width: 0,
          height: 0,
          borderLeftWidth: 8,
          borderRightWidth: 8,
          borderBottomWidth: 16,
          borderLeftColor: "transparent",
          borderRightColor: "transparent",
          borderBottomColor: "#D4521C",
        }}
      />
      <View
        style={{
          width: 14,
          height: 7,
          backgroundColor: "#D4521C",
          borderBottomLeftRadius: 4,
          borderBottomRightRadius: 4,
        }}
      />
    </View>
  );
}

// ─── Animated bottom sheet ────────────────────────────────────────────────────

function BottomSheet({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  const slideAnim = useRef(new Animated.Value(300)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      slideAnim.setValue(300);
      fadeAnim.setValue(0);
      setMounted(true);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 65,
          friction: 11,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 300,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start(() => setMounted(false));
    }
  }, [visible]);

  if (!mounted) return null;

  return (
    <Modal
      visible={mounted}
      animationType="none"
      transparent
      onRequestClose={onClose}
    >
      <View style={sheet.root}>
        {/* Tap-to-close area */}
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
        />
        {/* Animated dim overlay — visual only */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            sheet.overlay,
            { opacity: fadeAnim },
          ]}
          pointerEvents="none"
        />
        {/* Animated sheet */}
        <Animated.View
          style={[sheet.container, { transform: [{ translateY: slideAnim }] }]}
          onStartShouldSetResponder={() => true}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Settings item ────────────────────────────────────────────────────────────

function SettingsItem({
  label,
  value,
  onPress,
  right,
  isLast,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  isLast?: boolean;
}) {
  return (
    <>
      <TouchableOpacity
        style={styles.item}
        onPress={onPress}
        disabled={!onPress}
        activeOpacity={0.7}
      >
        <Text style={styles.itemLabel}>{label}</Text>
        {right ??
          (value !== undefined ? (
            <Text style={styles.itemValue}>{value}</Text>
          ) : null)}
      </TouchableOpacity>
      {!isLast && <View style={styles.separator} />}
    </>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function Settings() {
  const [sport, setSport] = useState<SportKey>("running");
  const [notificationHour, setNotificationHour] = useState<string | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [language, setLanguage] = useState<LangKey>("es");
  const [streak, setStreak] = useState(0);

  const [sportModalVisible, setSportModalVisible] = useState(false);
  const [timeModalVisible, setTimeModalVisible] = useState(false);
  const [langModalVisible, setLangModalVisible] = useState(false);

  const [pickerTime, setPickerTime] = useState<Date>(() => {
    const d = new Date();
    d.setHours(7, 0, 0, 0);
    return d;
  });

  useEffect(() => {
    (async () => {
      const [storedSport, storedHour, storedLang, storedStreak] =
        await Promise.all([
          Storage.getSport(),
          Storage.getNotificationHour(),
          Storage.getLanguage(),
          Storage.getStreak(),
        ]);
      if (storedSport) setSport(storedSport as SportKey);
      if (storedHour) {
        setNotificationHour(storedHour);
        setNotificationsEnabled(true);
        const [h, m] = storedHour.split(":").map(Number);
        const d = new Date();
        d.setHours(h, m, 0, 0);
        setPickerTime(d);
      }
      setLanguage(((storedLang ?? i18n.locale) as LangKey) ?? "es");
      setStreak(storedStreak);
    })();
  }, []);

  const handleSelectSport = async (key: SportKey) => {
    await Storage.setSport(key);
    setSport(key);
    const hour = await Storage.getNotificationHour();
    if (hour) await scheduleDailyNotification(hour);
    setSportModalVisible(false);
  };

  const handleConfirmTime = async () => {
    const formatted = formatTime(pickerTime);
    const granted = await requestPermissions();
    if (granted) {
      await Storage.setNotificationHour(formatted);
      await scheduleDailyNotification(formatted);
      setNotificationHour(formatted);
      setNotificationsEnabled(true);
    }
    setTimeModalVisible(false);
  };

  const handleToggleNotifications = async (value: boolean) => {
    if (value) {
      setTimeModalVisible(true);
    } else {
      await cancelNotifications();
      await Storage.clearNotificationHour();
      setNotificationHour(null);
      setNotificationsEnabled(false);
    }
  };

  const handleSelectLanguage = async (key: LangKey) => {
    await Storage.setLanguage(key);
    setLanguage(key);
    i18n.locale = key;
    setLangModalVisible(false);
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("settings.profile")}</Text>
      </View>

      {/* Profile — streak section */}
      <View style={styles.profileSection}>
        <View style={styles.profileStreakCard}>
          <View style={styles.profileLeft}>
            <View style={styles.profileAvatar}>
              <Ionicons name="person" size={18} color="#F5F0E8" />
            </View>
            <View>
              <Text style={styles.profileTitle}>{t("settings.profile")}</Text>
              <Text style={styles.profileSubtitle}>
                {t("settings.sections.training")}
              </Text>
            </View>
          </View>
          <View style={styles.profileStreakBadge}>
            <FlameIcon />
            <Text style={styles.profileStreakNum}>{streak}</Text>
            <Text style={styles.profileStreakCap}>
              {t("home.streak_modal.days")}
            </Text>
          </View>
        </View>
        <View style={styles.profileCalendarCard}>
          <StreakCalendar completedDays={streak} />
        </View>
        {streak > 0 && (
          <Text style={styles.profileMsg}>
            {t("home.streak_modal.message", { days: streak })}
          </Text>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Tu entrenamiento */}
        <Text style={styles.sectionHeader}>
          {t("settings.sections.training").toUpperCase()}
        </Text>
        <View style={styles.card}>
          <SettingsItem
            label={t("settings.sport")}
            value={t(`onboarding.sport.sports.${sport}`)}
            onPress={() => setSportModalVisible(true)}
          />
          <View style={styles.separator} />
          <SettingsItem
            label={t("settings.notification_time")}
            value={notificationHour ?? "—"}
            onPress={() => setTimeModalVisible(true)}
            isLast
          />
        </View>

        {/* Notificaciones */}
        <Text style={styles.sectionHeader}>
          {t("settings.sections.notifications").toUpperCase()}
        </Text>
        <View style={styles.card}>
          <SettingsItem
            label={t("settings.notifications")}
            right={
              <Switch
                value={notificationsEnabled}
                onValueChange={handleToggleNotifications}
                trackColor={{ false: "#D4C5A9", true: "#D4521C" }}
                thumbColor="#FFFFFF"
              />
            }
            isLast
          />
        </View>

        {/* Idioma */}
        <Text style={styles.sectionHeader}>
          {t("settings.sections.language").toUpperCase()}
        </Text>
        <View style={styles.card}>
          <SettingsItem
            label={t("settings.language")}
            value={t(`settings.languages.${language}`)}
            onPress={() => setLangModalVisible(true)}
            isLast
          />
        </View>

        {/* Sobre la app */}
        <Text style={styles.sectionHeader}>
          {t("settings.sections.about").toUpperCase()}
        </Text>
        <View style={styles.card}>
          <SettingsItem
            label={t("settings.rate_app")}
            value="›"
            onPress={() =>
              Linking.openURL(
                "https://apps.apple.com/app/motivaapp/id0000000000",
              )
            }
          />
          <View style={styles.separator} />
          <SettingsItem label={t("settings.version")} value="1.0.0" isLast />
        </View>
      </ScrollView>

      {/* Sport sheet */}
      <BottomSheet
        visible={sportModalVisible}
        onClose={() => setSportModalVisible(false)}
      >
        <View style={styles.handle} />
        <Text style={styles.sheetTitle}>{t("settings.sport")}</Text>
        {SPORT_KEYS.map((key) => (
          <TouchableOpacity
            key={key}
            style={[
              styles.sheetItem,
              sport === key && styles.sheetItemSelected,
            ]}
            onPress={() => handleSelectSport(key)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.sheetItemText,
                sport === key && styles.sheetItemTextSelected,
              ]}
            >
              {t(`onboarding.sport.sports.${key}`)}
            </Text>
          </TouchableOpacity>
        ))}
      </BottomSheet>

      {/* Time picker sheet */}
      <BottomSheet
        visible={timeModalVisible}
        onClose={() => setTimeModalVisible(false)}
      >
        <View style={styles.handle} />
        <Text style={styles.sheetTitle}>{t("settings.notification_time")}</Text>
        <View style={styles.pickerCard}>
          <DateTimePicker
            value={pickerTime}
            mode="time"
            display="spinner"
            themeVariant="dark"
            onChange={(_, selected) => {
              if (selected) setPickerTime(selected);
            }}
            style={styles.picker}
          />
        </View>
        <Text style={styles.arrivalText}>
          {t("onboarding.notifications.arrival")}{" "}
          <Text style={styles.arrivalTime}>{formatTime(pickerTime)}</Text>
        </Text>
        <TouchableOpacity
          style={styles.confirmBtn}
          onPress={handleConfirmTime}
          activeOpacity={0.85}
        >
          <Text style={styles.confirmBtnText}>
            {t("onboarding.notifications.activate")}
          </Text>
        </TouchableOpacity>
      </BottomSheet>

      {/* Language sheet */}
      <BottomSheet
        visible={langModalVisible}
        onClose={() => setLangModalVisible(false)}
      >
        <View style={styles.handle} />
        <Text style={styles.sheetTitle}>{t("settings.language")}</Text>
        {LANG_KEYS.map((key) => (
          <TouchableOpacity
            key={key}
            style={[
              styles.sheetItem,
              language === key && styles.sheetItemSelected,
            ]}
            onPress={() => handleSelectLanguage(key)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.sheetItemText,
                language === key && styles.sheetItemTextSelected,
              ]}
            >
              {t(`settings.languages.${key}`)}
            </Text>
          </TouchableOpacity>
        ))}
      </BottomSheet>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const sheet = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  overlay: {
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  container: {
    backgroundColor: "#F5F0E8",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingTop: 12,
    gap: 12,
  },
});

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#F5F0E8",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 12,
  },
  backBtn: {
    padding: 4,
  },
  backIcon: {
    fontSize: 22,
    color: "#2D1F0E",
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "500",
    color: "#2D1F0E",
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 8,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    color: "#8B5E3C",
    marginTop: 20,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: "#E8DCC8",
    borderRadius: 16,
    overflow: "hidden",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  itemLabel: {
    fontSize: 16,
    color: "#2D1F0E",
    fontWeight: "400",
  },
  itemValue: {
    fontSize: 16,
    color: "#8B5E3C",
    fontWeight: "400",
  },
  separator: {
    height: 0.5,
    backgroundColor: "#D4C5A9",
    marginHorizontal: 16,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: "#C8A882",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 8,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2D1F0E",
    marginBottom: 4,
  },
  sheetItem: {
    backgroundColor: "#E8DCC8",
    borderRadius: 14,
    padding: 18,
  },
  sheetItemSelected: {
    backgroundColor: "#2D1F0E",
  },
  sheetItemText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#6B5A40",
  },
  sheetItemTextSelected: {
    color: "#FFFFFF",
  },
  pickerCard: {
    backgroundColor: "#2D1F0E",
    borderRadius: 20,
    overflow: "hidden",
    alignItems: "center",
  },
  picker: {
    width: "100%",
    height: 160,
  },
  arrivalText: {
    fontSize: 15,
    color: "#6B5A40",
    textAlign: "center",
  },
  arrivalTime: {
    color: "#D4521C",
    fontWeight: "700",
  },
  confirmBtn: {
    backgroundColor: "#D4521C",
    borderRadius: 14,
    padding: 18,
    alignItems: "center",
    marginTop: 4,
  },
  confirmBtnText: {
    color: "#FFF5EE",
    fontWeight: "600",
    fontSize: 17,
    letterSpacing: 0.3,
  },
  profileSection: {
    marginHorizontal: 20,
    marginBottom: 10,
    gap: 12,
  },
  profileStreakCard: {
    backgroundColor: "#2D1F0E",
    borderRadius: 20,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  profileLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  profileAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(212,82,28,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  profileTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#F5F0E8",
  },
  profileSubtitle: {
    fontSize: 12,
    fontWeight: "500",
    color: "#C8A882",
  },
  profileStreakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(245,240,232,0.08)",
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  profileCalendarCard: {
    backgroundColor: "#E8DCC8",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  profileStreakNum: {
    fontSize: 24,
    fontWeight: "600",
    color: "#F5F0E8",
    lineHeight: 28,
  },
  profileStreakCap: {
    fontSize: 11,
    fontWeight: "600",
    color: "#C8A882",
  },
  profileMsg: {
    fontSize: 13,
    color: "#6B5A40",
    lineHeight: 18,
    paddingHorizontal: 4,
  },
});
