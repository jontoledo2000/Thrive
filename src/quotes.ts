import { t } from "./i18n";

export type Sport = "running" | "gym" | "yoga" | "cycling";

export function getQuotesForSport(sport: string): string[] {
  const result = t(`quotes.${sport}`);
  if (Array.isArray(result)) return result as string[];
  return t("quotes.running") as string[];
}

export function getRandomQuote(sport: string): string {
  const list = getQuotesForSport(sport);
  return list[Math.floor(Math.random() * list.length)];
}
