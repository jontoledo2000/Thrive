import { track } from "@/src/analytics";
import { useDeviceType } from "@/src/device";
import { maybeRequestReview } from "@/src/review";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Animated,
    Dimensions,
    Modal,
    PanResponder,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ViewShot from "react-native-view-shot";
import ShareCard from "../../components/ShareCard";
import StreakCalendar from "../../components/StreakCalendar";
import { StreakMilestone, isMilestone } from "../../components/StreakMilestone";
import { TutorialOverlay } from "../../components/TutorialOverlay";
import { t } from "../../src/i18n";
import {
    cancelSessionNotifications,
    scheduleSessionNotifications,
} from "../../src/notifications";
import { FREE_LIMITS } from "../../src/premium";
import { Mode, Quote, getInitialQuotes } from "../../src/quotes";
import { captureAndShare } from "../../src/share";
import { Storage } from "../../src/storage";
import { DEFAULT_THEME_ID, THEMES, ThemeId } from "../../src/theme";
import { useTheme } from "../../src/ThemeContext";
import { usePremium } from "../../src/usePremium";
import { updateWidgetData } from "../../src/widgetData";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const TUTORIAL_STEPS = [
  {
    id: "swipe",
    titleKey: "swipe_title",
    descriptionKey: "swipe_desc",
    arrowDirection: "up" as const,
    arrowPosition: { top: "50%", alignSelf: "center", left: "46%" },
    tooltipPosition: "top" as const,
  },
  {
    id: "train",
    titleKey: "train_title",
    descriptionKey: "train_desc",
    arrowDirection: "up" as const,
    // Arrow + highlight positions are overridden at render time to track the
    // safe-area inset (button top = insets.top + 8). See trainTutorialStep below.
    arrowPosition: { top: 116, right: 48 },
    tooltipPosition: "top" as const,
    highlightPosition: {
      top: 84,
      right: 18,
      width: 112,
      height: 48,
      borderRadius: 24,
    },
  },
  {
    id: "save",
    titleKey: "save_title",
    descriptionKey: "save_desc",
    arrowDirection: "down" as const,
    arrowPosition: { bottom: 246, left: "33%" as any },
    tooltipPosition: "top" as const,
    // Heart is ~42px left of screen center in the two-button row (gap 28, each 56px wide)
    highlightPosition: { offsetFromCenter: -42, bottom: 148, size: 80 },
  },
  {
    id: "profile",
    titleKey: "profile_title",
    descriptionKey: "profile_desc",
    arrowDirection: "down" as const,
    arrowPosition: { bottom: 180, right: 20 },
    tooltipPosition: "top" as const,
    highlightPosition: { bottom: 98, right: 16, size: 72 },
  },
];

function toMidnight(date: Date): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function myQuoteToQuote(text: string, id: string): Quote {
  return {
    id: `myquote_${id}`,
    mode: "calma",
    context: "both",
    text,
    enabled: true,
  };
}

// ─── Local BottomSheet ────────────────────────────────────────────────────────

