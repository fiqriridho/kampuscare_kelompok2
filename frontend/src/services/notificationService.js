import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { isRunningInExpoGo } from 'expo';

export const NOTIFICATION_CHANNELS = {
  REPORT_STATUS: 'report-status',
  NEW_REPORT: 'new-report',
};

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function createNotificationChannels() {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.REPORT_STATUS, {
    name: 'Status Laporan',
    importance: AndroidImportance.HIGH,
  });
  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNELS.NEW_REPORT, {
    name: 'Laporan Baru',
    importance: AndroidImportance.HIGH,
  });
}

/**
 * Menyiapkan notifikasi lokal: channel Android + izin notifikasi.
 * Push remote dinonaktifkan (backend belum memiliki /api/push/token dan FCM/projectId belum ada).
 */
export async function prepareLocalNotifications() {
  if (Platform.OS === 'web') {
    return;
  }

  const isAndroidExpoGo = Platform.OS === 'android' && isRunningInExpoGo();
  if (!isAndroidExpoGo) {
    await createNotificationChannels();
  }

  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    await Notifications.requestPermissionsAsync();
  }
}

export async function scheduleReportSuccessNotification(reportId) {
  if (Platform.OS === 'web') {
    return null;
  }

  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    ({ status } = await Notifications.requestPermissionsAsync());
  }

  if (status !== 'granted') {
    throw new Error('Izin notifikasi diperlukan untuk menampilkan notifikasi laporan.');
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Laporan Berhasil Dikirim',
      body: 'Ketuk untuk melihat detail laporan Anda.',
      data: { screen: 'ReportDetail', id: reportId },
    },
    trigger: null,
  });
}
