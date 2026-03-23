import AsyncStorage from "@react-native-async-storage/async-storage";

const KEYS = {
  ONBOARDING_DONE: "onboarding_done",
  SPORT: "selected_sport",
  NOTIFICATION_HOUR: "notification_hour",
  STREAK: "streak",
  LAST_OPEN: "last_open",
  TOTAL_VIEWS: "total_views",
  LANGUAGE: "app_language",
};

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
  clearNotificationHour: () => AsyncStorage.removeItem(KEYS.NOTIFICATION_HOUR),

  getSavedQuotes: async (): Promise<string[]> => {
    const raw = await AsyncStorage.getItem("saved_quotes");
    return raw ? JSON.parse(raw) : [];
  },
  saveQuote: async (quote: string) => {
    const current = await Storage.getSavedQuotes();
    if (!current.includes(quote)) {
      await AsyncStorage.setItem(
        "saved_quotes",
        JSON.stringify([...current, quote]),
      );
    }
  },
  removeQuote: async (quote: string) => {
    const current = await Storage.getSavedQuotes();
    await AsyncStorage.setItem(
      "saved_quotes",
      JSON.stringify(current.filter((q) => q !== quote)),
    );
  },
  isQuoteSaved: async (quote: string): Promise<boolean> => {
    const current = await Storage.getSavedQuotes();
    return current.includes(quote);
  },
};
