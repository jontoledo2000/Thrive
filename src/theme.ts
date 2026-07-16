export type ThemeId =
  | "noche"
  | "crema"
  | "carbon"
  | "bosque"
  | "oceano"
  | "aurora"
  | "arena"
  | "rojo";

export interface HomeTheme {
  bg: string;
  text: string;
  textSecondary: string;
  navBg: string;
  navBorder: string;
  iconColor: string;
  quoteFontSize: number;
  quoteLineHeight: number;
  quoteFontWeight: "300" | "400" | "500" | "600";
}

export const THEMES: Record<ThemeId, HomeTheme> = {
  noche: {
    bg: "#1C1510",
    text: "#F5F0E8",
    textSecondary: "#8B5E3C",
    navBg: "#2D1F0E",
    navBorder: "#3A3226",
    iconColor: "#8B5E3C",
    quoteFontSize: 28,
    quoteLineHeight: 38,
    quoteFontWeight: "500",
  },
  crema: {
    bg: "#F5F0E8",
    text: "#2D1F0E",
    textSecondary: "#8B5E3C",
    navBg: "#E8DCC8",
    navBorder: "#C8A882",
    iconColor: "#8B5E3C",
    quoteFontSize: 26,
    quoteLineHeight: 36,
    quoteFontWeight: "400",
  },
  carbon: {
    bg: "#111111",
    text: "#F0F0F0",
    textSecondary: "#888888",
    navBg: "#1E1E1E",
    navBorder: "#2E2E2E",
    iconColor: "#888888",
    quoteFontSize: 30,
    quoteLineHeight: 42,
    quoteFontWeight: "300",
  },
  bosque: {
    bg: "#0D1A0D",
    text: "#DFF0DF",
    textSecondary: "#5A8A5A",
    navBg: "#152115",
    navBorder: "#263926",
    iconColor: "#5A8A5A",
    quoteFontSize: 28,
    quoteLineHeight: 38,
    quoteFontWeight: "500",
  },
  oceano: {
    bg: "#0A1628",
    text: "#D6E8FF",
    textSecondary: "#4A7AAA",
    navBg: "#112040",
    navBorder: "#1E3A5F",
    iconColor: "#4A7AAA",
    quoteFontSize: 28,
    quoteLineHeight: 38,
    quoteFontWeight: "400",
  },
  aurora: {
    bg: "#12102A",
    text: "#E8E0FF",
    textSecondary: "#7B6AAA",
    navBg: "#1E1A3A",
    navBorder: "#2E2855",
    iconColor: "#7B6AAA",
    quoteFontSize: 26,
    quoteLineHeight: 36,
    quoteFontWeight: "300",
  },
  arena: {
    bg: "#EDE0CC",
    text: "#3B2A14",
    textSecondary: "#9A7A50",
    navBg: "#D9C8AA",
    navBorder: "#C4AA80",
    iconColor: "#9A7A50",
    quoteFontSize: 27,
    quoteLineHeight: 38,
    quoteFontWeight: "600",
  },
  rojo: {
    bg: "#1A0808",
    text: "#FFE8E8",
    textSecondary: "#AA4444",
    navBg: "#2A1010",
    navBorder: "#3F1818",
    iconColor: "#AA4444",
    quoteFontSize: 28,
    quoteLineHeight: 38,
    quoteFontWeight: "500",
  },
};

export const DEFAULT_THEME_ID: ThemeId = "noche";
export const DEFAULT_THEME: HomeTheme = THEMES.noche;

// ─── UI Theme (light / dark) ──────────────────────────────────────────────────

export const LightTheme = {
  background: "#F5F0E8",
  backgroundSecondary: "#E8DCC8",
  backgroundCard: "#E8DCC8",
  backgroundDark: "#2D1F0E",
  backgroundNight: "#3A3226",
  text: "#2D1F0E",
  textSecondary: "#6B5A40",
  textMuted: "#8B5E3C",
  textInverse: "#F5F0E8",
  accent: "#D4521C",
  accentLight: "#FAECE7",
  border: "#D4C5A9",
  separator: "#D4C5A9",
  homeBackground: "#1C1510",
};

export const DarkTheme = {
  background: "#1C1510",
  backgroundSecondary: "#2D1F0E",
  backgroundCard: "#3A3226",
  backgroundDark: "#0E0A06",
  backgroundNight: "#2D1F0E",
  text: "#F5F0E8",
  textSecondary: "#C8A882",
  textMuted: "#8B5E3C",
  textInverse: "#2D1F0E",
  accent: "#D4521C",
  accentLight: "#3A1A0A",
  border: "#3A3226",
  separator: "#3A3226",
  homeBackground: "#0E0A06",
};

export type Theme = typeof LightTheme;
