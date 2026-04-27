import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeModules } from "react-native";
import { APP_ICONS } from "./appIcon";
import { Storage } from "./storage";

const APP_GROUP = "group.com.jon.thrive.widget";

export interface WidgetData {
  quote: string;
  sport: string;
  mode: string;
  streak: number;
  bgColor: string;
  textColor: string;
  updatedAt: string;
}

export async function updateWidgetData(
  quote: string,
  sport: string,
  mode: string,
): Promise<void> {
  try {
    const streak = await Storage.getStreak();
    const selectedIcon = await Storage.getSelectedIcon();
    const iconConfig =
      APP_ICONS.find((i) => i.id === selectedIcon) ?? APP_ICONS[0];

    const data: WidgetData = {
      quote,
      sport,
      mode,
      streak,
      bgColor: iconConfig.bg,
      textColor: iconConfig.textColor,
      updatedAt: new Date().toISOString(),
    };

    await AsyncStorage.setItem("widget_data", JSON.stringify(data));
    if (NativeModules.WidgetKit) {
      NativeModules.WidgetKit.reloadAllTimelines();
    }
  } catch (e) {
    console.error("Widget data update failed:", e);
  }
}

export async function getWidgetData(): Promise<WidgetData | null> {
  try {
    const raw = await AsyncStorage.getItem("widget_data");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
