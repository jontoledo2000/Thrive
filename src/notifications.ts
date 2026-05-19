import * as Notifications from "expo-notifications";
import { t } from "./i18n";
import { getNextQuote, getRandomQuote } from "./quotes";
import { Reminder, Storage } from "./storage";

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
  // Cancel only daily notifications, preserving session and reminder notifications
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const dailyNotifs = scheduled.filter(
    (n) =>
      n.content.data?.type !== "session" && n.content.data?.type !== "reminder",
  );
  await Promise.all(
    dailyNotifs.map((n) =>
      Notifications.cancelScheduledNotificationAsync(n.identifier),
    ),
  );

  const [h, m] = hour.split(":").map(Number);
  const sport = (await Storage.getSport()) ?? "running";
  const body = await getRandomQuote(sport);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Thrive 🔥",
      body,
      data: { type: "daily" },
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

export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function scheduleSessionNotifications(
  intervalMinutes: number,
  sport: string,
) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const sessionNotifs = scheduled.filter(
    (n) => n.content.data?.type === "session",
  );
  await Promise.all(
    sessionNotifs.map((n) =>
      Notifications.cancelScheduledNotificationAsync(n.identifier),
    ),
  );

  for (let i = 1; i <= 20; i++) {
    const quote = await getNextQuote(
      sport,
      ["calma", "impulso", "humor", "militar"],
      "during",
    );
    if (!quote) continue;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "💪 Thrive",
        body: quote.text,
        data: { type: "session" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: intervalMinutes * 60 * i,
        repeats: false,
      },
    });
  }
}

export async function scheduleReminders(reminders: Reminder[], sport: string) {
  // Cancel existing reminder notifications
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const reminderNotifs = scheduled.filter(
    (n) => n.content.data?.type === "reminder",
  );
  await Promise.all(
    reminderNotifs.map((n) =>
      Notifications.cancelScheduledNotificationAsync(n.identifier),
    ),
  );

  const activeReminders = reminders.filter((r) => r.enabled);

  for (const reminder of activeReminders) {
    const fromMinutes = reminder.fromHour * 60 + reminder.fromMinute;
    const toMinutes = reminder.toHour * 60 + reminder.toMinute;

    const times: { hour: number; minute: number }[] = [];

    if (reminder.count === 1) {
      times.push({ hour: reminder.fromHour, minute: reminder.fromMinute });
    } else {
      const interval = (toMinutes - fromMinutes) / (reminder.count - 1);
      for (let i = 0; i < reminder.count; i++) {
        const totalMin = fromMinutes + Math.round(interval * i);
        times.push({ hour: Math.floor(totalMin / 60), minute: totalMin % 60 });
      }
    }

    for (const day of reminder.days) {
      for (const time of times) {
        const quote = await getNextQuote(
          sport,
          ["calma", "impulso", "humor", "militar"],
          "pre",
        );
        await Notifications.scheduleNotificationAsync({
          content: {
            title: "Thrive 🔥",
            body: quote?.text ?? (t("notifications.fallback_body") as string),
            data: { type: "reminder" },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            weekday: day === 0 ? 1 : day + 1,
            hour: time.hour,
            minute: time.minute,
          },
        });
      }
    }
  }

  // Manage the daily notification based on whether any reminders are active
  const allScheduled = await Notifications.getAllScheduledNotificationsAsync();
  if (activeReminders.length > 0) {
    // Cancel daily to avoid duplicates with reminder notifications
    const dailyNotifs = allScheduled.filter(
      (n) => n.content.data?.type === "daily",
    );
    await Promise.all(
      dailyNotifs.map((n) =>
        Notifications.cancelScheduledNotificationAsync(n.identifier),
      ),
    );
  } else {
    // Restore daily notification if hour is configured
    const hour = await Storage.getNotificationHour();
    if (hour) await scheduleDailyNotification(hour);
  }
}

export async function cancelSessionNotifications() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const sessionNotifs = scheduled.filter(
    (n) => n.content.data?.type === "session",
  );
  await Promise.all(
    sessionNotifs.map((n) =>
      Notifications.cancelScheduledNotificationAsync(n.identifier),
    ),
  );
}
