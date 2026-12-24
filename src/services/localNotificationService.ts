import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";

export const ACTIVE_REPORT_CHANNEL_ID = "active-report-status";
export const ACTIVE_REPORT_NOTIFICATION_ID = "active-report-status";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

let setupPromise: Promise<boolean> | null = null;

export async function ensureNotificationSetup(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  if (setupPromise) return setupPromise;

  setupPromise = (async () => {
    try {
      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync(
          ACTIVE_REPORT_CHANNEL_ID,
          {
            name: "Status Laporan Aktif",
            importance: AndroidImportance.HIGH,
          }
        );
      }

      const current = await Notifications.getPermissionsAsync();
      if (current.status === "granted") return true;

      const requested = await Notifications.requestPermissionsAsync();
      return requested.status === "granted";
    } catch {
      return false;
    }
  })();

  return setupPromise;
}

export async function syncActiveReportNotification(
  activeCount: number
): Promise<void> {
  if (Platform.OS === "web") return;

  try {
    if (activeCount === 0) {
      await Notifications.cancelScheduledNotificationAsync(
        ACTIVE_REPORT_NOTIFICATION_ID
      );
      await Notifications.dismissNotificationAsync(
        ACTIVE_REPORT_NOTIFICATION_ID
      );
      return;
    }

    const hasPermission = await ensureNotificationSetup();
    if (!hasPermission) return;

    await Notifications.cancelScheduledNotificationAsync(
      ACTIVE_REPORT_NOTIFICATION_ID
    );
    await Notifications.scheduleNotificationAsync({
      identifier: ACTIVE_REPORT_NOTIFICATION_ID,
      content: {
        title: "Laporan aktif",
        body:
          activeCount === 1
            ? "Ada 1 laporan yang masih aktif."
            : `Ada ${activeCount} laporan yang masih aktif.`,
        data: { screen: "/lacak-pelaporan" },
      },
      trigger:
        Platform.OS === "android"
          ? { channelId: ACTIVE_REPORT_CHANNEL_ID }
          : null,
    });
  } catch {
    // Notification setup or delivery is non-critical to report tracking.
  }
}
