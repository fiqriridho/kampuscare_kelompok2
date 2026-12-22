import { useState, useEffect, useRef, useCallback } from 'react';
import { Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ASYNC_PROFILE_KEY } from '../constants/storage';
import { API_ENDPOINTS } from '../constants/api';
import apiClient, { ApiError } from '../services/apiClient';
import { saveAuthToken, getAuthToken, removeAuthToken } from '../services/tokenStorage';
import authHandler from '../services/authHandler';
import { unregisterPushToken } from '../services/notificationService';
import logger from '../utils/logger';

export const showAlert = (title, message) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

const readCachedProfile = async () => {
  try {
    const stored = await AsyncStorage.getItem(ASYNC_PROFILE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch (error) {
    logger.warn('Gagal membaca profil cache:', error);
    return null;
  }
};

const getAuthErrorMessage = (error) =>
  error instanceof ApiError && error.message
    ? error.message
    : 'Terjadi kesalahan. Silakan coba lagi.';

// ============================================================================
// CUSTOM HOOK: useAuth
// ============================================================================
export const useAuth = () => {
  // Navigation & Authentication States
  const [activeTab, setActiveTab] = useState('Home');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingSession, setIsLoadingSession] = useState(true);

  // Auth UI States
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Login Form States
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register Form States
  const [regName, setRegName] = useState('');
  const [regNim, setRegNim] = useState('');
  const [regMajor, setRegMajor] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Non-sensitive App Data (Disinkronkan dengan AsyncStorage)
  const [userProfile, setUserProfile] = useState(null);

  const isMountedRef = useRef(true);
  const sessionControllerRef = useRef(null);

  // Hapus token + profil cache, lalu reset state auth.
  const clearSession = useCallback(async () => {
    await removeAuthToken();
    await AsyncStorage.removeItem(ASYNC_PROFILE_KEY).catch((error) => {
      logger.warn('Gagal menghapus profil cache:', error);
    });
    if (isMountedRef.current) {
      setUserProfile(null);
      setIsAuthenticated(false);
      setActiveTab('Home');
    }
  }, []);

  // ----------------------------------------------------
  // 1. VALIDASI SESI: OTENTIKASI BERGANTUNG PADA SESSION/TOKEN
  // ----------------------------------------------------
  // Aplikasi TIDAK menganggap user authenticated hanya karena data profile ada di AsyncStorage.
  // Status login WAJIB divalidasi dari ketersediaan session token di SecureStore.
  const checkActiveSession = useCallback(async () => {
    sessionControllerRef.current?.abort();
    const controller = new AbortController();
    sessionControllerRef.current = controller;
    const isStale = () => !isMountedRef.current || controller.signal.aborted;

    try {
      setIsLoadingSession(true);

      // Langkah 1: Cek apakah token sesi ada di SecureStore (atau in-memory web)
      const token = await getAuthToken();
      if (isStale()) return;

      // VALIDASI KRUSIAL: Jika token tidak ada / kosong, user TIDAK authenticated
      if (!token || typeof token !== 'string' || token.trim() === '') {
        setIsAuthenticated(false);
        return;
      }

      // Langkah 2: Verifikasi token ke endpoint backend (GET /api/auth/me)
      try {
        const data = await apiClient.get(API_ENDPOINTS.ME, {
          signal: controller.signal,
          emit401: false,
        });
        if (isStale()) return;

        if (!data?.user) {
          throw new ApiError('Respons server tidak valid.', 0);
        }

        setUserProfile(data.user);
        await AsyncStorage.setItem(ASYNC_PROFILE_KEY, JSON.stringify(data.user));
        if (isStale()) return;
        setIsAuthenticated(true);
      } catch (error) {
        if (error?.name === 'AbortError' || isStale()) return;

        // Backend menolak token (Unauthorized / Expired / Blacklisted / user dihapus)
        if ([401, 403, 404].includes(error?.status)) {
          logger.warn('Sesi tidak valid atau telah kedaluwarsa di backend. Membersihkan sesi.');
          await clearSession();
          return;
        }

        // Server tidak tersedia (offline / timeout / 5xx): token dipertahankan.
        logger.warn('Tidak dapat memverifikasi sesi ke server:', error);
        const cachedProfile = await readCachedProfile();
        if (isStale()) return;

        if (cachedProfile) {
          setUserProfile(cachedProfile);
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
          setAuthError('Server tidak dapat dihubungi. Silakan coba lagi.');
        }
      }
    } catch (error) {
      if (error?.name === 'AbortError' || isStale()) return;
      logger.error('Error saat verifikasi sesi', error);
      setIsAuthenticated(false);
    } finally {
      if (sessionControllerRef.current === controller) {
        sessionControllerRef.current = null;
        if (isMountedRef.current) {
          setIsLoadingSession(false);
        }
      }
    }
  }, [clearSession]);

  useEffect(() => {
    isMountedRef.current = true;
    checkActiveSession();

    // Subscribe ke event 401 Unauthorized terpusat
    const unsubscribe401 = authHandler.on401(async () => {
      logger.warn('Menerima event 401 Unauthorized: Sesi kedaluwarsa, membersihkan auth state.');
      await clearSession();
      if (isMountedRef.current) {
        setAuthError('Sesi telah kedaluwarsa. Silakan login kembali.');
      }
    });

    return () => {
      isMountedRef.current = false;
      sessionControllerRef.current?.abort();
      unsubscribe401();
    };
  }, [checkActiveSession, clearSession]);

  // ----------------------------------------------------
  // 2. LOGIKA LOGIN & VALIDASI
  // ----------------------------------------------------
  const handleLogin = async () => {
    setAuthError('');
    setAuthSuccess('');

    const emailTrimmed = loginEmail.trim();
    const passwordTrimmed = loginPassword.trim();

    // Validasi 1: Input Kosong
    if (!emailTrimmed || !passwordTrimmed) {
      setAuthError('Email dan kata sandi wajib diisi!');
      return;
    }

    // Validasi 2: Format Email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailTrimmed)) {
      setAuthError('Format email tidak valid (contoh: user@kampuscare.ac.id)!');
      return;
    }

    setIsSubmitting(true);

    try {
      const data = await apiClient.post(
        API_ENDPOINTS.LOGIN,
        { email: emailTrimmed, password: passwordTrimmed },
        { emit401: false }
      );

      if (!data?.token || !data?.user) {
        setAuthError('Respons server tidak valid. Silakan coba lagi.');
        return;
      }

      // 1. Simpan token JWT ke SecureStore (native) atau in-memory (web)
      await saveAuthToken(data.token);

      // 2. Simpan profil user non-sensitif ke AsyncStorage
      await AsyncStorage.setItem(ASYNC_PROFILE_KEY, JSON.stringify(data.user));

      // Update state aplikasi
      setUserProfile(data.user);
      setIsAuthenticated(true);
      setActiveTab('Home');

      // Reset form login
      setLoginEmail('');
      setLoginPassword('');
    } catch (error) {
      logger.error('Error saat proses autentikasi', error);
      if (error instanceof ApiError && error.status === 401 && !error.data?.error) {
        setAuthError('Email atau kata sandi salah. Silakan periksa kembali!');
      } else {
        setAuthError(getAuthErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // ----------------------------------------------------
  // 3. LOGIKA REGISTER & VALIDASI
  // ----------------------------------------------------
  const handleRegister = async () => {
    setAuthError('');
    setAuthSuccess('');

    const nameTrimmed = regName.trim();
    const nimTrimmed = regNim.trim();
    const majorTrimmed = regMajor.trim();
    const emailTrimmed = regEmail.trim();
    const passwordTrimmed = regPassword.trim();
    const confirmPasswordTrimmed = regConfirmPassword.trim();

    // Validasi 1: Input Kosong
    if (
      !nameTrimmed ||
      !nimTrimmed ||
      !majorTrimmed ||
      !emailTrimmed ||
      !passwordTrimmed ||
      !confirmPasswordTrimmed
    ) {
      setAuthError('Semua kolom pendaftaran wajib diisi!');
      return;
    }

    // Validasi 2: Format Email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailTrimmed)) {
      setAuthError('Format email tidak valid (contoh: nama@kampuscare.ac.id)!');
      return;
    }

    // Validasi 3: Panjang Kata Sandi Minimal 6 Karakter
    if (passwordTrimmed.length < 6) {
      setAuthError('Kata sandi harus memiliki minimal 6 karakter!');
      return;
    }

    // Validasi 4: Konfirmasi Kata Sandi
    if (passwordTrimmed !== confirmPasswordTrimmed) {
      setAuthError('Konfirmasi kata sandi tidak cocok!');
      return;
    }

    setIsSubmitting(true);

    try {
      const data = await apiClient.post(
        API_ENDPOINTS.REGISTER,
        {
          name: nameTrimmed,
          nim: nimTrimmed,
          major: majorTrimmed,
          email: emailTrimmed,
          password: passwordTrimmed,
        },
        { emit401: false }
      );

      if (!data?.token || !data?.user) {
        setAuthError('Respons server tidak valid. Silakan coba lagi.');
        return;
      }

      // 1. Simpan token JWT dari backend ke SecureStore (native) / in-memory (web)
      await saveAuthToken(data.token);

      // 2. Simpan profil non-sensitif ke AsyncStorage
      await AsyncStorage.setItem(ASYNC_PROFILE_KEY, JSON.stringify(data.user));

      setUserProfile(data.user);
      setIsAuthenticated(true);
      setActiveTab('Home');

      // Reset form registrasi
      setRegName('');
      setRegNim('');
      setRegMajor('');
      setRegEmail('');
      setRegPassword('');
      setRegConfirmPassword('');

      showAlert('Registrasi Berhasil', `Selamat datang di KampusCare, ${data.user.name}!`);
    } catch (error) {
      logger.error('Error saat proses pendaftaran', error);
      if (error instanceof ApiError && error.status === 409) {
        setAuthError('Email atau NIM sudah terdaftar. Silakan langsung masuk!');
      } else {
        setAuthError(getAuthErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // ----------------------------------------------------
  // 4. LOGIKA LOGOUT: HAPUS TOKEN DARI SECURESTORE & RESET SESSION
  // ----------------------------------------------------
  const handleLogout = async () => {
    const performLogoutAction = async () => {
      // 1. Hapus push token selagi JWT masih aktif (kegagalan tidak menghalangi logout)
      await unregisterPushToken();

      // 2. Cabut token di backend (blacklist). Kegagalan tidak menghalangi logout lokal.
      try {
        await apiClient.post(API_ENDPOINTS.LOGOUT, null, { emit401: false });
      } catch (error) {
        logger.warn('Gagal memanggil endpoint logout backend:', error);
      }

      // 2. Hapus token + profil cache, reset state auth
      await clearSession();
      if (isMountedRef.current) {
        setAuthMode('login');
        setAuthError('');
        setAuthSuccess('');
      }

      showAlert('Logout Berhasil', 'Anda telah keluar dari akun.');
    };

    if (Platform.OS === 'web') {
      const confirmLogout = window.confirm('Apakah Anda yakin ingin keluar dari akun KampusCare?');
      if (confirmLogout) {
        await performLogoutAction();
      }
    } else {
      Alert.alert(
        'Konfirmasi Logout',
        'Apakah Anda yakin ingin keluar dari akun KampusCare?',
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Keluar',
            style: 'destructive',
            onPress: performLogoutAction,
          },
        ]
      );
    }
  };

  // Bantuan isi akun demo (hanya aktif saat mode development)
  const handleFillDemoAccount = (role = 'mahasiswa') => {
    if (!__DEV__) return;
    if (role === 'admin') {
      setLoginEmail('admin@kampuscare.ac.id');
      setLoginPassword('admin123');
    } else {
      setLoginEmail('mahasiswa@kampuscare.ac.id');
      setLoginPassword('password123');
    }
    setAuthError('');
  };

  return {
    // Navigation & Auth States
    activeTab,
    setActiveTab,
    isAuthenticated,
    isLoadingSession,
    authMode,
    setAuthMode,
    authError,
    setAuthError,
    authSuccess,
    setAuthSuccess,
    isSubmitting,

    // Form States & Setters
    loginEmail,
    setLoginEmail,
    loginPassword,
    setLoginPassword,
    regName,
    setRegName,
    regNim,
    setRegNim,
    regMajor,
    setRegMajor,
    regEmail,
    setRegEmail,
    regPassword,
    setRegPassword,
    regConfirmPassword,
    setRegConfirmPassword,

    // Data States
    userProfile,

    // Handlers
    checkActiveSession,
    handleLogin,
    handleRegister,
    handleLogout,
    handleFillDemoAccount,
    showAlert,
  };
};

export default useAuth;
