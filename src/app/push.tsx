import React, { useState } from "react";
import * as Clipboard from "expo-clipboard";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { registerForPushNotificationsAsync } from "../lib/notificationService";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { typography } from "../theme/typography";

type RegistrationStatus = "idle" | "loading" | "success" | "failure";

const STATUS_LABELS: Record<RegistrationStatus, string> = {
  idle: "Belum didaftarkan",
  loading: "Sedang mendaftarkan perangkat...",
  success: "Perangkat berhasil didaftarkan",
  failure: "Pendaftaran gagal. Periksa izin dan konfigurasi EAS.",
};

export default function PushTokenScreen() {
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [status, setStatus] = useState<RegistrationStatus>("idle");

  const handleRegister = async () => {
    if (status === "loading") return;
    setStatus("loading");
    setExpoPushToken(null);

    try {
      const token = await registerForPushNotificationsAsync();
      setExpoPushToken(token);
      setStatus(token ? "success" : "failure");
    } catch (error) {
      setStatus("failure");
      Alert.alert(
        "Pendaftaran token gagal",
        error instanceof Error ? error.message : "Silakan coba lagi."
      );
    }
  };

  const handleCopyToken = async () => {
    if (!expoPushToken) return;
    try {
      await Clipboard.setStringAsync(expoPushToken, {
        android: { isSensitive: true },
      });
      Alert.alert("Token disalin", "Token push telah disalin ke clipboard.");
    } catch (error) {
      Alert.alert(
        "Gagal menyalin token",
        error instanceof Error ? error.message : "Silakan coba lagi."
      );
    }
  };

  return (
    <SafeAreaView edges={["bottom"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.intro}>
          Daftarkan perangkat ini untuk mendapatkan token Expo Push.
        </Text>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Status pendaftaran</Text>
          <View
            accessibilityLiveRegion="polite"
            style={[
              styles.statusBox,
              status === "success" && styles.statusSuccess,
              status === "failure" && styles.statusFailure,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                status === "success" && styles.statusSuccessText,
                status === "failure" && styles.statusFailureText,
              ]}
            >
              {STATUS_LABELS[status]}
            </Text>
          </View>

          <Button
            label="Daftarkan perangkat"
            icon="phone-portrait-outline"
            onPress={() => void handleRegister()}
            loading={status === "loading"}
            disabled={status === "loading"}
          />

          {expoPushToken ? (
            <View style={styles.tokenContainer}>
              <Text style={styles.tokenLabel}>Expo Push Token</Text>
              <Text selectable style={styles.token}>
                {expoPushToken}
              </Text>
              <Button
                label="Salin Token"
                variant="secondary"
                icon="copy-outline"
                onPress={() => void handleCopyToken()}
              />
            </View>
          ) : null}
        </Card>

        <Text style={styles.note}>
          Gunakan HP fisik untuk pendaftaran. Android memerlukan development
          build untuk token push; Expo Go tetap dapat digunakan untuk notifikasi
          lokal.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    padding: spacing.screen,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  intro: { ...typography.body, color: colors.textBody },
  card: { gap: spacing.md },
  cardTitle: { ...typography.heading, color: colors.textStrong },
  statusBox: {
    borderRadius: spacing.radiusControl,
    backgroundColor: colors.fieldSurface,
    padding: spacing.md,
  },
  statusSuccess: {
    backgroundColor: colors.successSurface,
    borderWidth: 1,
    borderColor: colors.successBorder,
  },
  statusFailure: {
    backgroundColor: colors.errorSurface,
    borderWidth: 1,
    borderColor: colors.errorBorder,
  },
  statusText: { ...typography.body, color: colors.textBody },
  statusSuccessText: { color: colors.successText },
  statusFailureText: { color: colors.errorText },
  tokenContainer: {
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  tokenLabel: { ...typography.label, color: colors.textStrong },
  token: { ...typography.caption, color: colors.textBody },
  note: { ...typography.caption, color: colors.textMuted },
});
