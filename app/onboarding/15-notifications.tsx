import { OnboardingButton } from "@/components/OnboardingButton";
import { OnboardingProgress } from "@/components/OnboardingProgress";
import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { scheduleReminders } from "@/src/notifications";
import { OnboardingSession } from "@/src/onboardingSession";
import { Reminder, Storage } from "@/src/storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Animated,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function padZero(n: number) {
  return n.toString().padStart(2, "0");
}
function formatHM(h: number, m: number) {
  return `${padZero(h)}:${padZero(m)}`;
}

// ─── TimePicker Modal ────────────────────────────────────────────────────────

function TimePickerModal({
  visible,
  value,
  onChange,
  onConfirm,
  onClose,
  title,
}: {
  visible: boolean;
  value: Date;
  onChange: (d: Date) => void;
  onConfirm: () => void;
  onClose: () => void;
  title: string;
}) {
  const [local, setLocal] = useState(value);
  useEffect(() => {
    if (visible) setLocal(value);
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.pickerOverlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <View style={styles.pickerSheet} onStartShouldSetResponder={() => true}>
          <View style={styles.pickerHandle} />
          <Text style={styles.pickerTitle}>{title}</Text>
          <DateTimePicker
            value={local}
            mode="time"
            display="spinner"
            themeVariant="dark"
            onChange={(_, selected) => {
              if (selected) setLocal(selected);
            }}
            style={styles.picker}
          />
          <TouchableOpacity
            style={styles.pickerConfirmBtn}
            onPress={() => {
              onChange(local);
              onConfirm();
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.pickerConfirmText}>
              {t("reminders.editor.confirm")}
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function NotificationsSetup() {
  const router = useRouter();
  const { maxWidth } = useDeviceType();
  const [sport, setSport] = useState("running");
  const [userName, setUserName] = useState("");

  const [count, setCount] = useState(3);
  const [fromDate, setFromDate] = useState<Date>(() => {
    const d = new Date();
    d.setHours(9, 0, 0, 0);
    return d;
  });
  const [toDate, setToDate] = useState<Date>(() => {
    const d = new Date();
    d.setHours(21, 0, 0, 0);
    return d;
  });
  const [streakReminder, setStreakReminder] = useState(true);
  const [fromPickerVisible, setFromPickerVisible] = useState(false);
  const [toPickerVisible, setToPickerVisible] = useState(false);

  const [showPreview, setShowPreview] = useState(false);
  const [showConfig, setShowConfig] = useState(false);

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(20)).current;
  const previewOpacity = useRef(new Animated.Value(0)).current;
  const configOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    OnboardingSession.getSport().then(setSport);
    OnboardingSession.getName().then(setUserName);
    track("onboarding_notifications_viewed");

    Animated.parallel([
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(headerY, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    const t1 = setTimeout(() => {
      setShowPreview(true);
      Animated.timing(previewOpacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }).start();
    }, 500);

    const t2 = setTimeout(() => {
      setShowConfig(true);
      Animated.timing(configOpacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }).start();
    }, 900);

    return () => [t1, t2].forEach(clearTimeout);
  }, []);

  function changeCount(delta: number) {
    setCount((prev) => Math.max(1, Math.min(5, prev + delta)));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  const fromH = fromDate.getHours();
  const fromM = fromDate.getMinutes();
  const toH = toDate.getHours();
  const toM = toDate.getMinutes();

  const summary =
    count === 1
      ? t("onboarding.notifications_setup.summary_one", {
          from: formatHM(fromH, fromM),
        })
      : t("onboarding.notifications_setup.summary", {
          count,
          from: formatHM(fromH, fromM),
          to: formatHM(toH, toM),
        });

  const previewKey = ["running", "gym", "yoga", "cycling"].includes(sport)
    ? sport
    : "running";
  const previewQuote = t(
    `onboarding.notifications_setup.preview_${previewKey}`,
  ) as string;

  async function saveReminder() {
    const reminder: Reminder = {
      id: Date.now().toString(),
      days: [0, 1, 2, 3, 4, 5, 6],
      count,
      fromHour: fromH,
      fromMinute: fromM,
      toHour: count === 1 ? fromH : toH,
      toMinute: count === 1 ? fromM : toM,
      enabled: true,
    };
    await Storage.setReminders([reminder]);
    return reminder;
  }

  async function handleAllow() {
    const { status } = await Notifications.requestPermissionsAsync();
    const reminder = await saveReminder();

    if (status === "granted") {
      const currentSport = await OnboardingSession.getSport();
      await scheduleReminders([reminder], currentSport || "running");
    }

    await OnboardingSession.setNotifCount(count);
    track('onboarding_notifications_enabled', { count });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace("/onboarding/16-icon");
  }

  async function handleSkip() {
    await saveReminder();
    await OnboardingSession.setNotifCount(count);
    track('onboarding_notifications_skipped');
    router.replace("/onboarding/16-icon");
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
      <OnboardingProgress current={15} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <Animated.View
            style={[
              styles.header,
              { opacity: headerOpacity, transform: [{ translateY: headerY }] },
            ]}
          >
            <Text style={styles.heading}>
              {userName
                ? t("onboarding.notifications_setup.heading_name", {
                    name: userName,
                  })
                : t("onboarding.notifications_setup.heading")}
            </Text>
            <Text style={styles.subheading}>
              {t("onboarding.notifications_setup.subheading")}
            </Text>
          </Animated.View>

          {/* Notification preview */}
          <Animated.View
            style={[styles.previewCard, { opacity: previewOpacity }]}
          >
            <View style={styles.previewRow}>
              <View style={styles.previewIcon}>
                <Text style={styles.previewIconText}>T</Text>
              </View>
              <View style={styles.previewContent}>
                <View style={styles.previewTitleRow}>
                  <Text style={styles.previewAppName}>Thrive</Text>
                  <Text style={styles.previewTime}>ahora</Text>
                </View>
                <Text style={styles.previewQuote} numberOfLines={2}>
                  {previewQuote}
                </Text>
              </View>
            </View>
          </Animated.View>

          {/* Config cards */}
          <Animated.View style={{ opacity: configOpacity }}>
            {/* Count stepper */}
            <View style={styles.configCard}>
              <View style={styles.configRow}>
                <Text style={styles.configLabel}>
                  {t("onboarding.notifications_setup.how_many")}
                </Text>
                <View style={styles.stepper}>
                  <TouchableOpacity
                    style={styles.stepperBtn}
                    onPress={() => changeCount(-1)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.stepperIcon}>−</Text>
                  </TouchableOpacity>
                  <Text style={styles.stepperValue}>{count}x</Text>
                  <TouchableOpacity
                    style={styles.stepperBtn}
                    onPress={() => changeCount(1)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.stepperIcon}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Time range card */}
            <View style={[styles.configCard, styles.configCardGap]}>
              {count === 1 ? (
                <View style={styles.configRow}>
                  <Text style={styles.configLabel}>
                    {t("onboarding.notifications_setup.at")}
                  </Text>
                  <TouchableOpacity
                    style={styles.timePill}
                    onPress={() => setFromPickerVisible(true)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.timePillText}>
                      {formatHM(fromH, fromM)}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <View style={[styles.configRow, { marginBottom: 12 }]}>
                    <Text style={styles.configLabel}>
                      {t("onboarding.notifications_setup.start_at")}
                    </Text>
                    <TouchableOpacity
                      style={styles.timePill}
                      onPress={() => setFromPickerVisible(true)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.timePillText}>
                        {formatHM(fromH, fromM)}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.configRow}>
                    <Text style={styles.configLabel}>
                      {t("onboarding.notifications_setup.end_at")}
                    </Text>
                    <TouchableOpacity
                      style={styles.timePill}
                      onPress={() => setToPickerVisible(true)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.timePillText}>
                        {formatHM(toH, toM)}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
              <Text style={styles.summaryText}>{summary}</Text>
            </View>

            {/* Streak reminder switch */}
            <View style={[styles.configCard, styles.configCardGap]}>
              <View style={styles.configRow}>
                <View style={styles.switchLabelCol}>
                  <Text style={styles.configLabel}>
                    {t("onboarding.notifications_setup.streak_reminder")}
                  </Text>
                  <Text style={styles.switchSubtitle}>
                    {t("onboarding.notifications_setup.streak_reminder_desc")}
                  </Text>
                </View>
                <Switch
                  value={streakReminder}
                  onValueChange={setStreakReminder}
                  trackColor={{ false: "#D4C5A9", true: "#D4521C" }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          </Animated.View>
        </ScrollView>

        {/* Buttons */}
        <View style={styles.bottom}>
          <OnboardingButton
            label={t("onboarding.notifications_setup.button_allow")}
            onPress={handleAllow}
            variant="primary"
          />
          <OnboardingButton
            label={t("onboarding.notifications_setup.button_skip")}
            onPress={handleSkip}
            variant="text"
          />
        </View>
      </KeyboardAvoidingView>
      </View>

      {/* FROM picker */}
      <TimePickerModal
        visible={fromPickerVisible}
        value={fromDate}
        onChange={setFromDate}
        onConfirm={() => setFromPickerVisible(false)}
        onClose={() => setFromPickerVisible(false)}
        title={t("reminders.editor.from_title")}
      />

      {/* TO picker */}
      <TimePickerModal
        visible={toPickerVisible}
        value={toDate}
        onChange={setToDate}
        onConfirm={() => setToPickerVisible(false)}
        onClose={() => setToPickerVisible(false)}
        title={t("reminders.editor.to_title")}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F0E8",
  },
  responsiveWrapper: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingBottom: 8,
  },
  header: {
    paddingHorizontal: 28,
    paddingTop: 40,
  },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#2D1F0E",
    lineHeight: 34,
  },
  headingAccent: {
    color: "#D4521C",
  },
  subheading: {
    fontSize: 14,
    color: "#6B5A40",
    marginTop: 10,
    lineHeight: 20,
  },
  previewCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginHorizontal: 24,
    marginTop: 24,
  },
  previewRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
  },
  previewIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: "#2D1F0E",
    alignItems: "center",
    justifyContent: "center",
  },
  previewIconText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#D4521C",
  },
  previewContent: {
    flex: 1,
  },
  previewTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 3,
  },
  previewAppName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#2D1F0E",
  },
  previewTime: {
    fontSize: 11,
    color: "#C8A882",
  },
  previewQuote: {
    fontSize: 13,
    color: "#6B5A40",
    lineHeight: 18,
  },
  configCard: {
    backgroundColor: "#E8DCC8",
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 24,
    marginTop: 16,
  },
  configCardGap: {
    marginTop: 10,
  },
  configRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  configLabel: {
    fontSize: 15,
    color: "#2D1F0E",
    flex: 1,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepperBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#2D1F0E",
    alignItems: "center",
    justifyContent: "center",
  },
  stepperIcon: {
    fontSize: 20,
    color: "#F5F0E8",
    lineHeight: 22,
  },
  stepperValue: {
    fontSize: 18,
    fontWeight: "600",
    color: "#2D1F0E",
    minWidth: 40,
    textAlign: "center",
  },
  timePill: {
    backgroundColor: "#2D1F0E",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: "center",
  },
  timePillText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#F5F0E8",
  },
  summaryText: {
    fontSize: 12,
    color: "#8B5E3C",
    marginTop: 8,
  },
  switchLabelCol: {
    flex: 1,
    marginRight: 12,
  },
  switchSubtitle: {
    fontSize: 12,
    color: "#8B5E3C",
    marginTop: 2,
  },
  bottom: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    paddingTop: 8,
    gap: 4,
  },
  pickerOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  pickerSheet: {
    backgroundColor: "#2D1F0E",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  pickerHandle: {
    width: 40,
    height: 4,
    backgroundColor: "#3A3226",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  pickerTitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#8B5E3C",
    textAlign: "center",
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  picker: {
    height: 180,
  },
  pickerConfirmBtn: {
    backgroundColor: "#D4521C",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
    marginTop: 8,
  },
  pickerConfirmText: {
    color: "#FFF5EE",
    fontWeight: "500",
    fontSize: 15,
  },
});
