import { Stack, useRouter } from "expo-router";
import React from "react";
import { Platform } from "react-native";
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import * as Notifications from "expo-notifications";
import * as SplashScreen from "expo-splash-screen";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { ReportDraftProvider } from "../context/ReportDraftContext";
import {
  registerForPushNotificationsAsync,
  savePushTokenToSupabase,
} from "../services/pushNotificationService";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

function PushTokenRegistrar() {
  const { isAuthenticated, isReady, userId } = useAuth();
  const registeredUserRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!isReady || !isAuthenticated || !userId || Platform.OS === "web") {
      // Token is deleted on sign-out; re-register on next sign-in.
      if (isReady && !isAuthenticated) registeredUserRef.current = null;
      return;
    }
    if (registeredUserRef.current === userId) return;
    registeredUserRef.current = userId;

    void registerForPushNotificationsAsync()
      .then((result) => {
        if (result.token) {
          return savePushTokenToSupabase(userId, result.token);
        }
        return undefined;
      })
      .catch(() => {
        // Non-blocking: auto-register may fail in Expo Go / simulator.
      });
  }, [isAuthenticated, isReady, userId]);

  return null;
}

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const router = useRouter();
  const lastHandledResponseRef = React.useRef<string | null>(null);
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  React.useEffect(() => {
    if (fontsLoaded || fontError) void SplashScreen.hideAsync();
  }, [fontError, fontsLoaded]);

  const routeFromNotification = React.useCallback(
    (data?: Record<string, unknown>) => {
      const screen = typeof data?.screen === "string" ? data.screen : "";
      const id =
        data?.id !== undefined && data?.id !== null
          ? String(data.id).trim()
          : "";

      if (screen === "/lacak-pelaporan") {
        router.push("/lacak-pelaporan");
        return;
      }

      if (screen === "/push") {
        router.push("/push");
        return;
      }

      if (screen === "/detail-laporan" && id) {
        router.push({
          pathname: "/detail-laporan",
          params: { id },
        });
      }
    },
    [router]
  );

  React.useEffect(() => {
    if (Platform.OS === "web") return undefined;

    let isMounted = true;

    const handleNotificationResponse = (
      response: Notifications.NotificationResponse | null
    ) => {
      if (!response) return;

      const identifier = response.notification.request.identifier;
      const date = response.notification.date;
      const responseKey = `${identifier}:${date}`;

      if (lastHandledResponseRef.current === responseKey) return;
      lastHandledResponseRef.current = responseKey;

      const payload = response.notification.request.content.data;
      const data =
        payload && typeof payload === "object"
          ? (payload as Record<string, unknown>)
          : undefined;

      routeFromNotification(data);
    };

    const receivedSubscription = Notifications.addNotificationReceivedListener(
      (notification) => {
        if (__DEV__) {
          console.log(
            "[notification:foreground]",
            notification.request.identifier,
            notification.request.content.title
          );
        }
      }
    );

    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener(
        handleNotificationResponse
      );

    void Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (isMounted && response) {
          handleNotificationResponse(response);
        }
      })
      .catch(() => {
        // Ignore cold-start notification read failures.
      });

    return () => {
      isMounted = false;
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, [routeFromNotification]);

  return (
    <ReportDraftProvider>
      <AuthProvider>
        <PushTokenRegistrar />
        <Stack
          screenOptions={{
            headerStyle: {
              backgroundColor: colors.primary800,
            },
            headerTintColor: colors.surface,
            headerTitleStyle: {
              ...typography.heading,
            },
            headerShadowVisible: false,
            contentStyle: {
              backgroundColor: colors.background,
            },
          }}
        >
          <Stack.Screen
            name="(tabs)"
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="index"
            options={{
              title: "KampusCare",
            }}
          />
          <Stack.Screen
            name="login"
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="signup"
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="detail-ruangan"
            options={{
              title: "Detail Ruangan",
            }}
          />
          <Stack.Screen
            name="detail-lokasi"
            options={{
              title: "Detail Lokasi",
            }}
          />
          <Stack.Screen
            name="laporan-kerusakan"
            options={{
              title: "Laporan Kerusakan",
            }}
          />
          <Stack.Screen
            name="riwayat-pelaporan"
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="lacak-pelaporan"
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="detail-laporan"
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="push"
            options={{
              headerShown: false,
            }}
          />
        </Stack>
      </AuthProvider>
    </ReportDraftProvider>
  );
}
