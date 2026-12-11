import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  type City,
  type PrayerSettings,
  computePrayerTimes,
  formatTimeInTz,
} from '@/lib/prayer';
import { STRINGS } from '@/constants/strings';

export type ReminderEventKey = 'suhur' | 'fajr' | 'dhuhr' | 'asr' | 'iftar' | 'isha';

export interface ReminderSettings {
  suhurMarginMinutes: number; // minutes before Fajr
  enabled: Record<ReminderEventKey, boolean>;
}

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  suhurMarginMinutes: 30,
  enabled: {
    suhur: true,
    fajr: true,
    dhuhr: false,
    asr: false,
    iftar: true,
    isha: false,
  },
};

export const CHANNEL_ID = 'ramadan-reminders';

// Configure foreground presentation safely on native
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function ensureNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: STRINGS.reminders.title,
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 300, 200, 300],
      enableVibrate: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  } catch {
    // Ignore channel errors on unsupported environments
  }
}

export async function getNotificationPermissionStatus(): Promise<
  'granted' | 'denied' | 'undetermined' | 'web'
> {
  if (Platform.OS === 'web') return 'web';
  try {
    const res = await Notifications.getPermissionsAsync();
    if (res.granted) return 'granted';
    return res.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'denied';
  }
}

export async function requestNotificationPermission(): Promise<
  'granted' | 'denied' | 'undetermined' | 'web'
> {
  if (Platform.OS === 'web') return 'web';
  await ensureNotificationChannel();
  try {
    const res = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowSound: true,
        allowBadge: false,
      },
    });
    if (res.granted) return 'granted';
    return res.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'denied';
  }
}

/**
 * Schedules a rolling 7 days of local notifications for enabled events.
 * Cancels previous pending notifications first to prevent duplicates and
 * stays safely under iOS's 64 pending notification limit.
 */
export async function scheduleRollingReminders(
  city: City,
  prayerSettings: PrayerSettings,
  reminderSettings: ReminderSettings
): Promise<number> {
  if (Platform.OS === 'web') return 0;

  try {
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return 0;

    await ensureNotificationChannel();
    await Notifications.cancelAllScheduledNotificationsAsync();

    const now = new Date();
    const nowMs = now.getTime();
    const items: { fireAt: Date; title: string; body: string }[] = [];

    for (let day = 0; day < 7; day++) {
      const pt = computePrayerTimes(city, prayerSettings, now, day);
      const fajrTime = formatTimeInTz(pt.fajr, city.tz);

      if (reminderSettings.enabled.suhur) {
        const suhurFire = new Date(
          pt.fajr.getTime() - reminderSettings.suhurMarginMinutes * 60 * 1000
        );
        if (suhurFire.getTime() > nowMs + 5000) {
          items.push({
            fireAt: suhurFire,
            title: STRINGS.reminders.events.suhur,
            body: STRINGS.reminders.notifBody.suhur(
              reminderSettings.suhurMarginMinutes,
              fajrTime
            ),
          });
        }
      }

      if (reminderSettings.enabled.fajr && pt.fajr.getTime() > nowMs + 5000) {
        items.push({
          fireAt: pt.fajr,
          title: STRINGS.reminders.events.fajr,
          body: STRINGS.reminders.notifBody.fajr(fajrTime),
        });
      }

      if (reminderSettings.enabled.dhuhr && pt.dhuhr.getTime() > nowMs + 5000) {
        items.push({
          fireAt: pt.dhuhr,
          title: STRINGS.reminders.events.dhuhr,
          body: STRINGS.reminders.notifBody.dhuhr(formatTimeInTz(pt.dhuhr, city.tz)),
        });
      }

      if (reminderSettings.enabled.asr && pt.asr.getTime() > nowMs + 5000) {
        items.push({
          fireAt: pt.asr,
          title: STRINGS.reminders.events.asr,
          body: STRINGS.reminders.notifBody.asr(formatTimeInTz(pt.asr, city.tz)),
        });
      }

      if (reminderSettings.enabled.iftar && pt.maghrib.getTime() > nowMs + 5000) {
        items.push({
          fireAt: pt.maghrib,
          title: STRINGS.reminders.events.iftar,
          body: STRINGS.reminders.notifBody.iftar(formatTimeInTz(pt.maghrib, city.tz)),
        });
      }

      if (reminderSettings.enabled.isha && pt.isha.getTime() > nowMs + 5000) {
        items.push({
          fireAt: pt.isha,
          title: STRINGS.reminders.events.isha,
          body: STRINGS.reminders.notifBody.isha(formatTimeInTz(pt.isha, city.tz)),
        });
      }
    }

    // Sort chronologically and cap at 56 to stay safely under iOS 64-notification ceiling
    items.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
    const capped = items.slice(0, 56);

    for (const item of capped) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: item.title,
          body: item.body,
          sound: 'default',
          ...(Platform.OS === 'android' ? { priority: Notifications.AndroidNotificationPriority.MAX } : {}),
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: item.fireAt,
          ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
        },
      });
    }

    return capped.length;
  } catch {
    return 0;
  }
}
