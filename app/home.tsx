import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import StreakCalendar from "@/components/StreakCalendar";
import { t } from "@/src/i18n";
import { Storage } from "@/src/storage";
import { requestPermissions, scheduleDailyNotification } from "@/src/notifications";
import { getQuotesForSport } from "@/src/quotes";

const { height: screenHeight } = Dimensions.get("window");
const SEG_HEIGHT = 8;
const SEG_GAP = 4;
const SWIPE_THRESHOLD = 50;

// ─── Flame icon ───────────────────────────────────────────────────────────────

function FlameIcon() {
  return (
    <View style={flame.wrapper}>
      <View style={flame.triangle} />
      <View style={flame.base} />
    </View>
  );
}

// ─── Vertical progress bar ────────────────────────────────────────────────────

function VerticalBar({ total, active }: { total: number; active: number }) {
  return (
    <View style={vbar.container}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={[vbar.seg, i === active ? vbar.segActive : vbar.segInactive]}
        />
      ))}
    </View>
  );
}

// ─── Streak modal ─────────────────────────────────────────────────────────────

function StreakModal({
  visible,
  streak,
  onClose,
}: {
  visible: boolean;
  streak: number;
  onClose: () => void;
}) {
  const sheetPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderRelease: (_, { dy }) => {
        if (dy > 50) onClose();
      },
    })
  ).current;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <TouchableOpacity style={sheet.backdrop} activeOpacity={1} onPress={onClose}>
        <View
          style={sheet.container}
          onStartShouldSetResponder={() => true}
          {...sheetPan.panHandlers}
        >
          <View style={sheet.handle} />
          <Text style={sheet.title}>{t("home.streak_modal.title")}</Text>
          <View style={sheet.streakRow}>
            <FlameIcon />
            <Text style={sheet.streakNumber}>{streak}</Text>
            <Text style={sheet.streakDays}>{t("home.streak_modal.days")}</Text>
          </View>
          <StreakCalendar completedDays={streak} />
          <Text style={sheet.motivational}>
            {t("home.streak_modal.message", { days: streak })}
          </Text>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function Home() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [quotes, setQuotes] = useState<string[]>(() => getQuotesForSport("running"));
  const quotesRef = useRef(quotes);
  const [views, setViews] = useState(0);
  const [todayCount, setTodayCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [sport, setSport] = useState("running");
  const [streakModalVisible, setStreakModalVisible] = useState(false);

  // Load persisted data and compute streak on mount
  useEffect(() => {
    (async () => {
      const [storedSport, storedStreak, storedViews, lastOpen, notificationHour] =
        await Promise.all([
          Storage.getSport(),
          Storage.getStreak(),
          Storage.getTotalViews(),
          Storage.getLastOpen(),
          Storage.getNotificationHour(),
        ]);

      const granted = await requestPermissions();
      if (granted && notificationHour) {
        scheduleDailyNotification(notificationHour).catch(() => {});
      }

      if (storedSport) {
        setSport(storedSport);
        const sportQuotes = getQuotesForSport(storedSport);
        setQuotes(sportQuotes);
        quotesRef.current = sportQuotes;
      }
      setViews(storedViews);

      const today = new Date().toDateString();
      if (lastOpen === today) {
        // Same day — streak unchanged
        setStreak(storedStreak);
      } else if (lastOpen) {
        const last = new Date(lastOpen);
        const diff = Math.round(
          (new Date(today).getTime() - last.getTime()) / 86400000
        );
        const newStreak = diff === 1 ? storedStreak + 1 : 1;
        setStreak(newStreak);
        await Promise.all([
          Storage.setStreak(newStreak),
          Storage.setLastOpen(today),
        ]);
      } else {
        setStreak(storedStreak);
      }
    })();
  }, []);

  // Quote transition animated values
  const opacity = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  // Hint animated value
  const hintAnim = useRef(new Animated.Value(0)).current;

  // Refs to break stale closure in PanResponder
  const activeIndexRef = useRef(0);
  const isAnimating = useRef(false);

  // Hint: nudge upward on mount to signal scrollability
  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.sequence([
        Animated.timing(hintAnim, {
          toValue: -15,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.spring(hintAnim, {
          toValue: 0,
          bounciness: 8,
          useNativeDriver: true,
        }),
      ]).start();
    }, 700);
    return () => clearTimeout(timer);
  }, [hintAnim]);

  // Animate to a new quote index
  const changeTo = useCallback(
    (newIndex: number, direction: 1 | -1) => {
      if (isAnimating.current) return;
      isAnimating.current = true;

      // Exit: fade out + slide in swipe direction
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: direction * -20,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start(() => {
        activeIndexRef.current = newIndex;
        setActiveIndex(newIndex);
        setViews((v) => {
          const next = v + 1;
          Storage.setTotalViews(next);
          return next;
        });
        setTodayCount((t) => t + 1);

        // Reset to entry position then animate in
        translateY.setValue(direction * 20);
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 250,
            useNativeDriver: true,
          }),
          Animated.spring(translateY, {
            toValue: 0,
            bounciness: 6,
            useNativeDriver: true,
          }),
        ]).start(() => {
          isAnimating.current = false;
        });
      });
    },
    [opacity, translateY]
  );

  // Keep a stable ref to changeTo for PanResponder
  const changeToRef = useRef(changeTo);
  useEffect(() => {
    changeToRef.current = changeTo;
  }, [changeTo]);

  // PanResponder for swipe detection — threshold-based, no drag tracking
  const swipePan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, { dy }) => Math.abs(dy) > 8,
      onPanResponderRelease: (_, { dy }) => {
        if (dy < -SWIPE_THRESHOLD && activeIndexRef.current < quotesRef.current.length - 1) {
          changeToRef.current(activeIndexRef.current + 1, 1);
        } else if (dy > SWIPE_THRESHOLD && activeIndexRef.current > 0) {
          changeToRef.current(activeIndexRef.current - 1, -1);
        }
      },
    })
  ).current;

  return (
    <View style={styles.root}>
      <View style={styles.bgDark} />
      <View style={styles.bgCream} />

      <SafeAreaView style={styles.safe}>
        {/* Dark zone — overflow hidden clips everything inside */}
        <View style={styles.top}>
          <Text style={styles.sportLabel}>
            {t(`onboarding.sport.sports.${sport}`).toUpperCase()}
          </Text>

          {/* Gesture + hint area */}
          <Animated.View
            style={[styles.quoteArea, { transform: [{ translateY: hintAnim }] }]}
            {...swipePan.panHandlers}
          >
            {/* Quote + line — animates on each change */}
            <Animated.View style={{ opacity, transform: [{ translateY }] }}>
              <Text style={styles.quote}>{quotes[activeIndex]}</Text>
              <View style={styles.line} />
            </Animated.View>
          </Animated.View>

          {/* Vertical indicator — absolute inside dark zone */}
          <VerticalBar total={quotes.length} active={activeIndex} />
        </View>

        {/* Cream zone */}
        <View style={styles.bottom}>
          <View style={styles.cards}>
            <TouchableOpacity
              style={styles.cardStreak}
              onPress={() => setStreakModalVisible(true)}
              activeOpacity={0.85}
            >
              <Text style={styles.chevron}>›</Text>
              <FlameIcon />
              <Text style={styles.streakNumber}>{streak}</Text>
              <Text style={styles.streakLabel}>{t("home.streak")}</Text>
            </TouchableOpacity>

            <View style={styles.secondaryCol}>
              <View style={styles.cardSecondary}>
                <Text style={styles.secondaryNumber}>{views}</Text>
                <Text style={styles.secondaryLabel}>{t("home.views")}</Text>
              </View>
              <View style={styles.cardSecondary}>
                <Text style={styles.secondaryNumber}>+{todayCount}</Text>
                <Text style={styles.secondaryLabel}>{t("home.today")}</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity activeOpacity={0.6} style={styles.btnShare}>
            <Text style={styles.btnShareText}>{t("home.share")}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <StreakModal
        visible={streakModalVisible}
        streak={streak}
        onClose={() => setStreakModalVisible(false)}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const flame = StyleSheet.create({
  wrapper: { alignItems: "center" },
  triangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 16,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "#D4521C",
  },
  base: {
    width: 14,
    height: 7,
    backgroundColor: "#D4521C",
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  },
});

