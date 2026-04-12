import { ScreenHeader } from "@/components/ScreenHeader";
import StreakCalendar from "@/components/StreakCalendar";
import i18n, { t } from "@/src/i18n";
import { scheduleReminders } from "@/src/notifications";
import { OnboardingSession } from "@/src/onboardingSession";
import { FREE_LIMITS } from "@/src/premium";
import { enforceFreeLimit } from "@/src/premiumGuard";
import { Mode } from "@/src/quotes";
import { Storage } from "@/src/storage";
import { useTheme } from "@/src/ThemeContext";
import { usePremium } from "@/src/usePremium";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    Dimensions,
    Keyboard,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width: screenWidth } = Dimensions.get("window");
const CARD_WIDTH = (screenWidth - 52) / 2;

const SPORT_KEYS = [
  "running",
  "gym",
  "yoga",
  "cycling",
  "pilates",
  "crossfit",
] as const;
type SportKey = (typeof SPORT_KEYS)[number];

const MODE_KEYS: Mode[] = ["calma", "impulso", "humor", "militar"];

const LANG_KEYS = ["es", "en"] as const;
type LangKey = (typeof LANG_KEYS)[number];

type ColorScheme = "light" | "dark" | "system";

const SPORT_ICONS: Record<SportKey, keyof typeof Ionicons.glyphMap> = {
  running: "walk-outline",
  gym: "barbell-outline",
  yoga: "body-outline",
  cycling: "bicycle-outline",
  pilates: "fitness-outline",
  crossfit: "flash-outline",
};

const MODES_META: Record<Mode, { labelKey: string; descKey: string }> = {
  calma: { labelKey: "modes.calma", descKey: "modes.desc_calma" },
  impulso: { labelKey: "modes.impulso", descKey: "modes.desc_impulso" },
  humor: { labelKey: "modes.humor", descKey: "modes.desc_humor" },
  militar: { labelKey: "modes.militar", descKey: "modes.desc_militar" },
};

const THEMES_META: {
  id: ColorScheme;
  labelKey: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: "light", labelKey: "profile.theme_light", icon: "sunny-outline" },
  { id: "dark", labelKey: "profile.theme_dark", icon: "moon-outline" },
  {
    id: "system",
    labelKey: "profile.theme_system",
    icon: "phone-portrait-outline",
  },
];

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
      <KeyboardAvoidingView
        style={sheet.root}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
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
      </KeyboardAvoidingView>
    </Modal>
  );
}

