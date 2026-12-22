import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { SECURE_TOKEN_KEY } from '../constants/storage';
import logger from '../utils/logger';

// ============================================================================
// HELPER SECURE STORE (ANDROID & IOS NATIVE) & IN-MEMORY WEB FALLBACK
// ============================================================================
// In-memory fallback token KHUSUS untuk Expo Web (Development & Demo saja).
// Menggunakan variabel memori runtime murni (bukan localStorage/AsyncStorage)
// untuk memastikan token tidak disimpan ke penyimpanan tidak aman.
let webSessionToken = null;

export const saveAuthToken = async (token) => {
  try {
    if (Platform.OS !== 'web') {
      const isAvailable = await SecureStore.isAvailableAsync();
      if (isAvailable) {
        await SecureStore.setItemAsync(SECURE_TOKEN_KEY, token);
        return;
      }
    }
    // Fallback murni in-memory pada web development/demo (TIDAK menyentuh localStorage atau AsyncStorage)
    webSessionToken = token;
  } catch (error) {
    logger.error('Gagal menyimpan token ke SecureStore', error);
  }
};

export const getAuthToken = async () => {
  try {
    if (Platform.OS !== 'web') {
      const isAvailable = await SecureStore.isAvailableAsync();
      if (isAvailable) {
        return await SecureStore.getItemAsync(SECURE_TOKEN_KEY);
      }
    }
    // Fallback murni in-memory pada web development/demo
    return webSessionToken;
  } catch (error) {
    logger.error('Gagal mengambil token dari SecureStore', error);
    return null;
  }
};

export const removeAuthToken = async () => {
  try {
    if (Platform.OS !== 'web') {
      const isAvailable = await SecureStore.isAvailableAsync();
      if (isAvailable) {
        await SecureStore.deleteItemAsync(SECURE_TOKEN_KEY);
      }
    }
    webSessionToken = null;
  } catch (error) {
    logger.error('Gagal menghapus token dari SecureStore', error);
  }
};