const vbar = StyleSheet.create({
  container: {
    position: "absolute",
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    gap: SEG_GAP,
  },
  seg: {
    width: 3,
    height: SEG_HEIGHT,
    borderRadius: 2,
  },
  segActive: { backgroundColor: "#D4521C" },
  segInactive: { backgroundColor: "#3A3226" },
});

const sheet = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  container: {
    backgroundColor: "#F5F0E8",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingTop: 12,
    gap: 20,
    minHeight: 320,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: "#C8A882",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 8,
  },
  title: { fontSize: 18, fontWeight: "500", color: "#2D1F0E" },
  streakRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  streakNumber: {
    fontSize: 48,
    fontWeight: "500",
    color: "#2D1F0E",
    lineHeight: 52,
  },
  streakDays: { fontSize: 16, color: "#6B5A40", fontWeight: "400" },
  motivational: {
    fontSize: 14,
    color: "#6B5A40",
    lineHeight: 20,
    marginTop: 16,
  },
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  bgDark: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: screenHeight * 0.55,
    backgroundColor: "#2D1F0E",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  bgCream: {
    position: "absolute",
    top: screenHeight * 0.55,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#F5F0E8",
  },
  safe: { flex: 1 },
  top: {
    height: screenHeight * 0.55,
    paddingTop: 32,
    overflow: "hidden",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  sportLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 2,
    color: "#D4521C",
    marginBottom: 14,
    paddingHorizontal: 24,
  },
  quoteArea: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "center",
  },
  quote: {
    fontSize: 28,
    fontWeight: "500",
    color: "#F5F0E8",
    lineHeight: 36,
  },
  line: {
    width: 32,
    height: 2,
    backgroundColor: "#D4521C",
    marginTop: 16,
  },
  bottom: {
    flex: 1,
    backgroundColor: "#F5F0E8",
    paddingTop: 20,
  },
  cards: {
    flexDirection: "row",
    gap: 10,
    marginHorizontal: 20,
  },
  cardStreak: {
    flex: 1,
    backgroundColor: "#2D1F0E",
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: "center",
    gap: 6,
    borderBottomWidth: 3,
    borderBottomColor: "#D4521C",
  },
  chevron: {
    position: "absolute",
    top: 10,
    right: 14,
    fontSize: 18,
    color: "#8B5E3C",
    fontWeight: "400",
  },
  streakNumber: {
    fontSize: 32,
    fontWeight: "500",
    color: "#F5F0E8",
    lineHeight: 36,
  },
  streakLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    color: "#8B5E3C",
  },
  secondaryCol: { flex: 1, flexDirection: "column", gap: 8 },
  cardSecondary: {
    flex: 1,
    backgroundColor: "#E8DCC8",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  secondaryNumber: { fontSize: 22, fontWeight: "500", color: "#2D1F0E" },
  secondaryLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    color: "#8B5E3C",
  },
  btnShare: { marginTop: 14 },
  btnShareText: { fontSize: 13, color: "#C8A882", textAlign: "center" },
});
