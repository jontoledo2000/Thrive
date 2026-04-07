import { NativeModules } from "react-native";
import SharedGroupPreferences from "react-native-shared-group-preferences";

const APP_GROUP = "group.com.jon.thrive.widget";

export interface WidgetData {
  quote: string;
  sport: string;
  mode: string;
  streak: number;
  updatedAt: string;
}

export async function updateWidgetData(data: WidgetData): Promise<void> {
  try {
    await SharedGroupPreferences.setItem(
      "widget_data",
      JSON.stringify(data),
      APP_GROUP,
    );
    if (NativeModules.WidgetKit) {
      NativeModules.WidgetKit.reloadAllTimelines();
    }
  } catch (e) {
    console.log("Widget data update failed:", e);
  }
}

export async function getWidgetData(): Promise<WidgetData | null> {
  try {
    const raw = await SharedGroupPreferences.getItem("widget_data", APP_GROUP);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
