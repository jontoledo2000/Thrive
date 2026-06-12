import AsyncStorage from "@react-native-async-storage/async-storage";
import { track } from "./analytics";

export type AppIconId =
  | "default"
  | "tierra"
  | "fuego"
  | "crema"
  | "noche"
  | "thrive-oscuro"
  | "thrive-naranja"
  | "thrive-tierra"
  | "thrive-minimal";

export interface AppIconOption {
  id: AppIconId;
  labelEs: string;
  labelEn: string;
  bg: string;
  textColor: string;
  text: string;
  premium: boolean;
}

export const APP_ICONS: AppIconOption[] = [
  {
    id: "default",
    labelEs: "Oscuro",
    labelEn: "Dark",
    bg: "#1C1510",
    textColor: "#D4521C",
    text: "T",
    premium: false,
  },
  {
    id: "tierra",
    labelEs: "Tierra",
    labelEn: "Earth",
    bg: "#8B5E3C",
    textColor: "#F5F0E8",
    text: "T",
    premium: true,
  },
  {
    id: "fuego",
    labelEs: "Fuego",
    labelEn: "Fire",
    bg: "#D4521C",
    textColor: "#F5F0E8",
    text: "T",
    premium: true,
  },
  {
    id: "crema",
    labelEs: "Crema",
    labelEn: "Cream",
    bg: "#F5F0E8",
    textColor: "#2D1F0E",
    text: "T",
    premium: true,
  },
  {
    id: "noche",
    labelEs: "Noche",
    labelEn: "Night",
    bg: "#0E0A06",
    textColor: "#D4521C",
    text: "T",
    premium: true,
  },
  {
    id: "thrive-oscuro",
    labelEs: "Thrive Oscuro",
    labelEn: "Thrive Dark",
    bg: "#1C1510",
    textColor: "#F5F0E8",
    text: "Thrive",
    premium: true,
  },
  {
    id: "thrive-naranja",
    labelEs: "Thrive Naranja",
    labelEn: "Thrive Orange",
    bg: "#D4521C",
    textColor: "#F5F0E8",
    text: "Thrive",
    premium: true,
  },
  {
    id: "thrive-tierra",
    labelEs: "Thrive Tierra",
    labelEn: "Thrive Earth",
    bg: "#8B5E3C",
    textColor: "#F5F0E8",
    text: "Thrive",
    premium: true,
  },
  {
    id: "thrive-minimal",
    labelEs: "Thrive Minimal",
    labelEn: "Thrive Minimal",
    bg: "#F5F0E8",
    textColor: "#D4521C",
    text: "Thrive",
    premium: true,
  },
];

async function saveSelectedIcon(iconId: AppIconId): Promise<void> {
  await AsyncStorage.setItem("selected_icon", iconId);
}

export async function setAppIcon(iconId: AppIconId): Promise<boolean> {
  try {
    const DynamicAppIcon = require("expo-dynamic-app-icon");
    if (iconId === "default") {
      await DynamicAppIcon.setAppIcon("default");
    } else {
      await DynamicAppIcon.setAppIcon(iconId);
    }
    await saveSelectedIcon(iconId);
    track("icon_changed", { icon_id: iconId });
    return true;
  } catch (e) {
    console.error("Dynamic app icon not available:", e);
    await saveSelectedIcon(iconId);
    track("icon_change_failed", { icon_id: iconId });
    return false;
  }
}

export async function getSelectedIcon(): Promise<AppIconId> {
  try {
    const saved = await AsyncStorage.getItem("selected_icon");
    return (saved as AppIconId) ?? "default";
  } catch {
    return "default";
  }
}
