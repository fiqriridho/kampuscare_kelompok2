import { Stack } from "expo-router";
import React from "react";
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import * as SplashScreen from "expo-splash-screen";
import { AuthProvider } from "../context/AuthContext";
import { ReportDraftProvider } from "../context/ReportDraftContext";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  React.useEffect(() => {
    if (fontsLoaded || fontError) void SplashScreen.hideAsync();
  }, [fontError, fontsLoaded]);

  return (
    <ReportDraftProvider>
      <AuthProvider>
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
            name="local"
            options={{
              title: "Notifikasi & Pengingat",
            }}
          />
          <Stack.Screen
            name="push"
            options={{
              title: "Token Push",
            }}
          />
        </Stack>
      </AuthProvider>
    </ReportDraftProvider>
  );
}
