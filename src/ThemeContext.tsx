import { createContext, useContext, useEffect, useState } from "react";
import { Appearance, ColorSchemeName } from "react-native";
import { Storage } from "./storage";
import { DarkTheme, LightTheme, Theme } from "./theme";

type ThemeMode = "light" | "dark" | "system";

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: LightTheme,
  isDark: false,
  themeMode: "system",
  setThemeMode: async () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>("system");
  const [systemScheme, setSystemScheme] = useState<ColorSchemeName>(
    Appearance.getColorScheme(),
  );

  useEffect(() => {
    Storage.getColorScheme().then((saved) => {
      setThemeModeState(saved as ThemeMode);
    });

    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemScheme(colorScheme);
    });
    return () => sub.remove();
  }, []);

  async function setThemeMode(mode: ThemeMode) {
    await Storage.setColorScheme(mode);
    setThemeModeState(mode);
    if (mode === "light") Appearance.setColorScheme("light");
    else if (mode === "dark") Appearance.setColorScheme("dark");
    else Appearance.setColorScheme(null);
  }

  const isDark =
    themeMode === "dark" || (themeMode === "system" && systemScheme === "dark");

  const theme = isDark ? DarkTheme : LightTheme;

  return (
    <ThemeContext.Provider value={{ theme, isDark, themeMode, setThemeMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
