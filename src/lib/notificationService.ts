import Constants from "expo-constants";
import * as Device from "expo-device";
import { AndroidImportance } from "expo-notifications";
import * as Notifications from "expo-notifications";
import { Alert, Platform } from "react-native";

const DEFAULT_CHANNEL_ID = "default";
const NOTIFICATION_UNAVAILABLE_MESSAGE =
  "Notifikasi hanya tersedia di aplikasi Android atau iOS.";

function assertNotificationsSupported() {
  if (Platform.OS !== "android" && Platform.OS !== "ios") {
    throw new Error(NOTIFICATION_UNAVAILABLE_MESSAGE);
  }
}

async function setupAndroidChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL_ID, {
    name: "Notifikasi KampusCare",
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#fafafa",
  });
}

async function ensureNotificationPermission() {
  assertNotificationsSupported();

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    throw new Error(
      "Izin notifikasi belum diberikan. Aktifkan izin notifikasi untuk memasang pengingat."
    );
  }
}

export async function sendInstantNotification(): Promise<string> {
  await ensureNotificationPermission();
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "KampusCare",
      body: "Notifikasi lokal berhasil ditampilkan.",
      sound: "default",
    },
    trigger: null,
  });
}

export async function scheduleFiveSecondNotification(): Promise<string> {
  await ensureNotificationPermission();
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Cek laporanmu",
      body: "Lihat perkembangan laporan kerusakan yang kamu kirim.",
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
    },
  });
}

export async function scheduleDailyLunchReminder(): Promise<string> {
  await ensureNotificationPermission();
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Pengingat KampusCare",
      body: "Ada fasilitas rusak? Laporkan hari ini.",
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 12,
      minute: 0,
    },
  });
}

export async function completeMissionAndCancelAlert(
  notificationId: string
): Promise<void> {
  assertNotificationsSupported();
  await Notifications.cancelScheduledNotificationAsync(notificationId);
  Alert.alert("Pengingat dibatalkan", "Pengingat laporan yang dipilih telah dibatalkan.");
}

export async function cancelSpecificReminder(
  notificationId: string
): Promise<void> {
  assertNotificationsSupported();
  await Notifications.cancelScheduledNotificationAsync(notificationId);
  Alert.alert("Pengingat dibatalkan", "Pengingat yang dipilih telah dibatalkan.");
}

export async function clearAllReminders(): Promise<void> {
  assertNotificationsSupported();
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
  Alert.alert("Notifikasi dibersihkan", "Semua pengingat dan notifikasi telah dibersihkan.");
}

export async function setupDeviceAndChannel(): Promise<boolean> {
  if (Platform.OS !== "android" && Platform.OS !== "ios") {
    Alert.alert("Perangkat tidak didukung", NOTIFICATION_UNAVAILABLE_MESSAGE);
    return false;
  }

  if (Platform.OS === "android" && Constants.appOwnership === "expo") {
    Alert.alert(
      "Development build diperlukan",
      "Pendaftaran token push Android tidak tersedia di Expo Go. Gunakan development build untuk fitur ini."
    );
    return false;
  }

  if (!Device.isDevice) {
    Alert.alert(
      "Perangkat fisik diperlukan",
      "Pendaftaran token push harus dilakukan dari HP Android atau iPhone fisik."
    );
    return false;
  }

  try {
    await setupAndroidChannel();
    return true;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Channel notifikasi gagal disiapkan.";
    Alert.alert("Gagal menyiapkan notifikasi", message);
    return false;
  }
}

export async function fetchDevicePushToken(): Promise<string | null> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      Alert.alert(
        "Izin diperlukan",
        "Izinkan notifikasi agar perangkat dapat didaftarkan untuk push."
      );
      return null;
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;
    if (!projectId) {
      throw new Error(
        "EAS projectId belum dikonfigurasi. Siapkan proyek EAS sebelum mendaftarkan token push."
      );
    }

    const token = (
      await Notifications.getExpoPushTokenAsync({ projectId })
    ).data;
    console.log(token);
    return token;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Token push gagal didapatkan.";
    Alert.alert("Pendaftaran token gagal", message);
    return null;
  }
}

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  const isReady = await setupDeviceAndChannel();
  if (!isReady) return null;
  return fetchDevicePushToken();
}
