import { Appearance } from "react-native";
import { FREE_LIMITS } from "./premium";
import { Storage } from "./storage";

export async function enforceFreeLimit(): Promise<void> {
  const isPremium = await Storage.isPremium();
  if (isPremium) return;

  // Corrige deporte
  const sport = await Storage.getSport();
  if (!FREE_LIMITS.sports.includes(sport ?? "")) {
    await Storage.setSport("running");
  }

  // Corrige modos
  const modes = await Storage.getModes();
  const validModes = modes.filter((m) => FREE_LIMITS.modes.includes(m));
  if (validModes.length === 0) {
    await Storage.setModes(["impulso"]);
  } else if (validModes.length !== modes.length) {
    await Storage.setModes(validModes);
  }

  // Corrige tema (color scheme UI)
  const colorScheme = await Storage.getColorScheme();
  if (colorScheme !== "light") {
    await Storage.setColorScheme("light");
    Appearance.setColorScheme("light");
  }

  // Corrige icono
  const icon = await Storage.getSelectedIcon();
  if (icon !== "default") {
    await Storage.setSelectedIcon("default");
  }

  // Corrige tema visual del home
  const homeTheme = await Storage.getTheme();
  if (homeTheme !== "noche") {
    await Storage.setTheme("noche");
  }
}
