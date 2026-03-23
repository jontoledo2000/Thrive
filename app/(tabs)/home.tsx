import ShareCard from "@/components/ShareCard";
import { t } from "@/src/i18n";
import {
    requestPermissions,
    scheduleDailyNotification,
} from "@/src/notifications";
import { getQuotesForSport } from "@/src/quotes";
import { Storage } from "@/src/storage";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import * as Sharing from "expo-sharing";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    Animated,
    Dimensions,
    PanResponder,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { captureRef } from "react-native-view-shot";

const { height: screenHeight } = Dimensions.get("window");
const SEG_HEIGHT = 8;
const SEG_GAP = 4;
const SWIPE_THRESHOLD = 50;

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

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function Home() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [quotes, setQuotes] = useState<string[]>(() =>
    getQuotesForSport("running"),
  );
  const quotesRef = useRef(quotes);
  const [streak, setStreak] = useState(0);
  const [sport, setSport] = useState("running");
  const [savedQuotes, setSavedQuotes] = useState<Set<string>>(new Set());
  const [isSharing, setIsSharing] = useState(false);
  const shareCardRef = useRef<View>(null);

  // Load persisted data and compute streak on mount
  useEffect(() => {
    (async () => {
      const [storedStreak, lastOpen, notificationHour] = await Promise.all([
        Storage.getStreak(),
        Storage.getLastOpen(),
        Storage.getNotificationHour(),
      ]);

      const granted = await requestPermissions();
      if (granted && notificationHour) {
        scheduleDailyNotification(notificationHour).catch(() => {});
      }

      const today = new Date().toDateString();
      if (lastOpen === today) {
        setStreak(storedStreak);
      } else if (lastOpen) {
        const last = new Date(lastOpen);
        const diff = Math.round(
          (new Date(today).getTime() - last.getTime()) / 86400000,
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

  // Reload sport, quotes and saved state on every focus
  useFocusEffect(
    useCallback(() => {
      Storage.getSport().then((storedSport) => {
        const s = storedSport ?? "running";
        setSport(s);
        const sportQuotes = getQuotesForSport(s);
        setQuotes(sportQuotes);
        quotesRef.current = sportQuotes;
        activeIndexRef.current = 0;
        setActiveIndex(0);
      });
      Storage.getSavedQuotes().then((saved) => setSavedQuotes(new Set(saved)));
    }, []),
  );

  const handleShare = useCallback(async () => {
    if (!shareCardRef.current || isSharing) return;
    setIsSharing(true);
    try {
      const uri = await captureRef(shareCardRef, {
        format: "png",
        quality: 1,
        result: "tmpfile",
      });
      const available = await Sharing.isAvailableAsync();
      if (available) {
        await Sharing.shareAsync(uri, {
          mimeType: "image/png",
          dialogTitle: t("home.share"),
          UTI: "public.png",
        });
      }
    } catch (e) {
      console.error("Share error:", e);
    } finally {
      setIsSharing(false);
    }
  }, [isSharing]);

  const toggleSave = async () => {
    const current = quotes[activeIndex];
    if (savedQuotes.has(current)) {
      await Storage.removeQuote(current);
      setSavedQuotes((prev) => {
        const next = new Set(prev);
        next.delete(current);
        return next;
      });
    } else {
      await Storage.saveQuote(current);
      setSavedQuotes((prev) => new Set([...prev, current]));
    }
  };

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
    [opacity, translateY],
  );

  const changeToRef = useRef(changeTo);
  useEffect(() => {
    changeToRef.current = changeTo;
  }, [changeTo]);

  const swipePan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, { dy }) => Math.abs(dy) > 8,
      onPanResponderRelease: (_, { dy }) => {
        if (
          dy < -SWIPE_THRESHOLD &&
          activeIndexRef.current < quotesRef.current.length - 1
        ) {
          changeToRef.current(activeIndexRef.current + 1, 1);
        } else if (dy > SWIPE_THRESHOLD && activeIndexRef.current > 0) {
          changeToRef.current(activeIndexRef.current - 1, -1);
        }
      },
    }),
  ).current;

  const isSaved = savedQuotes.has(quotes[activeIndex]);

  return (
    <View style={styles.root}>
      {/* Off-screen card captured for sharing */}
      <View style={styles.offScreen} pointerEvents="none">
        <ShareCard
          ref={shareCardRef}
          quote={quotes[activeIndex]}
          sport={sport}
        />
      </View>

      <View style={styles.bgDark} />
      <View style={styles.bgCream} />

      <SafeAreaView style={styles.safe}>
        {/* Dark zone */}
        <View style={styles.top}>
          <Text style={styles.sportLabel}>
            {t(`onboarding.sport.sports.${sport}`).toUpperCase()}
          </Text>

          <Animated.View
            style={[
              styles.quoteArea,
              { transform: [{ translateY: hintAnim }] },
            ]}
            {...swipePan.panHandlers}
          >
            <Animated.View style={{ opacity, transform: [{ translateY }] }}>
              <Text style={styles.quote}>{quotes[activeIndex]}</Text>
              <View style={styles.line} />
            </Animated.View>
          </Animated.View>

          <VerticalBar total={quotes.length} active={activeIndex} />

          {/* Settings icon — top right */}
          <TouchableOpacity
            style={styles.profileBtn}
            onPress={() => router.push("/settings")}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="person-circle-outline" size={22} color="#D4521C" />
            <View style={styles.profileDivider} />
            <Ionicons name="flame-outline" size={14} color="#D4521C" />
            <Text style={styles.profileStreak}>{streak}</Text>
          </TouchableOpacity>
        </View>

        {/* Cream zone — actions */}
        <View style={styles.bottom}>
          <View style={styles.actionsDock}>
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.actionBtn, isSaved && styles.actionBtnSaved]}
                onPress={toggleSave}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={isSaved ? "bookmark" : "bookmark-outline"}
                  size={20}
                  color={isSaved ? "#F5F0E8" : "#2D1F0E"}
                />
                <Text
                  style={[
                    styles.actionLabel,
                    isSaved && styles.actionLabelSaved,
                  ]}
                >
                  {isSaved ? t("home.saved") : t("home.save")}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionBtn, styles.actionBtnShare]}
                onPress={handleShare}
                disabled={isSharing}
                activeOpacity={0.8}
              >
                <Ionicons name="arrow-redo-outline" size={20} color="#F5F0E8" />
                <Text
                  style={[
                    styles.actionLabel,
                    styles.actionLabelShare,
                    isSharing && styles.actionLabelBusy,
                  ]}
                >
                  {t("home.share")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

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

const styles = StyleSheet.create({
  root: { flex: 1 },
  bgDark: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: screenHeight * 0.66,
    backgroundColor: "#2D1F0E",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  bgCream: {
    position: "absolute",
    top: screenHeight * 0.66,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#F5F0E8",
  },
  safe: { flex: 1 },
  top: {
    height: screenHeight * 0.66,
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
    fontSize: 32,
    fontWeight: "500",
    color: "#F5F0E8",
    lineHeight: 42,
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
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  actionsDock: {
    backgroundColor: "#EDE2D0",
    borderRadius: 22,
    padding: 8,
    shadowColor: "#2D1F0E",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 4,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  offScreen: { position: "absolute", top: -9999, left: 0 },
  settingsBtn: {
    position: "absolute",
    top: 32,
    right: 20,
    backgroundColor: "rgba(245,240,232,0.1)",
    borderWidth: 1,
    borderColor: "rgba(200,168,130,0.25)",
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  profileDivider: {
    width: 1,
    height: 14,
    backgroundColor: "rgba(200,168,130,0.4)",
  },
  profileStreak: {
    fontSize: 12,
    fontWeight: "700",
    color: "#D4521C",
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 16,
    paddingVertical: 16,
    backgroundColor: "#F5F0E8",
  },
  actionBtnSaved: {
    backgroundColor: "#2D1F0E",
  },
  actionBtnShare: {
    backgroundColor: "#D4521C",
  },
  actionLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#2D1F0E",
  },
  actionLabelSaved: {
    color: "#F5F0E8",
  },
  actionLabelShare: {
    color: "#F5F0E8",
  },
  actionLabelBusy: {
    opacity: 0.5,
  },
  bookmarkBtn: {
    position: "absolute",
    bottom: 24,
    right: 44,
  },
});
