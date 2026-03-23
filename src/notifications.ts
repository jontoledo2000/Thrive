import * as Notifications from "expo-notifications";
import { getRandomQuote } from "./quotes";
import { Storage } from "./storage";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function requestPermissions(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === "granted") return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

export async function scheduleDailyNotification(hour: string) {
  await Notifications.cancelAllScheduledNotificationsAsync();

  const [h, m] = hour.split(":").map(Number);

  const sport = (await Storage.getSport()) ?? "running";
  const body = getRandomQuote(sport);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "MotivaApp 🔥",
      body,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: h,
      minute: m,
    },
  });
}

export async function cancelNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
