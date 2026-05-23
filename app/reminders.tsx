import { ScreenHeader } from "@/components/ScreenHeader";
import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { t } from "@/src/i18n";
import { scheduleReminders } from "@/src/notifications";
import { FREE_LIMITS } from "@/src/premium";
import { Reminder, Storage } from "@/src/storage";
import { useTheme } from "@/src/ThemeContext";
import { usePremium } from "@/src/usePremium";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    Linking,
    Modal,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const DAY_LABELS = ["L", "M", "X", "J", "V", "S", "D"];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [0, 1, 2, 3, 4];
function padZero(n: number): string {
  return n.toString().padStart(2, "0");
}

function formatHourMin(h: number, m: number): string {
  return `${padZero(h)}:${padZero(m)}`;
}

// ─── BottomSheet ──────────────────────────────────────────────────────────────

function BottomSheet({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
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
  }, [fadeAnim, mounted, slideAnim, visible]);

  if (!mounted) return null;

  return (
    <Modal
      visible={mounted}
      animationType="none"
      transparent
      onRequestClose={onClose}
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, sheet.overlay, { opacity: fadeAnim }]}
        pointerEvents="none"
      />
      <View style={sheet.root}>
        <TouchableOpacity
          style={{ flex: 1 }}
          activeOpacity={1}
          onPress={onClose}
        />
        <Animated.View
          style={[
            sheet.container,
            {
              backgroundColor: theme.background,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function Reminders() {
  const { theme } = useTheme();
  const { isPremium } = usePremium();
  const { maxWidth } = useDeviceType();
  const MAX_REMINDERS = isPremium ? 5 : FREE_LIMITS.maxReminders;
  const [reminders, setReminders] = useState<Reminder[]>([]);

  // Editor state
  const [editorVisible, setEditorVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorDays, setEditorDays] = useState<number[]>([]);
  const [editorCount, setEditorCount] = useState<number>(1);
  const [editorFromH, setEditorFromH] = useState(7);
  const [editorFromM, setEditorFromM] = useState(0);
  const [editorToH, setEditorToH] = useState(9);
  const [editorToM, setEditorToM] = useState(0);

  // Time pickers — closed before opening to avoid nested Modal conflict
  const [fromPickerVisible, setFromPickerVisible] = useState(false);
  const [toPickerVisible, setToPickerVisible] = useState(false);
  const [pendingPickerType, setPendingPickerType] = useState<
    "from" | "to" | null
  >(null);
  const [fromPickerDate, setFromPickerDate] = useState<Date>(() => {
    const d = new Date();
    d.setHours(7, 0, 0, 0);
    return d;
  });
  const [toPickerDate, setToPickerDate] = useState<Date>(() => {
    const d = new Date();
    d.setHours(9, 0, 0, 0);
    return d;
  });

  // Open pickers: close the sheet first, then open picker after animation completes
  function openFromPicker() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const d = new Date();
    d.setHours(editorFromH, editorFromM, 0, 0);
    setFromPickerDate(d);
    setPendingPickerType("from");
    setEditorVisible(false);
  }

  function openToPicker() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const d = new Date();
    d.setHours(editorToH, editorToM, 0, 0);
    setToPickerDate(d);
    setPendingPickerType("to");
    setEditorVisible(false);
  }

  useEffect(() => {
    if (!editorVisible && pendingPickerType === "from") {
      const timer = setTimeout(() => setFromPickerVisible(true), 300);
      return () => clearTimeout(timer);
    }
    if (!editorVisible && pendingPickerType === "to") {
      const timer = setTimeout(() => setToPickerVisible(true), 300);
      return () => clearTimeout(timer);
    }
  }, [editorVisible, pendingPickerType]);

  // Only validate time range when count > 1 (for count=1, only fromTime is used)
  const timeError =
    editorCount !== 1 &&
    editorToH * 60 + editorToM <= editorFromH * 60 + editorFromM;
  const canSave = editorDays.length > 0 && !timeError;

  useFocusEffect(
    useCallback(() => {
      async function checkAndRequest() {
        const { status } = await Notifications.getPermissionsAsync();

        if (status === "undetermined") {
          await Notifications.requestPermissionsAsync();
        } else if (status === "denied") {
          setTimeout(() => {
            Alert.alert(
              t("reminders.permission_alert_title"),
              t("reminders.permission_alert_message"),
              [
                {
                  text: t("reminders.permission_alert_cancel"),
                  style: "cancel",
                },
                {
                  text: t("reminders.permission_alert_settings"),
                  onPress: () => Linking.openURL("app-settings:"),
                },
              ],
            );
          }, 500);
        }

        const saved = await Storage.getReminders();

        if (saved.length === 0) {
          const hour = await Storage.getNotificationHour();
          if (hour) {
            const [h, m] = hour.split(":").map(Number);
            const defaultReminder: Reminder = {
              id: Date.now().toString(),
              days: [0, 1, 2, 3, 4],
              count: 1,
              fromHour: h,
              fromMinute: m,
              toHour: h,
              toMinute: m,
              enabled: true,
            };
            await Storage.setReminders([defaultReminder]);
            setReminders([defaultReminder]);
          }
        } else {
          setReminders(saved);
        }
      }
      checkAndRequest();
    }, []),
  );

  async function persist(updated: Reminder[]) {
    const sport = (await Storage.getSport()) ?? "running";
    await Storage.setReminders(updated);
    await scheduleReminders(updated, sport);
    setReminders(updated);
  }

  function openAddEditor() {
    setEditingId(null);
    setEditorDays([]);
    setEditorCount(1);
    setEditorFromH(7);
    setEditorFromM(0);
    setEditorToH(9);
    setEditorToM(0);
    setEditorVisible(true);
  }

  function openEditEditor(reminder: Reminder) {
    setEditingId(reminder.id);
    setEditorDays([...reminder.days]);
    setEditorCount(reminder.count);
    setEditorFromH(reminder.fromHour);
    setEditorFromM(reminder.fromMinute);
    setEditorToH(reminder.toHour);
    setEditorToM(reminder.toMinute);
    setEditorVisible(true);
  }

  function handleAddReminder() {
    if (!isPremium && reminders.length >= FREE_LIMITS.maxReminders) {
      Alert.alert("Thrive Premium", t("premium.locked_reminders") as string, [
        { text: t("premium.dismiss") as string, style: "cancel" },
        {
          text: t("premium.cta") as string,
          onPress: () => router.push("/paywall"),
        },
      ]);
      return;
    }
    openAddEditor();
  }

  async function handleSave() {
    if (!canSave) return;
    const isNewReminder = !editingId;
    const updated = editingId
      ? reminders.map((r) =>
          r.id === editingId
            ? {
                ...r,
                days: editorDays,
                count: editorCount,
                fromHour: editorFromH,
                fromMinute: editorFromM,
                toHour: editorToH,
                toMinute: editorToM,
              }
            : r,
        )
      : [
          ...reminders,
          {
            id: Date.now().toString(),
            days: editorDays,
            count: editorCount,
            fromHour: editorFromH,
            fromMinute: editorFromM,
            toHour: editorToH,
            toMinute: editorToM,
            enabled: true,
          },
        ];
    if (isNewReminder) {
      track('reminder_created', { count: updated.length });
    }
    setEditorVisible(false);
    await persist(updated);
  }

  async function handleDelete(id: string) {
    await persist(reminders.filter((r) => r.id !== id));
  }

  async function handleToggleEnabled(id: string, value: boolean) {
    await persist(
      reminders.map((r) => (r.id === id ? { ...r, enabled: value } : r)),
    );
  }

  function toggleDay(idx: number) {
    setEditorDays((prev) =>
      prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx],
    );
  }

  const reachedMax = reminders.length >= MAX_REMINDERS;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
      <ScreenHeader
        title={t("settings.reminders")}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
          {t("reminders.section_active")}
        </Text>

        {reminders.map((reminder) => (
          <TouchableOpacity
            key={reminder.id}
            style={[
              styles.reminderCard,
              { backgroundColor: theme.backgroundCard },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              openEditEditor(reminder);
            }}
            activeOpacity={0.8}
          >
            <TouchableOpacity
              style={styles.trashBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                handleDelete(reminder.id);
              }}
              hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
            >
              <Ionicons
                name="trash-outline"
                size={16}
                color={theme.textMuted}
              />
            </TouchableOpacity>

            <View style={styles.dayPillsRow}>
              {DAY_LABELS.map((label, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.dayPillDisplay,
                    {
                      backgroundColor: reminder.days.includes(idx)
                        ? theme.backgroundDark
                        : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayPillDisplayText,
                      {
                        color: reminder.days.includes(idx)
                          ? theme.textInverse
                          : theme.textMuted,
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.reminderBottomRow}>
              <Text style={[styles.reminderTimeText, { color: theme.text }]}>
                {reminder.count === 1
                  ? t("reminders.time_one", {
                      from: formatHourMin(
                        reminder.fromHour,
                        reminder.fromMinute,
                      ),
                    })
                  : t("reminders.time_other", {
                      count: reminder.count,
                      from: formatHourMin(
                        reminder.fromHour,
                        reminder.fromMinute,
                      ),
                      to: formatHourMin(reminder.toHour, reminder.toMinute),
                    })}
              </Text>
              <Switch
                value={reminder.enabled}
                onValueChange={(v) => handleToggleEnabled(reminder.id, v)}
                trackColor={{ false: "#D4C5A9", true: "#D4521C" }}
                thumbColor="#FFFFFF"
              />
            </View>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={[styles.addBtn, reachedMax && styles.addBtnDisabled]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            handleAddReminder();
          }}
          activeOpacity={0.85}
        >
          <Ionicons
            name="add-outline"
            size={20}
            color={reachedMax ? "#8B5E3C" : "#FFF5EE"}
          />
          <Text
            style={[styles.addBtnText, reachedMax && styles.addBtnTextDisabled]}
          >
            {reachedMax ? t("reminders.max") : t("reminders.add")}
          </Text>
        </TouchableOpacity>
      </ScrollView>
      </View>

      {/* ── Editor bottom sheet ── */}
      <BottomSheet
        visible={editorVisible}
        onClose={() => setEditorVisible(false)}
      >
        <View style={[styles.handle, { backgroundColor: theme.border }]} />

        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.editorScroll}
          contentContainerStyle={styles.editorScrollContent}
        >
          {/* Days */}
          <Text style={[styles.editorSectionTitle, { color: theme.text }]}>
            {t("reminders.editor.days")}
          </Text>
          <View style={styles.editorDayPillsRow}>
            {DAY_LABELS.map((label, idx) => (
              <TouchableOpacity
                key={idx}
                style={[
                  styles.editorDayPill,
                  {
                    backgroundColor: editorDays.includes(idx)
                      ? theme.backgroundDark
                      : theme.backgroundCard,
                  },
                ]}
                onPress={() => {
                  Haptics.selectionAsync();
                  toggleDay(idx);
                }}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.editorDayPillText,
                    {
                      color: editorDays.includes(idx)
                        ? theme.textInverse
                        : theme.textSecondary,
                    },
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.quickDaysRow}>
            <TouchableOpacity
              style={[
                styles.quickDayBtn,
                { backgroundColor: theme.backgroundCard },
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                setEditorDays([...ALL_DAYS]);
              }}
              activeOpacity={0.75}
            >
              <Text
                style={[styles.quickDayBtnText, { color: theme.textSecondary }]}
              >
                {t("reminders.editor.every_day")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.quickDayBtn,
                { backgroundColor: theme.backgroundCard },
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                setEditorDays([...WEEKDAYS]);
              }}
              activeOpacity={0.75}
            >
              <Text
                style={[styles.quickDayBtnText, { color: theme.textSecondary }]}
              >
                {t("reminders.editor.weekdays")}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Count */}
          <Text style={[styles.editorSectionTitle, { color: theme.text }]}>
            {t("reminders.editor.count")}
          </Text>
          <View style={styles.configRow}>
            <TouchableOpacity
              style={[
                styles.stepperBtn,
                { backgroundColor: theme.backgroundCard },
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                setEditorCount((p) => Math.max(1, p - 1));
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.stepperIcon, { color: theme.text }]}>−</Text>
            </TouchableOpacity>
            <Text style={[styles.stepperValue, { color: theme.text }]}>
              {editorCount}x
            </Text>
            <TouchableOpacity
              style={[
                styles.stepperBtn,
                { backgroundColor: theme.backgroundCard },
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                setEditorCount((p) => Math.min(10, p + 1));
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.stepperIcon, { color: theme.text }]}>+</Text>
            </TouchableOpacity>
          </View>

          {/* Time range */}
          <Text style={[styles.editorSectionTitle, { color: theme.text }]}>
            {t("reminders.editor.time_range")}
          </Text>
          {editorCount === 1 ? (
            <TouchableOpacity
              style={styles.timeCardSingle}
              onPress={openFromPicker}
              activeOpacity={0.8}
            >
              <Text style={styles.timeCardLabelCenter}>A LAS</Text>
              <Text style={styles.timeCardValueCenter}>
                {formatHourMin(editorFromH, editorFromM)}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.timeRangeRow}>
              <TouchableOpacity
                style={styles.timeCard}
                onPress={openFromPicker}
                activeOpacity={0.8}
              >
                <Text style={styles.timeCardLabel}>
                  {t("reminders.editor.from")}
                </Text>
                <Text style={styles.timeCardValue}>
                  {formatHourMin(editorFromH, editorFromM)}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.timeCard}
                onPress={openToPicker}
                activeOpacity={0.8}
              >
                <Text style={styles.timeCardLabel}>
                  {t("reminders.editor.to")}
                </Text>
                <Text style={styles.timeCardValue}>
                  {formatHourMin(editorToH, editorToM)}
                </Text>
              </TouchableOpacity>
            </View>
          )}
          {timeError && (
            <Text style={styles.timeError}>
              {t("reminders.editor.time_error")}
            </Text>
          )}
        </ScrollView>

        <TouchableOpacity
          style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            handleSave();
          }}
          disabled={!canSave}
          activeOpacity={0.85}
        >
          <Text style={styles.saveBtnText}>{t("reminders.editor.save")}</Text>
        </TouchableOpacity>
      </BottomSheet>

      {/* ── FROM time picker — fuera del bottom sheet ── */}
      <Modal
        visible={fromPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setFromPickerVisible(false);
          setPendingPickerType(null);
          setTimeout(() => setEditorVisible(true), 200);
        }}
      >
        <TouchableOpacity
          style={styles.pickerOverlay}
          activeOpacity={1}
          onPress={() => {
            setFromPickerVisible(false);
            setPendingPickerType(null);
            setTimeout(() => setEditorVisible(true), 200);
          }}
        >
          <View style={styles.pickerSheet}>
            <View style={styles.pickerHandle} />
            <DateTimePicker
              value={fromPickerDate}
              mode="time"
              display="spinner"
              themeVariant="dark"
              onChange={(_, selected) => {
                if (selected) setFromPickerDate(selected);
              }}
              style={styles.picker}
            />
            <TouchableOpacity
              style={styles.pickerConfirmBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setEditorFromH(fromPickerDate.getHours());
                setEditorFromM(fromPickerDate.getMinutes());
                setFromPickerVisible(false);
                setPendingPickerType(null);
                setTimeout(() => setEditorVisible(true), 200);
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

      {/* ── TO time picker — fuera del bottom sheet ── */}
      <Modal
        visible={toPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setToPickerVisible(false);
          setPendingPickerType(null);
          setTimeout(() => setEditorVisible(true), 200);
        }}
      >
        <TouchableOpacity
          style={styles.pickerOverlay}
          activeOpacity={1}
          onPress={() => {
            setToPickerVisible(false);
            setPendingPickerType(null);
            setTimeout(() => setEditorVisible(true), 200);
          }}
        >
          <View style={styles.pickerSheet}>
            <View style={styles.pickerHandle} />
            <DateTimePicker
              value={toPickerDate}
              mode="time"
              display="spinner"
              themeVariant="dark"
              onChange={(_, selected) => {
                if (selected) setToPickerDate(selected);
              }}
              style={styles.picker}
            />
            <TouchableOpacity
              style={styles.pickerConfirmBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setEditorToH(toPickerDate.getHours());
                setEditorToM(toPickerDate.getMinutes());
                setToPickerVisible(false);
                setPendingPickerType(null);
                setTimeout(() => setEditorVisible(true), 200);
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
  responsiveWrapper: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
  },
  scroll: {
    paddingBottom: 40,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 1,
    color: "#8B5E3C",
    marginHorizontal: 24,
    marginTop: 24,
    marginBottom: 12,
  },
  reminderCard: {
    backgroundColor: "#E8DCC8",
    borderRadius: 14,
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 16,
  },
  trashBtn: {
    position: "absolute",
    top: 14,
    right: 14,
  },
  dayPillsRow: {
    flexDirection: "row",
    gap: 6,
  },
  dayPillDisplay: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: "#D4C5A9",
    alignItems: "center",
    justifyContent: "center",
  },
  dayPillDisplayActive: {
    backgroundColor: "#2D1F0E",
  },
  dayPillDisplayText: {
    fontSize: 11,
    fontWeight: "500",
    color: "#8B5E3C",
  },
  dayPillDisplayTextActive: {
    color: "#F5F0E8",
  },
  reminderBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  reminderTimeText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#2D1F0E",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#D4521C",
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 16,
    minHeight: 44,
    marginTop: 24,
    marginHorizontal: 20,
  },
  addBtnDisabled: {
    backgroundColor: "#C8A882",
  },
  addBtnText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#FFF5EE",
  },
  addBtnTextDisabled: {
    color: "#8B5E3C",
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: "#C8A882",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 8,
  },
  editorScroll: {
    maxHeight: 420,
  },
  editorScrollContent: {
    paddingBottom: 4,
  },
  editorSectionTitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#2D1F0E",
    marginBottom: 10,
    marginTop: 4,
  },
  editorDayPillsRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 8,
  },
  editorDayPill: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#E8DCC8",
    alignItems: "center",
    justifyContent: "center",
  },
  editorDayPillActive: {
    backgroundColor: "#2D1F0E",
  },
  editorDayPillText: {
    fontSize: 11,
    fontWeight: "500",
    color: "#6B5A40",
  },
  editorDayPillTextActive: {
    color: "#F5F0E8",
  },
  quickDaysRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 20,
  },
  quickDayBtn: {
    backgroundColor: "#E8DCC8",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: "center",
  },
  quickDayBtnText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#6B5A40",
  },
  countPillsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 8,
  },
  countPill: {
    width: 48,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#E8DCC8",
    alignItems: "center",
    justifyContent: "center",
  },
  countPillActive: {
    backgroundColor: "#D4521C",
  },
  countPillText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#6B5A40",
  },
  countPillTextActive: {
    color: "#FFFFFF",
  },
  countDescription: {
    fontSize: 12,
    color: "#8B5E3C",
    marginBottom: 20,
  },
  configRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 20,
  },
  stepperBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#E8DCC8",
    alignItems: "center",
    justifyContent: "center",
  },
  stepperIcon: {
    fontSize: 22,
    color: "#2D1F0E",
    fontWeight: "400",
    lineHeight: 26,
  },
  stepperValue: {
    fontSize: 18,
    fontWeight: "600",
    color: "#2D1F0E",
    minWidth: 36,
    textAlign: "center",
  },
  timeRangeRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 8,
  },
  timeCard: {
    flex: 1,
    backgroundColor: "#2D1F0E",
    borderRadius: 12,
    padding: 12,
  },
  timeCardLabel: {
    fontSize: 10,
    fontWeight: "500",
    letterSpacing: 1,
    color: "#8B5E3C",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  timeCardValue: {
    fontSize: 20,
    fontWeight: "500",
    color: "#F5F0E8",
  },
  timeError: {
    fontSize: 12,
    color: "#A32D2D",
    marginTop: 4,
  },
  saveBtn: {
    backgroundColor: "#D4521C",
    borderRadius: 14,
    padding: 18,
    alignItems: "center",
  },
  saveBtnDisabled: {
    backgroundColor: "#C8A882",
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFF5EE",
    letterSpacing: 0.3,
  },
  timeCardSingle: {
    backgroundColor: "#2D1F0E",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
    marginBottom: 8,
  },
  timeCardLabelCenter: {
    fontSize: 10,
    fontWeight: "500",
    letterSpacing: 1,
    color: "#8B5E3C",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  timeCardValueCenter: {
    fontSize: 20,
    fontWeight: "500",
    color: "#F5F0E8",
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
