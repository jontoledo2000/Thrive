import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DynamicAppIcon from "expo-dynamic-app-icon";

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
  label: string;
  bg: string;
  textColor: string;
  text: string;
  premium: boolean;
}

export const APP_ICONS: AppIconOption[] = [
  {
    id: "default",
    label: "Oscuro",
    bg: "#1C1510",
    textColor: "#D4521C",
    text: "T",
    premium: false,
  },
  {
    id: "tierra",
    label: "Tierra",
    bg: "#8B5E3C",
    textColor: "#F5F0E8",
    text: "T",
    premium: true,
  },
  {
    id: "fuego",
    label: "Fuego",
    bg: "#D4521C",
    textColor: "#F5F0E8",
    text: "T",
    premium: true,
  },
  {
    id: "crema",
    label: "Crema",
    bg: "#F5F0E8",
    textColor: "#2D1F0E",
    text: "T",
    premium: true,
  },
  {
    id: "noche",
    label: "Noche",
    bg: "#0E0A06",
    textColor: "#D4521C",
    text: "T",
    premium: true,
  },
  {
    id: "thrive-oscuro",
    label: "Thrive Oscuro",
    bg: "#1C1510",
    textColor: "#F5F0E8",
    text: "Thrive",
    premium: true,
  },
  {
    id: "thrive-naranja",
    label: "Thrive Naranja",
    bg: "#D4521C",
    textColor: "#F5F0E8",
    text: "Thrive",
    premium: true,
  },
  {
    id: "thrive-tierra",
    label: "Thrive Tierra",
    bg: "#8B5E3C",
    textColor: "#F5F0E8",
    text: "Thrive",
    premium: true,
  },
  {
    id: "thrive-minimal",
    label: "Thrive Minimal",
    bg: "#F5F0E8",
    textColor: "#D4521C",
    text: "Thrive",
    premium: true,
  },
];

export async function setAppIcon(iconId: AppIconId): Promise<boolean> {
  try {
    if (iconId === "default") {
      await DynamicAppIcon.setAppIcon("default");
    } else {
      await DynamicAppIcon.setAppIcon(iconId);
    }
    await AsyncStorage.setItem("selected_icon", iconId);
    return true;
  } catch (e) {
    console.error("Error setting app icon:", e);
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
