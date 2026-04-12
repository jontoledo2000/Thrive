import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Mode } from "./quotes";
import type { ThemeId } from "./theme";

export interface Reminder {
  id: string;
  days: number[]; // 0=Mon … 6=Sun
  count: number;
  fromHour: number;
  fromMinute: number;
  toHour: number;
  toMinute: number;
  enabled: boolean;
}

const KEYS = {
  ONBOARDING_DONE: "onboarding_done",
  SPORT: "selected_sport",
  NOTIFICATION_HOUR: "notification_hour",
  STREAK: "streak",
  LAST_OPEN: "last_open",
  TOTAL_VIEWS: "total_views",
  LANGUAGE: "app_language",
};

export type MyQuote = {
  id: string;
  text: string;
  author?: string;
  createdAt: string;
};

export type SavedQuoteEntry = {
  quote: string;
  sport?: string;
  intensity?: string;
  theme?: string;
  savedAt?: string; // ISO string, añadido a partir de esta versión
};

async function readSavedQuoteEntries(): Promise<SavedQuoteEntry[]> {
  const raw = await AsyncStorage.getItem("saved_quotes");
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw) as (string | SavedQuoteEntry)[];
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((item) =>
        typeof item === "string"
          ? { quote: item }
          : item && typeof item.quote === "string"
            ? item
            : null,
      )
      .filter((item): item is SavedQuoteEntry => item !== null);
  } catch {
    return [];
  }
}

