import { getLocales } from "expo-localization";
import { Storage } from "./storage";

export type Sport =
  | "running"
  | "gym"
  | "yoga"
  | "cycling"
  | "pilates"
  | "crossfit";

export type Mode = "calma" | "impulso" | "humor" | "militar";

export interface Quote {
  id: string;
  mode: Mode;
  context: "pre" | "during" | "both";
  text: string;
  enabled: boolean;
}

const SUPPORTED_LANGS = ["es", "en", "de"] as const;

// Static map so Metro can resolve all requires at bundle time
const QUOTE_FILES: Record<string, Record<string, Quote[]>> = {
  es: {
    running: require("../locales/es/sports/running.json"),
    gym: require("../locales/es/sports/gym.json"),
    yoga: require("../locales/es/sports/yoga.json"),
    cycling: require("../locales/es/sports/cycling.json"),
    pilates: require("../locales/es/sports/pilates.json"),
    crossfit: require("../locales/es/sports/crossfit.json"),
  },
  en: {
    running: require("../locales/en/sports/running.json"),
    gym: require("../locales/en/sports/gym.json"),
    yoga: require("../locales/en/sports/yoga.json"),
    cycling: require("../locales/en/sports/cycling.json"),
    pilates: require("../locales/en/sports/pilates.json"),
    crossfit: require("../locales/en/sports/crossfit.json"),
  },
  de: {
    running: require("../locales/de/sports/running.json"),
    gym: require("../locales/de/sports/gym.json"),
    yoga: require("../locales/de/sports/yoga.json"),
    cycling: require("../locales/de/sports/cycling.json"),
    pilates: require("../locales/de/sports/pilates.json"),
    crossfit: require("../locales/de/sports/crossfit.json"),
  },
};

async function loadQuotes(sport: string): Promise<Quote[]> {
  const lang =
    (await Storage.getLanguage()) ?? getLocales()[0]?.languageCode ?? "es";
  const resolvedLang = (SUPPORTED_LANGS as readonly string[]).includes(lang)
    ? lang
    : "es";

  return QUOTE_FILES[resolvedLang]?.[sport] ?? QUOTE_FILES["es"]?.[sport] ?? [];
}

export async function getNextQuote(
  sport: string,
  modes: Mode[],
  context: "pre" | "during" | "both" = "pre",
): Promise<Quote | null> {
  const all = await loadQuotes(sport);
  const filtered = all.filter(
    (q) =>
      modes.includes(q.mode) &&
      (q.context === context || q.context === "both") &&
      q.enabled,
  );

  if (filtered.length === 0) return null;

  const seen = await Storage.getSeenQuotes();
  let available = filtered.filter((q) => !seen.includes(q.id));

  if (available.length === 0) {
    await Storage.resetSeenQuotes();
    available = filtered;
  }

  const quote = available[Math.floor(Math.random() * available.length)];
  await Storage.addSeenQuote(quote.id);
  return quote;
}

export async function getInitialQuotes(
  sport: string,
  modes: Mode[],
  count: number = 20,
): Promise<Quote[]> {
  const quotes: Quote[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < count; i++) {
    const quote = await getNextQuote(sport, modes, "pre");
    if (!quote || seen.has(quote.id)) break;
    seen.add(quote.id);
    quotes.push(quote);
  }

  return quotes;
}

export async function getRandomQuote(sport: string): Promise<string> {
  const all = await loadQuotes(sport);
  const list = all.filter((q) => q.enabled);
  if (list.length === 0) return "";
  return list[Math.floor(Math.random() * list.length)].text;
}
