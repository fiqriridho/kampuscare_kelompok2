import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";

// [LIVE CODING · STATUS AKTIF] Langkah 1 — channel & ID tetap (agar tidak duplikat)
// export const ACTIVE_REPORT_CHANNEL_ID = "active-report-status";
// export const ACTIVE_REPORT_NOTIFICATION_ID = "active-report-status";
export const DAILY_REMINDER_CHANNEL_ID = "daily-report-reminder";
export const DAILY_REMINDER_NOTIFICATION_ID = "daily-report-reminder";
export const QUICK_TEST_NOTIFICATION_ID = "quick-local-test";
export const REPORT_STATUS_CHANNEL_ID = "report-status";
export const NEW_REPORT_CHANNEL_ID = "new-report";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

let setupPromise: Promise<boolean> | null = null;

async function ensureChannelSafe(
  id: string,
  name: string,
  importance: AndroidImportance
): Promise<void> {
  if (Platform.OS !== "android") return;
  try {
    await Notifications.setNotificationChannelAsync(id, { name, importance });
  } catch {
    // Ignore channel setup errors on unsupported environments (e.g. Expo Go edge cases).
  }
}

export async function ensureNotificationSetup(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  if (setupPromise) return setupPromise;

  setupPromise = (async () => {
    try {
      // [LIVE CODING · STATUS AKTIF] Langkah 2 — daftarkan channel Android
      // await ensureChannelSafe(
      //   ACTIVE_REPORT_CHANNEL_ID,
      //   "Status Laporan Aktif",
      //   AndroidImportance.HIGH
      // );
      await ensureChannelSafe(
        DAILY_REMINDER_CHANNEL_ID,
        "Pengingat Harian Laporan",
        AndroidImportance.HIGH
      );
      await ensureChannelSafe(
        REPORT_STATUS_CHANNEL_ID,
        "Status Laporan",
        AndroidImportance.MAX
      );
      await ensureChannelSafe(
        NEW_REPORT_CHANNEL_ID,
        "Laporan Baru Masuk",
        AndroidImportance.MAX
      );

      const current = await Notifications.getPermissionsAsync();
      if (current.status === "granted") return true;

      const requested = await Notifications.requestPermissionsAsync();
      if (requested.status === "granted") return true;

      setupPromise = null;
      return false;
    } catch {
      setupPromise = null;
      return false;
    }
  })();

  return setupPromise;
}

// [LIVE CODING · STATUS AKTIF] Langkah 3 — tampil selama ada laporan aktif,
// hilang otomatis saat jumlahnya 0. Klik → /lacak-pelaporan (routeFromNotification di _layout.tsx).
// export async function syncActiveReportNotification(
//   activeCount: number
// ): Promise<void> {
//   if (Platform.OS === "web") return;
//
//   try {
//     if (activeCount === 0) {
//       await Notifications.cancelScheduledNotificationAsync(
//         ACTIVE_REPORT_NOTIFICATION_ID
//       );
//       await Notifications.dismissNotificationAsync(
//         ACTIVE_REPORT_NOTIFICATION_ID
//       );
//       return;
//     }
//
//     const hasPermission = await ensureNotificationSetup();
//     if (!hasPermission) return;
//
//     await Notifications.cancelScheduledNotificationAsync(
//       ACTIVE_REPORT_NOTIFICATION_ID
//     );
//     await Notifications.scheduleNotificationAsync({
//       identifier: ACTIVE_REPORT_NOTIFICATION_ID,
//       content: {
//         title: "Laporan aktif",
//         body:
//           activeCount === 1
//             ? "Ada 1 laporan yang masih aktif."
//             : `Ada ${activeCount} laporan yang masih aktif.`,
//         data: { screen: "/lacak-pelaporan" },
//       },
//       trigger:
//         Platform.OS === "android"
//           ? { channelId: ACTIVE_REPORT_CHANNEL_ID }
//           : null,
//     });
//   } catch {
//     // Notifikasi tidak boleh mengganggu fitur utama.
//   }
// }

export async function notifyReporterOfSubmittedReport(report: {
  id: string;
  location?: string | null;
  ticket_code?: string | null;
}): Promise<void> {
  if (Platform.OS === "web") return;

  try {
    const hasPermission = await ensureNotificationSetup();
    if (!hasPermission) return;

    const ticket = report.ticket_code ? `${report.ticket_code} · ` : "";
    const locationText = report.location?.trim() || "Laporan fasilitas";

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Laporan Terkirim",
        body: `${ticket}${locationText} berhasil dikirim.`,
        data: {
          screen: "/detail-laporan",
          id: String(report.id),
        },
      },
      trigger:
        Platform.OS === "android"
          ? { channelId: REPORT_STATUS_CHANNEL_ID }
          : null,
    });
  } catch {
    // Notification delivery must not fail report submission.
  }
}

export async function scheduleDailyReminder(
  hour = 8,
  minute = 0
): Promise<string | null> {
  if (Platform.OS === "web") return null;

  const hasPermission = await ensureNotificationSetup();
  if (!hasPermission) return null;

  await Notifications.cancelScheduledNotificationAsync(
    DAILY_REMINDER_NOTIFICATION_ID
  );

  return Notifications.scheduleNotificationAsync({
    identifier: DAILY_REMINDER_NOTIFICATION_ID,
    content: {
      title: "Cek status laporan KampusCare",
      body: "Ketuk untuk memantau perkembangan laporan fasilitas Anda hari ini.",
      data: { screen: "/lacak-pelaporan" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId:
        Platform.OS === "android" ? DAILY_REMINDER_CHANNEL_ID : undefined,
    },
  });
}

export async function cancelDailyReminder(): Promise<void> {
  if (Platform.OS === "web") return;
  await Notifications.cancelScheduledNotificationAsync(
    DAILY_REMINDER_NOTIFICATION_ID
  );
  await Notifications.dismissNotificationAsync(DAILY_REMINDER_NOTIFICATION_ID);
}

export async function isDailyReminderScheduled(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return scheduled.some(
      (item) => item.identifier === DAILY_REMINDER_NOTIFICATION_ID
    );
  } catch {
    return false;
  }
}

export async function scheduleTestLocalNotification(
  delaySeconds = 5
): Promise<string | null> {
  if (Platform.OS === "web") return null;

  const hasPermission = await ensureNotificationSetup();
  if (!hasPermission) return null;

  await Notifications.cancelScheduledNotificationAsync(
    QUICK_TEST_NOTIFICATION_ID
  );

  return Notifications.scheduleNotificationAsync({
    identifier: QUICK_TEST_NOTIFICATION_ID,
    content: {
      title: "Uji notifikasi lokal",
      body: `Notifikasi terjadwal muncul setelah ${delaySeconds} detik.`,
      data: { screen: "/lacak-pelaporan" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(1, Math.floor(delaySeconds)),
      repeats: false,
      channelId:
        Platform.OS === "android" ? DAILY_REMINDER_CHANNEL_ID : undefined,
    },
  });
}
