import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules } from 'react-native';

export interface WidgetData {
  quote: string;
  sport: string;
  mode: string;
  streak: number;
  updatedAt: string;
}

export async function updateWidgetData(data: WidgetData): Promise<void> {
  try {
    await AsyncStorage.setItem('widget_data', JSON.stringify(data));
    if (NativeModules.WidgetKit) {
      NativeModules.WidgetKit.reloadAllTimelines();
    }
  } catch (e) {
    console.log('Widget data update failed:', e);
  }
}

export async function getWidgetData(): Promise<WidgetData | null> {
  try {
    const raw = await AsyncStorage.getItem('widget_data');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
