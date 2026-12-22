import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import Constants from 'expo-constants';
import { isRunningInExpoGo } from 'expo';
import { API_ENDPOINTS } from '../constants/api';
import apiClient from './apiClient';
import logger from '../utils/logger';

export const NOTIFICATION_CHANNELS = {
  REPORT_STATUS: 'report-status',
  NEW_REPORT: 'new-report',
};

let currentPushToken = null;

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

/**
 * Mengambil Expo Push Token dan mendaftarkannya ke backend POST /api/push/token.
 * Gagal diam-diam (log warning) agar tidak memblokir login/beranda.
 */
export async function registerPushToken() {
  if (Platform.OS === 'web') {
    return null;
  }

  // Remote push di Android Expo Go tidak didukung penuh pada SDK terbaru
  if (Platform.OS === 'android' && isRunningInExpoGo()) {
    return null;
  }

  try {
    await createNotificationChannels();

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      ({ status } = await Notifications.requestPermissionsAsync());
    }

    if (status !== 'granted') {
      return null;
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ||
      Constants.easConfig?.projectId;

    if (!projectId) {
      logger.warn('EAS projectId tidak ditemukan; registrasi push token dilewati.');
      return null;
    }

    const tokenResponse = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenResponse?.data;
    if (!token) {
      return null;
    }

    currentPushToken = token;
    await apiClient.post(
      API_ENDPOINTS.PUSH_TOKEN,
      { token, platform: Platform.OS },
      { emit401: false }
    );
    return token;
  } catch (error) {
    logger.warn('Gagal mendaftarkan Expo push token:', error);
    return null;
  }
}

/**
 * Menghapus Expo Push Token dari backend DELETE /api/push/token sebelum logout.
 */
export async function unregisterPushToken() {
  if (Platform.OS === 'web') {
    return;
  }

  const token = currentPushToken;
  try {
    await apiClient.delete(
      API_ENDPOINTS.PUSH_TOKEN,
      token ? { token } : null,
      { emit401: false }
    );
  } catch (error) {
    logger.warn('Gagal menghapus Expo push token:', error);
  } finally {
    currentPushToken = null;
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
