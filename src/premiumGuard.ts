import { Appearance } from "react-native";
import { track } from "./analytics";
import { FREE_LIMITS } from "./premium";
import { Storage } from "./storage";

export async function enforceFreeLimit(): Promise<void> {
  const isPremium = await Storage.isPremium();
  if (isPremium) return;

  let corrected = false;

  // Corrige deporte
  const sport = await Storage.getSport();
  if (!FREE_LIMITS.sports.includes(sport ?? "")) {
    await Storage.setSport("running");
    corrected = true;
  }

  // Corrige modos
  const modes = await Storage.getModes();
  const validModes = modes.filter((m) => FREE_LIMITS.modes.includes(m));
  if (validModes.length === 0) {
    await Storage.setModes(["impulso"]);
    corrected = true;
  } else if (validModes.length !== modes.length) {
    await Storage.setModes(validModes);
    corrected = true;
  }

  // Corrige tema (color scheme UI)
  const colorScheme = await Storage.getColorScheme();
  if (colorScheme !== "light") {
    await Storage.setColorScheme("light");
    Appearance.setColorScheme("light");
    corrected = true;
  }

  // Corrige icono
  const icon = await Storage.getSelectedIcon();
  if (icon !== "default") {
    await Storage.setSelectedIcon("default");
    corrected = true;
  }

  // Corrige tema visual del home
  const homeTheme = await Storage.getTheme();
  if (homeTheme !== "noche") {
    await Storage.setTheme("noche");
    corrected = true;
  }

  if (corrected) {
    track("premium_expired");
  }
}