function SheetOption({
  title,
  description,
  selected,
  locked = false,
  onPress,
}: {
  title: string;
  description: string;
  selected: boolean;
  locked?: boolean;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      style={[
        styles.sheetOption,
        {
          backgroundColor: selected
            ? theme.backgroundDark
            : theme.backgroundCard,
        },
      ]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      activeOpacity={0.8}
    >
      <View style={styles.sheetOptionRow}>
        <Text
          style={[
            styles.sheetOptionTitle,
            selected && styles.sheetOptionTitleSelected,
            locked && { color: theme.textMuted },
          ]}
        >
          {title}
        </Text>
        {locked ? (
          <Ionicons
            name="lock-closed-outline"
            size={16}
            color={theme.textMuted}
          />
        ) : (
          <View
            style={[
              styles.sheetOptionCircle,
              selected && styles.sheetOptionCircleSelected,
            ]}
          />
        )}
      </View>
      <Text
        style={[
          styles.sheetOptionDesc,
          selected && styles.sheetOptionDescSelected,
          locked && { color: theme.textMuted },
        ]}
      >
        {description}
      </Text>
    </TouchableOpacity>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function Settings() {
  const { theme, themeMode, setThemeMode } = useTheme();
  const { isPremium, refresh: refreshPremium } = usePremium();
  const [sport, setSport] = useState<SportKey>("running");
  const [modes, setModes] = useState<Mode[]>(["impulso"]);
  const [streak, setStreak] = useState(0);
  const [userName, setUserName] = useState("");
  const [language, setLanguage] = useState<LangKey>("es");

  const [sportSheetVisible, setSportSheetVisible] = useState(false);
  const [modeSheetVisible, setModeSheetVisible] = useState(false);
  const [nameSheetVisible, setNameSheetVisible] = useState(false);
  const [themeSheetVisible, setThemeSheetVisible] = useState(false);
  const [langSheetVisible, setLangSheetVisible] = useState(false);

  const [nameInput, setNameInput] = useState("");

  const modeShakeAnims = useRef(
    Object.fromEntries(
      MODE_KEYS.map((k) => [k, new Animated.Value(0)]),
    ) as Record<Mode, Animated.Value>,
  ).current;

  function triggerShake(anim: Animated.Value) {
    Animated.sequence([
      Animated.timing(anim, {
        toValue: 6,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(anim, {
        toValue: -6,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(anim, {
        toValue: 4,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(anim, {
        toValue: -4,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(anim, {
        toValue: 0,
        duration: 50,
        useNativeDriver: true,
      }),
    ]).start();
  }

  useEffect(() => {
    (async () => {
      const [storedSport, storedStreak, storedModes, storedName, storedLang] =
        await Promise.all([
          Storage.getSport(),
          Storage.getStreak(),
          Storage.getModes(),
          Storage.getName(),
          Storage.getLanguage(),
        ]);
      if (storedSport) setSport(storedSport as SportKey);
      setModes(storedModes);
      setStreak(storedStreak);
      setUserName(storedName ?? "");
      setNameInput(storedName ?? "");
      setLanguage(((storedLang ?? i18n.locale) as LangKey) ?? "es");
    })();
  }, []);

  const handleSelectSport = async (key: SportKey) => {
    if (!isPremium && !FREE_LIMITS.sports.includes(key)) {
      setSportSheetVisible(false);
      router.push("/paywall");
      return;
    }
    await Storage.setSport(key);
    setSport(key);
    const reminders = await Storage.getReminders();
    const active = reminders.filter((r) => r.enabled);
    if (active.length > 0) await scheduleReminders(active, key);
    setSportSheetVisible(false);
  };

  const handleToggleMode = (key: Mode) => {
    if (!isPremium && !FREE_LIMITS.modes.includes(key)) {
      setModeSheetVisible(false);
      router.push("/paywall");
      return;
    }
    setModes((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) {
          triggerShake(modeShakeAnims[key]);
          return prev;
        }
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
  };

  const handleCloseModeSheet = async () => {
    await Storage.setModes(modes);
    setModeSheetVisible(false);
  };

  const handleSaveName = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    await Storage.setName(trimmed);
    setUserName(trimmed);
    Keyboard.dismiss();
    setNameSheetVisible(false);
  };

  const handleSelectColorScheme = async (id: ColorScheme) => {
    if (!isPremium) {
      setThemeSheetVisible(false);
      router.push("/paywall");
      return;
    }
    await setThemeMode(id);
    setThemeSheetVisible(false);
  };

  const handleSelectLanguage = async (key: LangKey) => {
    await Storage.setLanguage(key);
    setLanguage(key);
    i18n.locale = key;
    setLangSheetVisible(false);
  };

  // Computed labels
  const sportLabel = t(`onboarding.sport.${sport}`) as string;
  const modesLabel = modes.map((k) => t(`modes.${k}`) as string).join(" · ");
  const themeLabel = isPremium
    ? (t(`profile.theme_${themeMode}`) as string)
    : (t("profile.theme_light") as string);
  const langLabel = t(`settings.languages.${language}`) as string;

  const CONFIG_ITEMS = [
    {
      icon: "person-outline" as const,
      labelKey: "profile.name",
      value: userName,
      locked: false,
      onPress: () => {
        setNameInput(userName);
        setNameSheetVisible(true);
      },
    },
    {
      icon: "barbell-outline" as const,
      labelKey: "profile.sport",
      value: sportLabel,
      locked: false,
      onPress: () => setSportSheetVisible(true),
    },
    {
      icon: "flash-outline" as const,
      labelKey: "profile.mode",
      value: modesLabel,
      locked: false,
      onPress: () => setModeSheetVisible(true),
    },
    {
      icon: "contrast-outline" as const,
      labelKey: "profile.theme",
      value: themeLabel,
      locked: !isPremium,
      onPress: () => {
        if (!isPremium) {
          router.push("/paywall");
          return;
        }
        setThemeSheetVisible(true);
      },
    },
    {
      icon: "language-outline" as const,
      labelKey: "profile.language",
      value: langLabel,
      locked: false,
      onPress: () => setLangSheetVisible(true),
    },
  ];

  const QUICK_ACTIONS = [
    {
      icon: "apps-outline" as const,
      labelKey: "profile.icon_app",
      onPress: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (isPremium) {
          router.push("/icon-selector");
        } else {
          router.push("/paywall");
        }
      },
    },
    {
      icon: "notifications-outline" as const,
      labelKey: "settings.reminders",
      route: "/reminders",
    },
    {
      icon: "grid-outline" as const,
      labelKey: "profile.widgets",
      onPress: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push("/widget-info");
      },
    },
    {
      icon: "watch-outline" as const,
      labelKey: "profile.apple_watch",
      badge: true,
    },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t("settings.profile")}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Tu racha */}
        <View
          style={[styles.streakCard, { backgroundColor: theme.backgroundDark }]}
        >
          <View style={styles.streakTopRow}>
            <Ionicons name="flame" size={36} color="#D4521C" />
            <Text style={styles.streakNum}>{streak}</Text>
            <Text style={styles.streakDaysLabel}>
              {t("home.streak_modal.days")}
            </Text>
          </View>
          <Text style={[styles.streakTitle, { color: theme.textMuted }]}>
            {t("home.streak_modal.title")}
          </Text>
          <View
            style={[styles.streakSeparator, { backgroundColor: theme.border }]}
          />
          <StreakCalendar completedDays={streak} />
        </View>

        {/* Acciones rápidas */}
        <Text style={[styles.sectionHeader, { color: theme.textMuted }]}>
          {(t("profile.quick_actions") as string).toUpperCase()}
        </Text>
        <View style={styles.quickGrid}>
          {QUICK_ACTIONS.map((item) => {
            const hasRoute = "route" in item;
            const hasOnPress = "onPress" in item;
            return (
              <TouchableOpacity
                key={item.labelKey}
                style={[
                  styles.quickCard,
                  { width: CARD_WIDTH, backgroundColor: theme.backgroundCard },
                ]}
                onPress={
                  hasOnPress
                    ? (item as { onPress: () => void }).onPress
                    : hasRoute
                      ? () => {
                          Haptics.impactAsync(
                            Haptics.ImpactFeedbackStyle.Light,
                          );
                          if (item.labelKey === "saved.title") {
                            router.push({
                              pathname: "/(tabs)/saved" as any,
                              params: { from: "settings" },
                            });
                          } else {
                            router.push(
                              (item as { route: string }).route as string,
                            );
                          }
                        }
                      : undefined
                }
                disabled={!hasRoute && !hasOnPress}
                activeOpacity={hasRoute || hasOnPress ? 0.8 : 1}
              >
                <Ionicons name={item.icon} size={22} color="#D4521C" />
                <View>
                  <Text style={[styles.quickCardLabel, { color: theme.text }]}>
                    {t(item.labelKey) as string}
                  </Text>
                  {"badge" in item && item.badge && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {t("saved.coming_soon") as string}
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Configuración */}
        <Text style={[styles.sectionHeader, { color: theme.textMuted }]}>
          {(t("profile.configuration") as string).toUpperCase()}
        </Text>
        <View style={[styles.card, { backgroundColor: theme.backgroundCard }]}>
          {CONFIG_ITEMS.map((item, idx) => (
            <View key={item.labelKey}>
              <TouchableOpacity
                style={styles.configItem}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  item.onPress();
                }}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={item.icon}
                  size={18}
                  color={theme.textMuted}
                  style={styles.configIcon}
                />
                <Text style={[styles.configLabel, { color: theme.text }]}>
                  {t(item.labelKey) as string}
                </Text>
                <Text
                  style={[styles.configValue, { color: theme.textMuted }]}
                  numberOfLines={1}
                >
                  {item.value}
                </Text>
                {"locked" in item && item.locked && (
                  <View style={styles.premiumBadge}>
                    <Text style={styles.premiumBadgeText}>Premium</Text>
                  </View>
                )}
                <Text
                  style={[styles.configChevron, { color: theme.textMuted }]}
                >
                  ›
                </Text>
              </TouchableOpacity>
              {idx < CONFIG_ITEMS.length - 1 && (
                <View
                  style={[
                    styles.separator,
                    { backgroundColor: theme.separator },
                  ]}
                />
              )}
            </View>
          ))}
        </View>

        {/* Legal */}
        <Text style={[styles.sectionHeader, { color: theme.textMuted }]}>
          {(t("profile.legal") as string).toUpperCase()}
        </Text>
        <View style={[styles.card, { backgroundColor: theme.backgroundCard }]}>
          <TouchableOpacity
            style={styles.configItem}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              Linking.openURL(
                "https://project-tr21h.vercel.app/privacy-en.html",
              );
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.configLabel, { color: theme.text }]}>
              {t("profile.privacy") as string}
            </Text>
            <Text style={[styles.configChevron, { color: theme.textMuted }]}>
              ›
            </Text>
          </TouchableOpacity>
          <View
            style={[styles.separator, { backgroundColor: theme.separator }]}
          />
          <TouchableOpacity
            style={styles.configItem}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              Linking.openURL("https://project-tr21h.vercel.app/terms-en.html");
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.configLabel, { color: theme.text }]}>
              {t("profile.terms") as string}
            </Text>
            <Text style={[styles.configChevron, { color: theme.textMuted }]}>
              ›
            </Text>
          </TouchableOpacity>
          <View
            style={[styles.separator, { backgroundColor: theme.separator }]}
          />
          <TouchableOpacity
            style={styles.configItem}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/feedback");
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.configLabel, { color: theme.text }]}>
              {t("feedback.title") as string}
            </Text>
            <Text style={[styles.configChevron, { color: theme.textMuted }]}>
              ›
            </Text>
          </TouchableOpacity>
          <View
            style={[styles.separator, { backgroundColor: theme.separator }]}
          />
          <TouchableOpacity
            style={styles.configItem}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              Linking.openURL(
                "https://apps.apple.com/app/thrive-sport/id0000000000",
              );
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.configLabel, { color: theme.text }]}>
              {t("profile.rate") as string}
            </Text>
            <Text style={[styles.configChevron, { color: theme.textMuted }]}>
              ›
            </Text>
          </TouchableOpacity>
          <View
            style={[styles.separator, { backgroundColor: theme.separator }]}
          />
          <View style={styles.configItem}>
            <Text style={[styles.configLabel, { color: theme.text }]}>
              {t("profile.version") as string}
            </Text>
            <Text style={[styles.configValue, { color: theme.textMuted }]}>
              1.0.0
            </Text>
          </View>
        </View>

        {__DEV__ && (
          <View style={{ marginHorizontal: 20, marginTop: 24, gap: 10 }}>
            <Text
              style={{
                fontSize: 11,
                color: theme.textMuted,
                letterSpacing: 1,
                textTransform: "uppercase",
                marginBottom: 4,
              }}
            >
              Debug
            </Text>
            <TouchableOpacity
              style={{
                backgroundColor: "#A32D2D",
                borderRadius: 12,
                padding: 14,
                alignItems: "center",
              }}
              onPress={async () => {
                await Storage.setPremium(false);
                await enforceFreeLimit();
                await refreshPremium();
                Alert.alert(
                  "Debug",
                  "Premium desactivado y límites aplicados.",
                );
              }}
            >
              <Text style={{ color: "#FFF", fontSize: 13, fontWeight: "500" }}>
                Desactivar premium (debug)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{
                backgroundColor: "#1A5C2D",
                borderRadius: 12,
                padding: 14,
                alignItems: "center",
              }}
              onPress={async () => {
                await Storage.setPremium(true);
                await refreshPremium();
                Alert.alert("Debug", "Premium activado.");
              }}
            >
              <Text style={{ color: "#FFF", fontSize: 13, fontWeight: "500" }}>
                Activar premium (debug)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{
                backgroundColor: "#A32D2D",
                borderRadius: 12,
                padding: 14,
                alignItems: "center",
                borderWidth: 1,
                borderColor: "#A32D2D",
              }}
              onPress={async () => {
                await AsyncStorage.clear();
                router.replace("/");
              }}
            >
              <Text style={{ color: "#FFF", fontSize: 13, fontWeight: "500" }}>
                Reset app completo (debug)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{
                backgroundColor: "#2D1F0E",
                borderRadius: 12,
                padding: 14,
                alignItems: "center",
                borderWidth: 1,
                borderColor: "#8B5E3C",
              }}
              onPress={async () => {
                await AsyncStorage.removeItem("onboarding_done");
                await OnboardingSession.clear();
                router.replace("/onboarding/00-splash");
              }}
            >
              <Text
                style={{ color: "#F5F0E8", fontSize: 13, fontWeight: "500" }}
              >
                Ver onboarding (debug)
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {__DEV__ && (
          <TouchableOpacity
            onPress={async () => {
              await AsyncStorage.removeItem("tutorial_done");
              Alert.alert("Debug", "Tutorial reseteado.");
            }}
            style={styles.debugBtn}
          >
            <Text style={styles.debugBtnText}>Reset tutorial (debug)</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Name sheet */}
      <BottomSheet
        visible={nameSheetVisible}
        onClose={() => setNameSheetVisible(false)}
      >
        <View style={[styles.handle, { backgroundColor: theme.border }]} />
        <Text style={[styles.sheetTitle, { color: theme.text }]}>
          {t("profile.name") as string}
        </Text>
        <TextInput
          style={[
            styles.nameInput,
            { backgroundColor: theme.backgroundCard, color: theme.text },
          ]}
          value={nameInput}
          onChangeText={setNameInput}
          placeholder={t("onboarding.name.placeholder") as string}
          placeholderTextColor={theme.textMuted}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={handleSaveName}
        />
        <TouchableOpacity
          style={styles.confirmBtn}
          onPress={handleSaveName}
          activeOpacity={0.9}
        >
          <Text style={styles.confirmBtnText}>
            {t("my_quotes.save") as string}
          </Text>
        </TouchableOpacity>
      </BottomSheet>

      {/* Sport sheet */}
      <BottomSheet
        visible={sportSheetVisible}
        onClose={() => setSportSheetVisible(false)}
      >
        <View style={[styles.handle, { backgroundColor: theme.border }]} />
        <Text style={[styles.sheetTitle, { color: theme.text }]}>
          {t("profile.sport") as string}
        </Text>
        {SPORT_KEYS.map((key) => {
          const isLocked = !isPremium && !FREE_LIMITS.sports.includes(key);
          return (
            <TouchableOpacity
              key={key}
              style={[
                styles.sheetItem,
                styles.sheetItemRow,
                {
                  backgroundColor:
                    sport === key ? theme.backgroundDark : theme.backgroundCard,
                },
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                handleSelectSport(key);
              }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.sheetItemText,
                  {
                    color:
                      sport === key
                        ? "#FFFFFF"
                        : isLocked
                          ? theme.textMuted
                          : theme.textSecondary,
                  },
                ]}
              >
                {t(`onboarding.sport.${key}`) as string}
              </Text>
              {isLocked && (
                <Ionicons
                  name="lock-closed-outline"
                  size={16}
                  color={theme.textMuted}
                />
              )}
            </TouchableOpacity>
          );
        })}
      </BottomSheet>

      {/* Mode sheet */}
      <BottomSheet visible={modeSheetVisible} onClose={handleCloseModeSheet}>
        <View style={[styles.handle, { backgroundColor: theme.border }]} />
        <Text style={[styles.sheetTitle, { color: theme.text }]}>
          {t("modes.title") as string}
        </Text>
        {MODE_KEYS.map((key) => {
          const isLocked = !isPremium && !FREE_LIMITS.modes.includes(key);
          return (
            <Animated.View
              key={key}
              style={{ transform: [{ translateX: modeShakeAnims[key] }] }}
            >
              <SheetOption
                title={t(MODES_META[key].labelKey) as string}
                description={t(MODES_META[key].descKey) as string}
                selected={modes.includes(key)}
                locked={isLocked}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  handleToggleMode(key);
                }}
              />
            </Animated.View>
          );
        })}
      </BottomSheet>

      {/* Theme sheet */}
      <BottomSheet
        visible={themeSheetVisible}
        onClose={() => setThemeSheetVisible(false)}
      >
        <View style={[styles.handle, { backgroundColor: theme.border }]} />
        <Text style={[styles.sheetTitle, { color: theme.text }]}>
          {t("profile.theme") as string}
        </Text>
        {THEMES_META.map((themeItem) => (
          <TouchableOpacity
            key={themeItem.id}
            style={[
              styles.sheetItem,
              styles.sheetItemRow,
              {
                backgroundColor:
                  themeMode === themeItem.id
                    ? theme.backgroundDark
                    : theme.backgroundCard,
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              handleSelectColorScheme(themeItem.id);
            }}
            activeOpacity={0.8}
          >
            <View style={styles.themeItemLeft}>
              <Ionicons
                name={themeItem.icon}
                size={18}
                color={
                  themeMode === themeItem.id ? "#FFFFFF" : theme.textSecondary
                }
              />
              <Text
                style={[
                  styles.sheetItemText,
                  {
                    color:
                      themeMode === themeItem.id
                        ? "#FFFFFF"
                        : theme.textSecondary,
                  },
                ]}
              >
                {t(themeItem.labelKey) as string}
              </Text>
            </View>
            <View
              style={[
                styles.sheetOptionCircle,
                themeMode === themeItem.id && styles.sheetOptionCircleSelected,
              ]}
            />
          </TouchableOpacity>
        ))}
      </BottomSheet>

      {/* Language sheet */}
      <BottomSheet
        visible={langSheetVisible}
        onClose={() => setLangSheetVisible(false)}
      >
        <View style={[styles.handle, { backgroundColor: theme.border }]} />
        <Text style={[styles.sheetTitle, { color: theme.text }]}>
          {t("profile.language") as string}
        </Text>
        {LANG_KEYS.map((key) => (
          <TouchableOpacity
            key={key}
            style={[
              styles.sheetItem,
              {
                backgroundColor:
                  language === key
                    ? theme.backgroundDark
                    : theme.backgroundCard,
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              handleSelectLanguage(key);
            }}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.sheetItemText,
                { color: language === key ? "#FFFFFF" : theme.textSecondary },
              ]}
            >
              {t(`settings.languages.${key}`) as string}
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
  scroll: {
    paddingBottom: 40,
  },
  // ── Section header ──
  sectionHeader: {
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 1,
    color: "#8B5E3C",
    marginHorizontal: 24,
    marginTop: 24,
    marginBottom: 12,
  },
  // ── Quick actions grid ──
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginHorizontal: 20,
  },
  quickCard: {
    height: 90,
    backgroundColor: "#E8DCC8",
    borderRadius: 16,
    padding: 14,
    justifyContent: "space-between",
  },
  quickCardLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: "#2D1F0E",
  },
  // ── Badge ──
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#D4C5A9",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 4,
  },
  badgeText: {
    fontSize: 9,
    color: "#6B5A40",
    fontWeight: "500",
  },
  // ── Streak card ──
  streakCard: {
    backgroundColor: "#2D1F0E",
    borderRadius: 20,
    marginHorizontal: 20,
    marginTop: 24,
    padding: 20,
  },
  streakTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  streakNum: {
    fontSize: 36,
    fontWeight: "500",
    color: "#F5F0E8",
    lineHeight: 42,
  },
  streakDaysLabel: {
    fontSize: 14,
    color: "#8B5E3C",
    alignSelf: "flex-end",
    marginBottom: 4,
  },
  streakTitle: {
    fontSize: 13,
    color: "#8B5E3C",
    marginTop: 2,
  },
  streakSeparator: {
    height: 0.5,
    backgroundColor: "#3A3226",
    marginVertical: 14,
  },
  // ── Config card ──
  card: {
    backgroundColor: "#E8DCC8",
    borderRadius: 16,
    overflow: "hidden",
    marginHorizontal: 20,
  },
  configItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  configIcon: {
    marginRight: 10,
  },
  configLabel: {
    flex: 1,
    fontSize: 15,
    color: "#2D1F0E",
    fontWeight: "400",
  },
  configValue: {
    fontSize: 14,
    color: "#8B5E3C",
    maxWidth: CARD_WIDTH,
  },
  configChevron: {
    fontSize: 18,
    color: "#8B5E3C",
    marginLeft: 6,
  },
  separator: {
    height: 0.5,
    backgroundColor: "#D4C5A9",
    marginHorizontal: 16,
  },
  // ── Sheet internals ──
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
  sheetItemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  themeItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sheetOption: {
    backgroundColor: "#E8DCC8",
    borderRadius: 16,
    padding: 18,
    gap: 6,
  },
  sheetOptionSelected: {
    backgroundColor: "#2D1F0E",
  },
  sheetOptionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sheetOptionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2D1F0E",
  },
  sheetOptionTitleSelected: {
    color: "#FFFFFF",
  },
  sheetOptionCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#C8A882",
  },
  sheetOptionCircleSelected: {
    backgroundColor: "#D4521C",
    borderColor: "#D4521C",
  },
  sheetOptionDesc: {
    fontSize: 13,
    color: "#6B5A40",
    lineHeight: 18,
  },
  sheetOptionDescSelected: {
    color: "#F5F0E8",
  },
  // ── Name input ──
  nameInput: {
    backgroundColor: "#E8DCC8",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: "#2D1F0E",
    borderWidth: 2,
    borderColor: "#D4521C",
  },
  confirmBtn: {
    backgroundColor: "#D4521C",
    borderRadius: 14,
    padding: 18,
    alignItems: "center",
  },
  confirmBtnText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFF5EE",
  },
  premiumBadge: {
    backgroundColor: "#D4521C",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginRight: 4,
  },
  premiumBadgeText: {
    fontSize: 9,
    fontWeight: "600",
    color: "#FFF5EE",
  },
  debugBtn: {
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 32,
    backgroundColor: "#3A3226",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
  },
  debugBtnText: {
    fontSize: 13,
    color: "#C8A882",
  },
});
