import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ASYNC_PREFERENCES_KEY } from '../constants/storage';
import logger from '../utils/logger';

const DEFAULT_PREFERENCES = {
  displayName: '',
  theme: 'light', // 'light' | 'dark'
  notificationsEnabled: true,
};

const LIGHT_COLORS = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  textPrimary: '#1E293B',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  accent: '#4F46E5',
  error: '#B91C1C',
  onAccent: '#FFFFFF',
};

const DARK_COLORS = {
  background: '#0F172A',
  surface: '#1E293B',
  surfaceAlt: '#334155',
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  border: '#334155',
  accent: '#818CF8',
  error: '#FCA5A5',
  onAccent: '#0F172A',
};

const AppStateContext = createContext(null);

export function AppStateProvider({ children }) {
  // Global State (Task 01)
  const [displayName, setDisplayName] = useState(DEFAULT_PREFERENCES.displayName);
  const [theme, setTheme] = useState(DEFAULT_PREFERENCES.theme);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    DEFAULT_PREFERENCES.notificationsEnabled
  );
  const [isHydrated, setIsHydrated] = useState(false);

  // App Lifecycle State (Task 03)
  const [appState, setAppState] = useState(AppState.currentState || 'active');
  const [lastBackgroundAt, setLastBackgroundAt] = useState(null);
  const [lifecycleHistory, setLifecycleHistory] = useState([
    {
      state: AppState.currentState || 'active',
      at: new Date().toISOString(),
    },
  ]);

  const appStateRef = useRef(AppState.currentState || 'active');
  const foregroundCallbacksRef = useRef(new Set());
  const prefsRef = useRef({ displayName, theme, notificationsEnabled });

  useEffect(() => {
    prefsRef.current = { displayName, theme, notificationsEnabled };
  }, [displayName, theme, notificationsEnabled]);

  // Task 02: Hydration saat aplikasi dimulai
  useEffect(() => {
    let isMounted = true;

    async function hydratePreferences() {
      try {
        const raw = await AsyncStorage.getItem(ASYNC_PREFERENCES_KEY);
        if (!raw || !isMounted) return;

        const parsed = JSON.parse(raw);
        if (typeof parsed.displayName === 'string') {
          setDisplayName(parsed.displayName);
        }
        if (parsed.theme === 'light' || parsed.theme === 'dark') {
          setTheme(parsed.theme);
        }
        if (typeof parsed.notificationsEnabled === 'boolean') {
          setNotificationsEnabled(parsed.notificationsEnabled);
        }
      } catch (error) {
        logger.warn('Gagal memulihkan preferensi dari AsyncStorage:', error);
      } finally {
        if (isMounted) {
          setIsHydrated(true);
        }
      }
    }

    hydratePreferences();

    return () => {
      isMounted = false;
    };
  }, []);

  // Task 02: Persist otomatis setiap ada perubahan preferensi setelah hydration selesai
  const persistPreferences = useCallback(async (nextPrefs) => {
    try {
      await AsyncStorage.setItem(ASYNC_PREFERENCES_KEY, JSON.stringify(nextPrefs));
    } catch (error) {
      logger.warn('Gagal menyimpan preferensi ke AsyncStorage:', error);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    persistPreferences({
      displayName,
      theme,
      notificationsEnabled,
    });
  }, [displayName, theme, notificationsEnabled, isHydrated, persistPreferences]);

  // Task 03: Pantau AppState ('active' | 'inactive' | 'background') + cleanup
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      const prevAppState = appStateRef.current;
      appStateRef.current = nextAppState;
      setAppState(nextAppState);

      const nowIso = new Date().toISOString();
      setLifecycleHistory((prev) => [{ state: nextAppState, at: nowIso }, ...prev].slice(0, 6));

      if (nextAppState === 'background' || nextAppState === 'inactive') {
        setLastBackgroundAt(nowIso);
        // Pastikan preferensi terbaru tersimpan sebelum aplikasi masuk background
        persistPreferences(prefsRef.current);
      }

      if (
        (prevAppState === 'background' || prevAppState === 'inactive') &&
        nextAppState === 'active'
      ) {
        foregroundCallbacksRef.current.forEach((cb) => {
          try {
            cb();
          } catch (err) {
            logger.warn('Callback foreground gagal:', err);
          }
        });
      }
    });

    return () => {
      subscription.remove();
    };
  }, [persistPreferences]);

  const registerForegroundCallback = useCallback((callback) => {
    foregroundCallbacksRef.current.add(callback);
    return () => {
      foregroundCallbacksRef.current.delete(callback);
    };
  }, []);

  const updateDisplayName = useCallback((nextName) => {
    setDisplayName(String(nextName ?? '').trim());
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleNotifications = useCallback(() => {
    setNotificationsEnabled((prev) => !prev);
  }, []);

  const resetPreferences = useCallback(async () => {
    setDisplayName(DEFAULT_PREFERENCES.displayName);
    setTheme(DEFAULT_PREFERENCES.theme);
    setNotificationsEnabled(DEFAULT_PREFERENCES.notificationsEnabled);
    try {
      await AsyncStorage.removeItem(ASYNC_PREFERENCES_KEY);
    } catch (error) {
      logger.warn('Gagal menghapus preferensi dari AsyncStorage:', error);
    }
  }, []);

  const isDark = theme === 'dark';
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  const value = useMemo(
    () => ({
      displayName,
      theme,
      isDark,
      colors,
      notificationsEnabled,
      isHydrated,
      appState,
      lastBackgroundAt,
      lifecycleHistory,
      updateDisplayName,
      setTheme,
      toggleTheme,
      toggleNotifications,
      resetPreferences,
      registerForegroundCallback,
    }),
    [
      displayName,
      theme,
      isDark,
      colors,
      notificationsEnabled,
      isHydrated,
      appState,
      lastBackgroundAt,
      lifecycleHistory,
      updateDisplayName,
      toggleTheme,
      toggleNotifications,
      resetPreferences,
      registerForegroundCallback,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error('useAppState harus digunakan di dalam AppStateProvider.');
  }
  return context;
}