function BottomSheet({
  visible,
  onClose,
  children,
  maxHeight,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxHeight?: number;
}) {
  const { theme: uiTheme } = useTheme();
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
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 300,
          duration: 130,
          useNativeDriver: true,
        }),
      ]).start(() => setMounted(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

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
            maxHeight ? { height: maxHeight } : undefined,
            {
              backgroundColor: uiTheme.background,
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

// ─── Streak celebration helpers ──────────────────────────────────────────────

function getGreetingKey(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "home.streak_good_morning";
  if (h >= 12 && h < 19) return "home.streak_good_afternoon";
  return "home.streak_good_evening";
}

function SunWidget({ value }: { value: number }) {
  const SIZE = 72;
  const RADIUS = 30;
  const RAY_H = 7;
  const RAY_W = 2.5;
  const angles = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
  return (
    <View style={{ width: SIZE, height: SIZE }}>
      {angles.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const cx = SIZE / 2 + RADIUS * Math.sin(rad) - RAY_W / 2;
        const cy = SIZE / 2 - RADIUS * Math.cos(rad) - RAY_H / 2;
        return (
          <View
            key={deg}
            style={{
              position: "absolute",
              width: RAY_W,
              height: RAY_H,
              backgroundColor: "#D4521C",
              borderRadius: 1.5,
              top: cy,
              left: cx,
              transform: [{ rotate: `${deg}deg` }],
            }}
          />
        );
      })}
      <View
        style={{
          position: "absolute",
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: "#D4521C",
          top: SIZE / 2 - 20,
          left: SIZE / 2 - 20,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text
          style={{
            color: "#FFF5EE",
            fontSize: value > 99 ? 14 : 20,
            fontWeight: "700",
          }}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { theme: uiTheme } = useTheme();
  const { maxWidth } = useDeviceType();
  const { isPremium, refresh: refreshPremium } = usePremium();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [sport, setSport] = useState("running");
  const [streak, setStreak] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [savedQuotes, setSavedQuotes] = useState<Set<string>>(new Set());
  const [isEmpty, setIsEmpty] = useState(false);

  const [showMilestone, setShowMilestone] = useState(false);
  const [milestoneStreak, setMilestoneStreak] = useState(0);

  const [themeId, setThemeId] = useState<ThemeId>(DEFAULT_THEME_ID);
  const [themeSheetVisible, setThemeSheetVisible] = useState(false);

  const [isSessionActive, setIsSessionActive] = useState(false);
  const [sessionSheetVisible, setSessionSheetVisible] = useState(false);
  const [stopSheetVisible, setStopSheetVisible] = useState(false);
  const [selectedInterval, setSelectedInterval] = useState(10);

  const totalViewsRef = useRef(0);
  const isAnimating = useRef(false);
  const isLoadingMore = useRef(false);
  const sportRef = useRef("running");
  const modesRef = useRef<Mode[]>(["impulso"]);
  const sessionStartedAtRef = useRef<number | null>(null);

  const shareCardRef = useRef<ViewShot>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [showShareCard, setShowShareCard] = useState(false);

  const heartScaleAnim = useRef(new Animated.Value(1)).current;

  const opacity = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const borderPulseAnim = useRef(new Animated.Value(0)).current;
  const streakScaleAnim = useRef(new Animated.Value(1)).current;

  const [hintVisible, setHintVisible] = useState(false);
  const hintOpacity = useRef(new Animated.Value(0)).current;
  const hintTranslateY = useRef(new Animated.Value(0)).current;
  const hintLoopRef = useRef<Animated.CompositeAnimation | null>(null);
  const autoHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showHintRef = useRef<() => void>(() => {});

  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);

  useFocusEffect(
    useCallback(() => {
      Storage.getTutorialDone().then((done) => {
        if (!done) {
          setTutorialStep(0);
          setShowTutorial(true);
        }
      });
    }, []),
  );

  async function nextStep() {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (tutorialStep < TUTORIAL_STEPS.length - 1) {
      setTutorialStep((prev) => prev + 1);
    } else {
      await Storage.setTutorialDone();
      setShowTutorial(false);
    }
  }

  const [streakModalVisible, setStreakModalVisible] = useState(false);
  const [streakModalValue, setStreakModalValue] = useState(0);
  const [userName, setUserName] = useState("");
  const streakModalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const showStreakModal = useCallback((newStreak: number) => {
    if (streakModalTimerRef.current) clearTimeout(streakModalTimerRef.current);
    setStreakModalValue(newStreak);
    setStreakModalVisible(true);
    streakModalTimerRef.current = setTimeout(
      () => setStreakModalVisible(false),
      4000,
    );
  }, []);

  // Border pulse animation for active session pill (useNativeDriver:false for color interpolation)
  useEffect(() => {
    if (isSessionActive) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(borderPulseAnim, {
            toValue: 1,
            duration: 750,
            useNativeDriver: false,
          }),
          Animated.timing(borderPulseAnim, {
            toValue: 0,
            duration: 750,
            useNativeDriver: false,
          }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    } else {
      borderPulseAnim.setValue(0);
    }
  }, [isSessionActive, borderPulseAnim]);

  const dismissHint = useCallback(() => {
    if (autoHideTimerRef.current) clearTimeout(autoHideTimerRef.current);
    hintLoopRef.current?.stop();
    Animated.timing(hintOpacity, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setHintVisible(false);
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = setTimeout(
        () => showHintRef.current(),
        5000,
      );
    });
  }, [hintOpacity]);

  const loadMore = useCallback(async () => {
    if (isLoadingMore.current) return;
    isLoadingMore.current = true;
    const more = await getInitialQuotes(sportRef.current, modesRef.current, 20);
    if (more.length > 0) {
      setQuotes((prev) => [...prev, ...more]);
    }
    isLoadingMore.current = false;
  }, []);

  useEffect(() => {
    if (quotes.length > 0 && currentIndex >= quotes.length - 2) {
      loadMore();
    }
  }, [currentIndex, quotes.length, loadMore]);

  useFocusEffect(
    useCallback(() => {
      async function load() {
        const [
          savedSport,
          streakVal,
          saved,
          views,
          savedModes,
          myQuotes,
          sessionActive,
          sessionIntervalVal,
          lastOpen,
          streakMode,
          savedThemeId,
          name,
        ] = await Promise.all([
          Storage.getSport(),
          Storage.getStreak(),
          Storage.getSavedQuotes(),
          Storage.getTotalViews(),
          Storage.getModes(),
          Storage.getMyQuotes(),
          Storage.getSessionActive(),
          Storage.getSessionInterval(),
          Storage.getLastOpen(),
          Storage.getStreakMode(),
          Storage.getTheme(),
          Storage.getName(),
        ]);

        const sportKey = savedSport ?? "running";
        sportRef.current = sportKey;
        modesRef.current = savedModes;

        // ── Streak update for 'open' mode ─────────────────────────────────────
        let currentStreak = streakVal;
        if (streakMode === "open") {
          const todayMidnight = toMidnight(new Date());
          const lastOpenMidnight = lastOpen
            ? toMidnight(new Date(lastOpen))
            : null;
          const diffDays =
            lastOpenMidnight !== null
              ? Math.round(
                  (todayMidnight - lastOpenMidnight) / (1000 * 60 * 60 * 24),
                )
              : null;

          if (diffDays === null || diffDays > 1) {
            // First open ever, or gap of more than one day — reset to 1
            currentStreak = 1;
            await Storage.setStreak(1);
            await Storage.setLastOpen(new Date().toISOString());
          } else if (diffDays === 1) {
            // Consecutive day — increment streak
            currentStreak = streakVal + 1;
            await Storage.setStreak(currentStreak);
            await Storage.setLastOpen(new Date().toISOString());
            setTimeout(() => showStreakModal(currentStreak), 800);
          }
          // diffDays === 0: same day, no change
        }

        setSport(sportKey);
        setStreak(currentStreak);
        const localPremium = await Storage.isPremium();
        track('home_opened', {
          sport: sportKey,
          mode: savedModes[0] ?? 'impulso',
          streak: currentStreak,
          is_premium: localPremium,
        });
        setSavedQuotes(new Set(saved));
        totalViewsRef.current = views;
        setIsSessionActive(sessionActive);
        setSelectedInterval(sessionIntervalVal);
        setThemeId(savedThemeId);
        setUserName(name);

        const bankQuotes = await getInitialQuotes(sportKey, savedModes, 20);
        const myQuoteObjs = myQuotes.map((q) => myQuoteToQuote(q.text, q.id));
        const combined = shuffle([...bankQuotes, ...myQuoteObjs]);

        setCurrentIndex(0);

        if (combined.length === 0) {
          setIsEmpty(true);
          setQuotes([]);
          return;
        }

        setIsEmpty(false);
        setQuotes(combined);
        Storage.addToHistory(combined[0].text);
        updateWidgetData(
          combined[0].text,
          sportKey,
          savedModes[0] ?? "impulso",
        );
        track('home_quote_viewed', {
          sport: sportKey,
          mode: savedModes[0] ?? 'impulso',
          quote_id: combined[0].id,
          context: combined[0].context,
        });
      }
      load();
      refreshPremium();
    }, [refreshPremium]),
  );

  // Pide reseña en la store tras alcanzar el umbral de racha (una sola vez)
  useEffect(() => {
    if (streak >= 3) {
      maybeRequestReview(streak);
    }
  }, [streak]);

  // Celebra milestones de racha (7/30/100/365) una sola vez por milestone
  useEffect(() => {
    async function checkMilestone() {
      const current = await Storage.getStreak();
      const milestoneShown = await AsyncStorage.getItem(
        `milestone_shown_${current}`,
      );
      if (isMilestone(current) && !milestoneShown) {
        await AsyncStorage.setItem(`milestone_shown_${current}`, "true");
        setMilestoneStreak(current);
        setShowMilestone(true);
        track("streak_milestone_reached", { streak: current });
      }
    }
    checkMilestone();
  }, []);

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => showHintRef.current(), 800);
      return () => {
        clearTimeout(timer);
        if (autoHideTimerRef.current) clearTimeout(autoHideTimerRef.current);
        if (inactivityTimerRef.current)
          clearTimeout(inactivityTimerRef.current);
        hintLoopRef.current?.stop();
        setHintVisible(false);
        hintOpacity.setValue(0);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const changeQuote = useCallback(
    (direction: "up" | "down") => {
      if (isAnimating.current || quotes.length === 0) return;
      isAnimating.current = true;

      const outY = direction === "up" ? -20 : 20;
      const inY = direction === "up" ? 20 : -20;

      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: outY,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setCurrentIndex((prev) => {
          const next =
            direction === "up"
              ? (prev + 1) % quotes.length
              : (prev - 1 + quotes.length) % quotes.length;
          totalViewsRef.current += 1;
          Storage.setTotalViews(totalViewsRef.current);
          Storage.addToHistory(quotes[next].text);
          updateWidgetData(
            quotes[next].text,
            sportRef.current,
            modesRef.current[0] ?? "impulso",
          );
          track('home_quote_viewed', {
            sport: sportRef.current,
            mode: modesRef.current[0] ?? 'impulso',
            quote_id: quotes[next].id,
            context: quotes[next].context,
          });
          return next;
        });
        translateY.setValue(inY);
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start(() => {
          isAnimating.current = false;
        });
      });
    },
    [quotes, opacity, translateY, streak],
  );

  const changeQuoteRef = useRef(changeQuote);
  changeQuoteRef.current = changeQuote;
  const dismissHintRef = useRef(dismissHint);
  dismissHintRef.current = dismissHint;

  const showHint = useCallback(() => {
    setHintVisible(true);
    hintOpacity.setValue(1);
    hintTranslateY.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hintTranslateY, {
          toValue: -8,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(hintTranslateY, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    );
    hintLoopRef.current = loop;
    loop.start();
    if (autoHideTimerRef.current) clearTimeout(autoHideTimerRef.current);
    autoHideTimerRef.current = setTimeout(() => dismissHintRef.current(), 3000);
  }, [hintOpacity, hintTranslateY]);
  showHintRef.current = showHint;

  const stablePanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dy) > 10 && Math.abs(gs.dy) > Math.abs(gs.dx),
      onPanResponderRelease: (_, gs) => {
        dismissHintRef.current();
        if (gs.dy < -50) changeQuoteRef.current("up");
        else if (gs.dy > 50) changeQuoteRef.current("down");
      },
    }),
  ).current;

  const handleSave = useCallback(
    async (quote: string) => {
      const isCurrentlySaved = savedQuotes.has(quote);
      Haptics.impactAsync(
        isCurrentlySaved
          ? Haptics.ImpactFeedbackStyle.Light
          : Haptics.ImpactFeedbackStyle.Medium,
      );
      if (
        !isCurrentlySaved &&
        !isPremium &&
        savedQuotes.size >= FREE_LIMITS.maxSavedQuotes
      ) {
        Alert.alert("Thrive Premium", t("premium.locked_saved") as string, [
          { text: t("premium.dismiss") as string, style: "cancel" },
          {
            text: t("premium.cta") as string,
            onPress: () => router.push("/paywall"),
          },
        ]);
        return;
      }
      if (!isCurrentlySaved) {
        Animated.sequence([
          Animated.spring(heartScaleAnim, {
            toValue: 1.5,
            useNativeDriver: true,
            friction: 3,
            tension: 200,
          }),
          Animated.spring(heartScaleAnim, {
            toValue: 1,
            useNativeDriver: true,
            friction: 5,
          }),
        ]).start();
      }
      if (isCurrentlySaved) {
        await Storage.removeQuote(quote);
        setSavedQuotes((prev) => {
          const next = new Set(prev);
          next.delete(quote);
          return next;
        });
      } else {
        await Storage.saveQuote(quote, { sport });
        setSavedQuotes((prev) => new Set(prev).add(quote));
        track('quote_saved', { sport, mode: modesRef.current[0] ?? 'impulso' });
      }
    },
    [savedQuotes, sport, heartScaleAnim, isPremium, router],
  );

  const handleShare = useCallback(
    async (_quote: string) => {
      if (!isPremium) {
        router.push("/paywall");
        return;
      }
      if (isSharing) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setShowShareCard(true);
      // Wait for the card to render before capturing
      await new Promise((resolve) => setTimeout(resolve, 100));
      const shared = await captureAndShare(
        shareCardRef,
        () => setIsSharing(true),
        () => {
          setIsSharing(false);
          setShowShareCard(false);
        },
      );
      if (shared) {
        track('quote_shared', { sport, mode: modesRef.current[0] ?? 'impulso' });
      }
    },
    [isSharing, shareCardRef, isPremium, router, sport],
  );

  const handleStartSession = async () => {
    await Storage.setSessionActive(true);
    await Storage.setSessionInterval(selectedInterval);
    await scheduleSessionNotifications(selectedInterval, sport);
    sessionStartedAtRef.current = Date.now();
    track('train_mode_started', { sport, mode: modesRef.current[0] ?? 'impulso' });
    setIsSessionActive(true);
    setSessionSheetVisible(false);
  };

  const handleStopSession = async () => {
    await cancelSessionNotifications();
    await Storage.setSessionActive(false);
    const startedAt = sessionStartedAtRef.current;
    const durationSeconds = startedAt
      ? Math.round((Date.now() - startedAt) / 1000)
      : 0;
    sessionStartedAtRef.current = null;
    track('train_mode_stopped', { duration_seconds: durationSeconds });
    setIsSessionActive(false);
    setStopSheetVisible(false);

    const streakMode = await Storage.getStreakMode();
    if (streakMode === "session") {
      const newStreak = streak + 1;
      await Storage.setStreak(newStreak);
      setStreak(newStreak);
      showStreakModal(newStreak);
      Animated.sequence([
        Animated.spring(streakScaleAnim, {
          toValue: 1.3,
          friction: 5,
          useNativeDriver: true,
        }),
        Animated.spring(streakScaleAnim, {
          toValue: 1,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  const handleThemeChange = useCallback(
    async (id: ThemeId) => {
      if (id !== "noche" && !isPremium) {
        setThemeSheetVisible(false);
        router.push("/paywall");
        return;
      }
      setThemeId(id);
      setThemeSheetVisible(false);
      await Storage.setTheme(id);
    },
    [isPremium, router],
  );

  const theme = THEMES[themeId];

  const sportLabel = (
    (t(`onboarding.sport.${sport}`) as string) ?? sport
  ).toUpperCase();
  const daysText = t("home.days") as string;

  if (isEmpty) {
    return (
      <View
        style={[
          styles.screen,
          { backgroundColor: theme.bg },
        ]}
      >
        <View style={[styles.responsiveWrapper, styles.emptyContainer, { maxWidth }]}>
          <View style={styles.header}>
            <Text style={styles.sportLabel}>{sportLabel}</Text>
          </View>
          <View style={styles.center}>
            <Text style={styles.emptyIcon}>🏋️</Text>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              {t("home.empty_title") as string}
            </Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              {t("home.empty_subtitle") as string}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push("/saved")}
            style={[
              styles.navBtnLeft,
              { backgroundColor: theme.navBg, borderColor: theme.navBorder },
            ]}
            activeOpacity={0.8}
          >
            <Ionicons name="grid-outline" size={22} color={theme.iconColor} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push("/settings")}
            style={[
              styles.navBtnRight,
              { backgroundColor: theme.navBg, borderColor: theme.navBorder },
            ]}
            activeOpacity={0.8}
          >
            <Ionicons name="person-outline" size={22} color={theme.iconColor} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (quotes.length === 0) return null;

  const currentQuote = quotes[currentIndex];
  const isSaved = savedQuotes.has(currentQuote.text);

  return (
    <View
      style={[styles.screen, { backgroundColor: theme.bg }]}
      {...stablePanResponder.panHandlers}
    >
      <View style={[styles.responsiveWrapper, { maxWidth }]}>
      {/* HEADER — sport + streak (left) | crown + train (right) */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View>
          <Text style={styles.sportLabel}>{sportLabel}</Text>
          <Animated.View
            style={[
              styles.streakRow,
              { transform: [{ scale: streakScaleAnim }] },
            ]}
          >
            <Ionicons name="flame" size={12} color="#D4521C" />
            <Text style={[styles.streakText, { color: theme.textSecondary }]}>
              {streak} {daysText}
            </Text>
          </Animated.View>
        </View>

        {/* Right side: crown (free only) + train */}
        <View style={styles.headerRight}>
          {!isPremium && (
            <TouchableOpacity
              style={styles.crownButton}
              onPress={() => router.push("/paywall")}
              activeOpacity={0.8}
            >
              <Ionicons name="ribbon" size={18} color="#D4521C" />
            </TouchableOpacity>
          )}
          {isSessionActive ? (
            <Animated.View
              style={[
                styles.trainButton,
                {
                  borderColor: borderPulseAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["rgba(212,82,28,0.4)", "rgba(212,82,28,1)"],
                  }),
                },
              ]}
            >
              <TouchableOpacity
                style={styles.trainButtonInner}
                onPress={() => setStopSheetVisible(true)}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="stop-circle-outline"
                  size={18}
                  color="#D4521C"
                />
              </TouchableOpacity>
            </Animated.View>
          ) : (
            <TouchableOpacity
              style={[
                styles.trainButton,
                !isPremium && styles.trainButtonLocked,
              ]}
              onPress={() => {
                if (!isPremium) {
                  router.push("/paywall");
                  return;
                }
                setSessionSheetVisible(true);
              }}
              activeOpacity={0.8}
            >
              {!isPremium ? (
                <View style={styles.trainButtonInner}>
                  <Ionicons name="lock-closed" size={12} color="#6B5A40" />
                  <Text style={styles.trainButtonTextLocked}>
                    {t("session.button_start") as string}
                  </Text>
                </View>
              ) : (
                <Text style={styles.trainButtonText}>
                  {t("session.button_start") as string}
                </Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* CENTER — tap or swipe up to advance */}
      <Pressable
        style={styles.center}
        onPress={() => {
          dismissHintRef.current();
          changeQuote("up");
        }}
      >
        <Animated.Text
          style={[
            styles.quoteText,
            {
              opacity,
              transform: [{ translateY }],
              color: theme.text,
              fontSize: theme.quoteFontSize,
              lineHeight: theme.quoteLineHeight,
              fontWeight: theme.quoteFontWeight,
            },
          ]}
        >
          {currentQuote.text}
        </Animated.Text>
      </Pressable>

      {/* SCROLL HINT */}
      {hintVisible && (
        <Animated.View
          style={[
            styles.scrollHint,
            {
              opacity: hintOpacity,
              transform: [{ translateY: hintTranslateY }],
            },
          ]}
          pointerEvents="none"
        >
          <View style={styles.chevronWrap}>
            <View
              style={[
                styles.chevronLeft,
                { backgroundColor: theme.textSecondary },
              ]}
            />
            <View
              style={[
                styles.chevronRight,
                { backgroundColor: theme.textSecondary },
              ]}
            />
          </View>
          <View style={styles.chevronWrap}>
            <View
              style={[
                styles.chevronLeft,
                { backgroundColor: theme.textSecondary },
              ]}
            />
            <View
              style={[
                styles.chevronRight,
                { backgroundColor: theme.textSecondary },
              ]}
            />
          </View>
          <Text style={[styles.hintText, { color: theme.textSecondary }]}>
            {t("home.hint_swipe") as string}
          </Text>
          <Text style={[styles.hintText, { color: theme.textSecondary }]}>
            {t("home.hint_tap") as string}
          </Text>
        </Animated.View>
      )}

      {/* CENTER ACTIONS */}
      <View style={styles.centerActions}>
        <TouchableOpacity
          onPress={() => handleSave(currentQuote.text)}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.actionBtn}
        >
          <Animated.View style={{ transform: [{ scale: heartScaleAnim }] }}>
            <Ionicons
              name={isSaved ? "heart" : "heart-outline"}
              size={36}
              color="#D4521C"
            />
          </Animated.View>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => handleShare(currentQuote.text)}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.actionBtn}
          disabled={isSharing}
        >
          {isSharing ? (
            <ActivityIndicator size="small" color="#D4521C" />
          ) : (
            <Ionicons name="share-outline" size={36} color="#D4521C" />
          )}
        </TouchableOpacity>
      </View>

      {/* NAV BUTTONS — independently positioned */}
      <TouchableOpacity
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push("/saved");
        }}
        style={[
          styles.navBtnLeft,
          { backgroundColor: theme.navBg, borderColor: theme.navBorder },
        ]}
        activeOpacity={0.8}
      >
        <Ionicons name="grid-outline" size={22} color={theme.iconColor} />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push("/settings");
        }}
        style={[
          styles.navBtnRight,
          { backgroundColor: theme.navBg, borderColor: theme.navBorder },
        ]}
        activeOpacity={0.8}
      >
        <Ionicons name="person-outline" size={22} color={theme.iconColor} />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setThemeSheetVisible(true);
        }}
        style={[
          styles.navBtnRightBottom,
          { backgroundColor: theme.navBg, borderColor: theme.navBorder },
        ]}
        activeOpacity={0.8}
      >
        <Ionicons name="brush-outline" size={22} color={theme.iconColor} />
      </TouchableOpacity>

      {/* FIRST-TIME TUTORIAL — inside wrapper so its absolute positions match the centered iPad layout */}
      {showTutorial && (
        <TutorialOverlay
          step={(() => {
            const s = TUTORIAL_STEPS[tutorialStep];
            // The train button lives in the header at top = insets.top + 8 with
            // height ≈ 44. Track that inset so the highlight wraps the button
            // instead of landing below it.
            if (s.id === "train") {
              const buttonTop = insets.top + 8;
              return {
                ...s,
                arrowPosition: { top: buttonTop + 52, right: 48 },
                highlightPosition: {
                  ...s.highlightPosition,
                  top: buttonTop - 4,
                },
              };
            }
            return s;
          })()}
          stepIndex={tutorialStep}
          totalSteps={TUTORIAL_STEPS.length}
          onNext={nextStep}
          onSkip={async () => {
            await Storage.setTutorialDone();
            setShowTutorial(false);
          }}
        />
      )}
      </View>

      {/* SESSION START SHEET */}
      <BottomSheet
        visible={sessionSheetVisible}
        onClose={() => setSessionSheetVisible(false)}
      >
        <View
          style={[styles.sheetHandle, { backgroundColor: uiTheme.border }]}
        />
        <Text style={[styles.sheetTitle, { color: uiTheme.text }]}>
          {t("session.title_start") as string}
        </Text>
        <Text style={[styles.sheetSubtitle, { color: uiTheme.textSecondary }]}>
          {t("session.subtitle", { interval: selectedInterval }) as string}
        </Text>
        <View style={styles.intervalRow}>
          {[5, 10, 15].map((min) => (
            <TouchableOpacity
              key={min}
              style={[
                styles.intervalPill,
                {
                  backgroundColor:
                    selectedInterval === min
                      ? undefined
                      : uiTheme.backgroundCard,
                },
                selectedInterval === min && styles.intervalPillActive,
              ]}
              onPress={() => setSelectedInterval(min)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.intervalPillText,
                  {
                    color:
                      selectedInterval === min
                        ? "#FFFFFF"
                        : uiTheme.textSecondary,
                  },
                ]}
              >
                {min} min
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={handleStartSession}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryBtnText}>
            {t("session.start") as string}
          </Text>
        </TouchableOpacity>
      </BottomSheet>

      {/* STREAK CELEBRATION MODAL */}
      <Modal
        visible={streakModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setStreakModalVisible(false)}
      >
        <Pressable
          style={[
            styles.streakModalOverlay,
            { backgroundColor: uiTheme.background },
          ]}
          onPress={() => setStreakModalVisible(false)}
        >
          <View style={styles.streakModalContent}>
            <Text style={[styles.streakModalGreeting, { color: uiTheme.text }]}>
              {t(getGreetingKey()) as string}
              {userName ? `, ${userName}` : ""}
            </Text>
            <Text
              style={[
                styles.streakModalSubtitle,
                { color: uiTheme.textSecondary },
              ]}
            >
              {t("home.streak_subtitle") as string}
            </Text>
            <View
              style={[
                styles.streakModalCard,
                { backgroundColor: uiTheme.backgroundCard },
              ]}
            >
              <SunWidget value={streakModalValue} />
              <View style={styles.streakModalCalendarWrap}>
                <StreakCalendar completedDays={streakModalValue} light />
              </View>
            </View>
            <TouchableOpacity
              style={styles.streakModalBtn}
              onPress={() => setStreakModalVisible(false)}
              activeOpacity={0.85}
            >
              <Text style={styles.streakModalBtnText}>
                {t("home.streak_continue") as string}
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* STREAK MILESTONE CELEBRATION */}
      <StreakMilestone
        streak={milestoneStreak}
        visible={showMilestone}
        onClose={() => setShowMilestone(false)}
        theme={uiTheme}
      />

      {/* SHARE CARD — rendered off-screen for capture */}
      {showShareCard && (
        <View style={styles.offScreen} pointerEvents="none">
          <ShareCard
            ref={shareCardRef}
            quote={currentQuote.text}
            sport={sport}
          />
        </View>
      )}

      {/* SESSION STOP SHEET */}
      <BottomSheet
        visible={stopSheetVisible}
        onClose={() => setStopSheetVisible(false)}
      >
        <View
          style={[styles.sheetHandle, { backgroundColor: uiTheme.border }]}
        />
        <Text style={[styles.sheetTitle, { color: uiTheme.text }]}>
          {t("session.title_stop") as string}
        </Text>
        <Text style={[styles.sheetSubtitle, { color: uiTheme.textSecondary }]}>
          {t("session.well_done") as string}
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={handleStopSession}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryBtnText}>
            {t("session.stop") as string}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.secondaryBtn, { borderColor: uiTheme.border }]}
          onPress={() => setStopSheetVisible(false)}
          activeOpacity={0.8}
        >
          <Text style={[styles.secondaryBtnText, { color: uiTheme.textMuted }]}>
            {t("session.continue") as string}
          </Text>
        </TouchableOpacity>
      </BottomSheet>

      {/* THEME PICKER SHEET */}
      <BottomSheet
        visible={themeSheetVisible}
        onClose={() => setThemeSheetVisible(false)}
        maxHeight={SCREEN_HEIGHT * 0.88}
      >
        <View
          style={[styles.sheetHandle, { backgroundColor: uiTheme.border }]}
        />
        <Text style={[styles.sheetTitle, { color: uiTheme.text }]}>
          {t("themes.title") as string}
        </Text>
        <ScrollView
          horizontal={false}
          showsVerticalScrollIndicator={false}
          style={styles.themeScrollView}
          contentContainerStyle={styles.themeGrid}
        >
          {(Object.keys(THEMES) as ThemeId[]).map((id) => {
            const themeColors = THEMES[id];
            const isActive = themeId === id;
            const isLocked = id !== "noche" && !isPremium;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => handleThemeChange(id)}
                style={[
                  styles.themeCard,
                  { backgroundColor: themeColors.bg },
                  isActive && styles.themeCardActive,
                ]}
                activeOpacity={0.85}
              >
                {isActive && (
                  <View style={styles.themeCardCheck}>
                    <Ionicons name="checkmark" size={14} color="#FFF5EE" />
                  </View>
                )}
                {isLocked && !isActive && (
                  <View style={styles.themeCardCheck}>
                    <Ionicons name="lock-closed" size={12} color="#FFF5EE" />
                  </View>
                )}
                <Text
                  style={[
                    styles.themeCardAa,
                    {
                      color: themeColors.text,
                      fontWeight: themeColors.quoteFontWeight,
                    },
                  ]}
                >
                  Aa
                </Text>
                <Text
                  style={[
                    styles.themeCardName,
                    { color: themeColors.textSecondary },
                  ]}
                >
                  {t(`themes.${id}`) as string}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </BottomSheet>
    </View>
  );
}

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
  screen: {
    flex: 1,
    backgroundColor: "#1C1510",
  },
  responsiveWrapper: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
  },
  emptyContainer: {
    justifyContent: "space-between",
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 10,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sportLabel: {
    fontSize: 11,
    letterSpacing: 2,
    color: "#D4521C",
    textTransform: "uppercase",
    fontWeight: "600",
  },
  streakRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 4,
  },
  streakText: {
    fontSize: 12,
    color: "#8B5E3C",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingBottom: 80,
  },
  quoteText: {
    fontSize: 28,
    fontWeight: "500",
    color: "#F5F0E8",
    lineHeight: 38,
  },
  emptyIcon: {
    fontSize: 48,
    textAlign: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "500",
    color: "#F5F0E8",
    textAlign: "center",
    marginBottom: 12,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#8B5E3C",
    textAlign: "center",
    lineHeight: 22,
  },
  scrollHint: {
    position: "absolute",
    alignSelf: "center",
    alignItems: "center",
    bottom: 200,
    left: 0,
    right: 0,
  },
  chevronWrap: {
    flexDirection: "row",
    marginBottom: 4,
  },
  chevronLeft: {
    width: 12,
    height: 2,
    backgroundColor: "#8B5E3C",
    borderRadius: 1,
    transform: [{ rotate: "-45deg" }],
    marginRight: 2,
  },
  chevronRight: {
    width: 12,
    height: 2,
    backgroundColor: "#8B5E3C",
    borderRadius: 1,
    transform: [{ rotate: "45deg" }],
  },
  hintText: {
    fontSize: 11,
    color: "#8B5E3C",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: 6,
  },
  navBtnLeft: {
    position: "absolute",
    bottom: 36,
    left: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#2D1F0E",
    borderWidth: 1,
    borderColor: "#3A3226",
    alignItems: "center",
    justifyContent: "center",
  },
  navBtnRight: {
    position: "absolute",
    bottom: 106,
    right: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#2D1F0E",
    borderWidth: 1,
    borderColor: "#3A3226",
    alignItems: "center",
    justifyContent: "center",
  },
  navBtnCenter: {
    position: "absolute",
    bottom: 106,
    right: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#2D1F0E",
    borderWidth: 1,
    borderColor: "#3A3226",
    alignItems: "center",
    justifyContent: "center",
  },
  navBtnRightBottom: {
    position: "absolute",
    bottom: 36,
    right: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#2D1F0E",
    borderWidth: 1,
    borderColor: "#3A3226",
    alignItems: "center",
    justifyContent: "center",
  },
  centerActions: {
    position: "absolute",
    bottom: 160,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 28,
  },
  actionBtn: {
    padding: 10,
  },
  streakModalOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  streakModalContent: {
    width: "100%",
    alignItems: "center",
    gap: 12,
  },
  streakModalGreeting: {
    fontSize: 28,
    fontWeight: "700",
    textAlign: "center",
  },
  streakModalSubtitle: {
    fontSize: 15,
    textAlign: "center",
    marginBottom: 8,
  },
  streakModalCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 16,
    gap: 12,
    width: "100%",
    overflow: "hidden",
  },
  streakModalCalendarWrap: {
    flex: 1,
    overflow: "hidden",
  },
  streakModalBtn: {
    marginTop: 16,
    backgroundColor: "#D4521C",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 48,
  },
  streakModalBtnText: {
    color: "#FFF5EE",
    fontSize: 16,
    fontWeight: "600",
  },
  offScreen: {
    position: "absolute",
    left: -9999,
    top: 0,
  },
  circleBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#2D1F0E",
    borderWidth: 1,
    borderColor: "#3A3226",
    alignItems: "center",
    justifyContent: "center",
  },
  // Top right buttons
  topRightButtons: {
    display: "none",
  },
  crownButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(45, 31, 14, 0.85)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 0.5,
    borderColor: "#D4521C",
  },
  trainButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    minHeight: 44,
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: "rgba(45, 31, 14, 0.85)",
    borderWidth: 0.5,
    borderColor: "#D4521C",
  },
  trainButtonLocked: {
    borderColor: "#3A3226",
  },
  trainButtonInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  trainButtonText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#D4521C",
  },
  trainButtonTextLocked: {
    fontSize: 15,
    fontWeight: "500",
    color: "#6B5A40",
  },
  // Bottom sheet elements
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 8,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "500",
  },
  sheetSubtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  intervalRow: {
    flexDirection: "row",
    gap: 8,
  },
  intervalPill: {
    flex: 1,
    borderRadius: 12,
    padding: 14,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  intervalPillActive: {
    backgroundColor: "#D4521C",
  },
  intervalPillText: {
    fontSize: 14,
    fontWeight: "500",
  },
  intervalPillTextActive: {
    color: "#FFFFFF",
  },
  primaryBtn: {
    backgroundColor: "#D4521C",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  primaryBtnText: {
    color: "#FFF5EE",
    fontWeight: "600",
    fontSize: 16,
  },
  secondaryBtn: {
    backgroundColor: "transparent",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontWeight: "500",
    fontSize: 16,
  },
  themeScrollView: {
    flex: 1,
  },
  themeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    paddingBottom: 8,
  },
  themeCard: {
    width: (SCREEN_WIDTH - 48 - 24 - 12) / 2,
    height: 150,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    overflow: "hidden",
  },
  themeCardActive: {
    borderColor: "#D4521C",
  },
  themeCardCheck: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#D4521C",
    alignItems: "center",
    justifyContent: "center",
  },
  themeCardAa: {
    fontSize: 42,
    lineHeight: 50,
  },
  themeCardName: {
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    fontWeight: "500",
  },
});