export const Storage = {
  setOnboardingDone: () => AsyncStorage.setItem(KEYS.ONBOARDING_DONE, "true"),
  isOnboardingDone: async () =>
    (await AsyncStorage.getItem(KEYS.ONBOARDING_DONE)) === "true",

  setSport: (sport: string) => AsyncStorage.setItem(KEYS.SPORT, sport),
  getSport: () => AsyncStorage.getItem(KEYS.SPORT),

  setNotificationHour: (hour: string) =>
    AsyncStorage.setItem(KEYS.NOTIFICATION_HOUR, hour),
  getNotificationHour: () => AsyncStorage.getItem(KEYS.NOTIFICATION_HOUR),

  setStreak: (n: number) => AsyncStorage.setItem(KEYS.STREAK, String(n)),
  getStreak: async () =>
    parseInt((await AsyncStorage.getItem(KEYS.STREAK)) ?? "0"),

  setLastOpen: (date: string) => AsyncStorage.setItem(KEYS.LAST_OPEN, date),
  getLastOpen: () => AsyncStorage.getItem(KEYS.LAST_OPEN),

  setTotalViews: (n: number) =>
    AsyncStorage.setItem(KEYS.TOTAL_VIEWS, String(n)),
  getTotalViews: async () =>
    parseInt((await AsyncStorage.getItem(KEYS.TOTAL_VIEWS)) ?? "0"),

  setLanguage: (lang: string) => AsyncStorage.setItem(KEYS.LANGUAGE, lang),
  getLanguage: () => AsyncStorage.getItem(KEYS.LANGUAGE),
  setModes: (modes: Mode[]) =>
    AsyncStorage.setItem("modes", JSON.stringify(modes)),
  getModes: async (): Promise<Mode[]> => {
    const raw = await AsyncStorage.getItem("modes");
    return raw ? (JSON.parse(raw) as Mode[]) : ["impulso"];
  },
  clearNotificationHour: () => AsyncStorage.removeItem(KEYS.NOTIFICATION_HOUR),
  getSeenQuotes: async (): Promise<string[]> => {
    const raw = await AsyncStorage.getItem("seen_quotes");
    return raw ? JSON.parse(raw) : [];
  },
  addSeenQuote: async (id: string) => {
    const raw = await AsyncStorage.getItem("seen_quotes");
    const seen: string[] = raw ? JSON.parse(raw) : [];
    if (!seen.includes(id)) {
      await AsyncStorage.setItem("seen_quotes", JSON.stringify([...seen, id]));
    }
  },
  resetSeenQuotes: () => AsyncStorage.removeItem("seen_quotes"),

  getSavedQuotes: async (): Promise<string[]> => {
    const entries = await readSavedQuoteEntries();
    return entries.map((entry) => entry.quote);
  },
  getSavedQuoteEntries: readSavedQuoteEntries,
  saveQuote: async (
    quote: string,
    metadata?: Omit<SavedQuoteEntry, "quote" | "savedAt">,
  ) => {
    const current = await readSavedQuoteEntries();
    if (!current.some((entry) => entry.quote === quote)) {
      await AsyncStorage.setItem(
        "saved_quotes",
        JSON.stringify([
          ...current,
          { quote, savedAt: new Date().toISOString(), ...metadata },
        ]),
      );
    }
  },
  removeQuote: async (quote: string) => {
    const current = await readSavedQuoteEntries();
    await AsyncStorage.setItem(
      "saved_quotes",
      JSON.stringify(current.filter((entry) => entry.quote !== quote)),
    );
  },
  isQuoteSaved: async (quote: string): Promise<boolean> => {
    const current = await Storage.getSavedQuotes();
    return current.includes(quote);
  },
  getMyQuotes: async (): Promise<MyQuote[]> => {
    const raw = await AsyncStorage.getItem("my_quotes");
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as (string | MyQuote)[];
      // migración: strings legacy → MyQuote
      return parsed.map((item) =>
        typeof item === "string"
          ? { id: item, text: item, createdAt: new Date(0).toISOString() }
          : item,
      );
    } catch {
      return [];
    }
  },
  addMyQuote: async (quote: Omit<MyQuote, "id">) => {
    const current = await Storage.getMyQuotes();
    const newQuote: MyQuote = { id: Date.now().toString(), ...quote };
    await AsyncStorage.setItem(
      "my_quotes",
      JSON.stringify([newQuote, ...current]),
    );
  },
  removeMyQuote: async (id: string) => {
    const current = await Storage.getMyQuotes();
    await AsyncStorage.setItem(
      "my_quotes",
      JSON.stringify(current.filter((item) => item.id !== id)),
    );
  },
  updateMyQuote: async (
    id: string,
    data: { text: string; author?: string },
  ) => {
    const current = await Storage.getMyQuotes();
    await AsyncStorage.setItem(
      "my_quotes",
      JSON.stringify(current.map((q) => (q.id === id ? { ...q, ...data } : q))),
    );
  },
  clearMyQuotes: async () => {
    await AsyncStorage.setItem("my_quotes", JSON.stringify([]));
  },

  getLikedQuotes: async (): Promise<string[]> => {
    const raw = await AsyncStorage.getItem("liked_quotes");
    return raw ? JSON.parse(raw) : [];
  },
  toggleLike: async (quote: string): Promise<boolean> => {
    const current = await Storage.getLikedQuotes();
    const isLiked = current.includes(quote);
    await AsyncStorage.setItem(
      "liked_quotes",
      JSON.stringify(
        isLiked ? current.filter((q) => q !== quote) : [...current, quote],
      ),
    );
    return !isLiked;
  },

  setShowFavoritesInFeed: (v: boolean) =>
    AsyncStorage.setItem("show_fav_feed", v ? "true" : "false"),
  getShowFavoritesInFeed: async () =>
    (await AsyncStorage.getItem("show_fav_feed")) === "true",

  addToHistory: async (text: string) => {
    if (!text) return;
    const raw = await AsyncStorage.getItem("history");
    const current: string[] = raw ? JSON.parse(raw) : [];
    // Mueve al frente si ya existe, para reflejar orden de visita real
    const updated = [text, ...current.filter((q) => q !== text)].slice(0, 100);
    await AsyncStorage.setItem("history", JSON.stringify(updated));
  },
  getHistory: async (): Promise<string[]> => {
    const raw = await AsyncStorage.getItem("history");
    return raw ? JSON.parse(raw) : [];
  },
  clearHistory: () => AsyncStorage.removeItem("history"),

  setScrollHintSeen: () => AsyncStorage.setItem("scroll_hint_seen", "true"),
  getScrollHintSeen: async () =>
    (await AsyncStorage.getItem("scroll_hint_seen")) === "true",

  setSessionActive: (v: boolean) =>
    AsyncStorage.setItem("session_active", v ? "true" : "false"),
  getSessionActive: async () =>
    (await AsyncStorage.getItem("session_active")) === "true",
  setSessionInterval: (minutes: number) =>
    AsyncStorage.setItem("session_interval", String(minutes)),
  getSessionInterval: async () =>
    parseInt((await AsyncStorage.getItem("session_interval")) ?? "10"),
  setStreakMode: (mode: "session" | "open") =>
    AsyncStorage.setItem("streak_mode", mode),
  getStreakMode: async () =>
    ((await AsyncStorage.getItem("streak_mode")) ?? "open") as
      | "session"
      | "open",

  getReminders: async (): Promise<Reminder[]> => {
    const raw = await AsyncStorage.getItem("reminders");
    return raw ? JSON.parse(raw) : [];
  },
  setReminders: async (reminders: Reminder[]) => {
    await AsyncStorage.setItem("reminders", JSON.stringify(reminders));
  },

  setTheme: (id: ThemeId) => AsyncStorage.setItem("app_theme", id),
  getTheme: async (): Promise<ThemeId> =>
    ((await AsyncStorage.getItem("app_theme")) ?? "noche") as ThemeId,

  setColorScheme: (v: "light" | "dark" | "system") =>
    AsyncStorage.setItem("app_color_scheme", v),
  getColorScheme: async (): Promise<"light" | "dark" | "system"> =>
    ((await AsyncStorage.getItem("app_color_scheme")) ?? "light") as
      | "light"
      | "dark"
      | "system",

  setName: (name: string) => AsyncStorage.setItem("user_name", name),
  getName: async () => (await AsyncStorage.getItem("user_name")) ?? "",

  setPremium: (v: boolean) =>
    AsyncStorage.setItem("is_premium", v ? "true" : "false"),
  isPremium: async () => (await AsyncStorage.getItem("is_premium")) === "true",

  getSelectedIcon: async () =>
    (await AsyncStorage.getItem("selected_icon")) ?? "default",
  setSelectedIcon: (v: string) => AsyncStorage.setItem("selected_icon", v),

  setTutorialDone: () => AsyncStorage.setItem("tutorial_done", "true"),
  getTutorialDone: async () =>
    (await AsyncStorage.getItem("tutorial_done")) === "true",
};
