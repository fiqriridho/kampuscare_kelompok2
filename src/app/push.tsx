import React, { useEffect, useState } from "react";
import {
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Redirect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { Banner } from "../components/ui/Banner";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import {
  cancelDailyReminder,
  isDailyReminderScheduled,
  scheduleDailyReminder,
  scheduleTestLocalNotification,
} from "../services/localNotificationService";
import {
  getEasProjectId,
  registerForPushNotificationsAsync,
  savePushTokenToSupabase,
  sendRemotePushTest,
} from "../services/pushNotificationService";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { typography } from "../theme/typography";

type TargetScreen = "/lacak-pelaporan" | "/push";

export default function PushNotificationScreen() {
  const router = useRouter();
  const { userId, isReady, isAuthenticated } = useAuth();

  const [expoPushToken, setExpoPushToken] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [projectId, setProjectId] = useState<string | null>(getEasProjectId());
  const [isRegistering, setIsRegistering] = useState(false);
  const [isSavingToken, setIsSavingToken] = useState(false);
  const [isSendingPush, setIsSendingPush] = useState(false);
  const [isDailyEnabled, setIsDailyEnabled] = useState(false);
  const [isTogglingDaily, setIsTogglingDaily] = useState(false);
  const [isSchedulingQuick, setIsSchedulingQuick] = useState(false);

  const [pushTitle, setPushTitle] = useState("Uji Remote Push KampusCare");
  const [pushBody, setPushBody] = useState(
    "Ketuk notifikasi ini untuk membuka halaman tujuan."
  );
  const [targetScreen, setTargetScreen] =
    useState<TargetScreen>("/lacak-pelaporan");

  const [feedback, setFeedback] = useState<{
    variant: "success" | "error" | "info";
    message: string;
  } | null>(null);
  const [lastForeground, setLastForeground] = useState<string>("");
  const [lastApiResponse, setLastApiResponse] = useState<string>("");

  useEffect(() => {
    let active = true;
    void isDailyReminderScheduled().then((scheduled) => {
      if (active) setIsDailyEnabled(scheduled);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (Platform.OS === "web") return undefined;

    const subscription = Notifications.addNotificationReceivedListener(
      (notification) => {
        const title = notification.request.content.title ?? "(tanpa judul)";
        const body = notification.request.content.body ?? "";
        const time = new Date().toLocaleTimeString("id-ID");
        setLastForeground(`[${time}] ${title}${body ? ` — ${body}` : ""}`);
      }
    );

    return () => subscription.remove();
  }, []);

  const handleRegisterToken = async () => {
    setIsRegistering(true);
    setFeedback(null);
    try {
      const result = await registerForPushNotificationsAsync();
      setProjectId(result.projectId);
      if (!result.token) {
        setFeedback({
          variant: "error",
          message: result.error ?? "Gagal mendapatkan Expo Push Token.",
        });
        return;
      }

      setExpoPushToken(result.token);
      setTokenInput(result.token);

      if (userId) {
        const saved = await savePushTokenToSupabase(userId, result.token);
        if (saved.ok) {
          setFeedback({
            variant: "success",
            message: "Token berhasil diambil dan disimpan ke Supabase.",
          });
        } else {
          setFeedback({
            variant: "info",
            message: `Token berhasil diambil, tetapi gagal disimpan ke DB: ${saved.error}`,
          });
        }
      } else {
        setFeedback({
          variant: "success",
          message: "Token berhasil diambil.",
        });
      }
    } finally {
      setIsRegistering(false);
    }
  };

  const handleSaveToken = async () => {
    const token = (expoPushToken || tokenInput).trim();
    if (!userId || !token) {
      setFeedback({
        variant: "error",
        message: "Pastikan sudah masuk dan token sudah tersedia.",
      });
      return;
    }

    setIsSavingToken(true);
    setFeedback(null);
    try {
      const saved = await savePushTokenToSupabase(userId, token);
      if (saved.ok) {
        setFeedback({
          variant: "success",
          message: "Token berhasil disimpan ke tabel push_tokens.",
        });
      } else {
        setFeedback({
          variant: "error",
          message: saved.error ?? "Gagal menyimpan token ke Supabase.",
        });
      }
    } finally {
      setIsSavingToken(false);
    }
  };

  const handleCopyToken = async () => {
    const token = (expoPushToken || tokenInput).trim();
    if (!token) return;
    await Clipboard.setStringAsync(token);
    setFeedback({
      variant: "success",
      message: "Expo Push Token disalin ke clipboard.",
    });
  };

  const handleShareToken = async () => {
    const token = (expoPushToken || tokenInput).trim();
    if (!token) return;
    await Share.share({ message: token, title: "Expo Push Token" });
  };

  const handleSendRemotePush = async () => {
    const to = tokenInput.trim() || expoPushToken.trim();
    if (!to) {
      setFeedback({
        variant: "error",
        message: "Isi atau ambil Expo Push Token terlebih dahulu.",
      });
      return;
    }

    setIsSendingPush(true);
    setFeedback(null);
    setLastApiResponse("");
    try {
      const result = await sendRemotePushTest({
        to,
        title: pushTitle,
        body: pushBody,
        data: { screen: targetScreen },
      });

      setLastApiResponse(result.responseText || result.error || "");
      if (result.ok) {
        setFeedback({
          variant: "success",
          message: result.ticketId
            ? `Uji push terkirim (ticket: ${result.ticketId}).`
            : "Uji push berhasil dikirim ke Expo Push Service.",
        });
      } else {
        setFeedback({
          variant: "error",
          message: result.error ?? "Gagal mengirim uji remote push.",
        });
      }
    } finally {
      setIsSendingPush(false);
    }
  };

  const handleQuickLocalTest = async () => {
    setIsSchedulingQuick(true);
    setFeedback(null);
    try {
      const id = await scheduleTestLocalNotification(5);
      if (id) {
        setFeedback({
          variant: "success",
          message: "Notifikasi lokal dijadwalkan dalam 5 detik.",
        });
      } else {
        setFeedback({
          variant: "error",
          message:
            Platform.OS === "web"
              ? "Notifikasi lokal tidak didukung di web."
              : "Izin notifikasi belum diberikan.",
        });
      }
    } finally {
      setIsSchedulingQuick(false);
    }
  };

  const handleToggleDailyReminder = async () => {
    setIsTogglingDaily(true);
    setFeedback(null);
    try {
      if (isDailyEnabled) {
        await cancelDailyReminder();
        setIsDailyEnabled(false);
        setFeedback({
          variant: "info",
          message: "Pengingat harian 08:00 dibatalkan.",
        });
      } else {
        const id = await scheduleDailyReminder(8, 0);
        if (id) {
          setIsDailyEnabled(true);
          setFeedback({
            variant: "success",
            message: "Pengingat harian aktif setiap pukul 08:00.",
          });
        } else {
          setFeedback({
            variant: "error",
            message:
              Platform.OS === "web"
                ? "Pengingat harian tidak didukung di web."
                : "Izin notifikasi belum diberikan.",
          });
        }
      }
    } finally {
      setIsTogglingDaily(false);
    }
  };

  if (!isReady) return null;
  if (!isAuthenticated) return <Redirect href="/login" />;

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            style={styles.backButton}
          >
            <Ionicons name="chevron-back" size={24} color={colors.textStrong} />
          </TouchableOpacity>
          <Text style={styles.title}>Notifikasi & Push</Text>
        </View>

        {feedback ? (
          <Banner
            variant={feedback.variant === "success" ? "info" : feedback.variant}
            message={feedback.message}
          />
        ) : null}

        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>1. Pendaftaran Expo Push Token</Text>
          <Text style={styles.metaText}>
            Perangkat fisik: {Device.isDevice ? "Ya" : "Tidak (simulator/web)"} ·
            EAS Project ID: {projectId ?? "belum diset"}
          </Text>
          {expoPushToken ? (
            <View style={styles.tokenBox}>
              <Text selectable style={styles.tokenText}>
                {expoPushToken}
              </Text>
            </View>
          ) : null}
          <View style={styles.buttonGroup}>
            <Button
              label="Daftar / Ambil Push Token"
              icon="notifications-outline"
              onPress={() => void handleRegisterToken()}
              loading={isRegistering}
              disabled={isRegistering}
            />
            {expoPushToken ? (
              <>
                <Button
                  label="Salin Token"
                  variant="secondary"
                  icon="copy-outline"
                  onPress={() => void handleCopyToken()}
                />
                <Button
                  label="Bagikan Token"
                  variant="secondary"
                  icon="share-outline"
                  onPress={() => void handleShareToken()}
                />
                <Button
                  label="Simpan Ulang ke Supabase"
                  variant="secondary"
                  icon="cloud-upload-outline"
                  onPress={() => void handleSaveToken()}
                  loading={isSavingToken}
                  disabled={isSavingToken}
                />
              </>
            ) : null}
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>2. Uji Remote Push (Expo API)</Text>
          <TextInput
            value={tokenInput}
            onChangeText={setTokenInput}
            placeholder="ExponentPushToken[xxxxxxxx]"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
          <TextInput
            value={pushTitle}
            onChangeText={setPushTitle}
            placeholder="Judul notifikasi"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
          <TextInput
            value={pushBody}
            onChangeText={setPushBody}
            placeholder="Isi pesan notifikasi"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
          <View style={styles.chipRow}>
            {(["/lacak-pelaporan", "/push"] as TargetScreen[]).map((route) => {
              const active = targetScreen === route;
              return (
                <TouchableOpacity
                  key={route}
                  onPress={() => setTargetScreen(route)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    Target: {route}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Button
            label="Kirim Uji Remote Push"
            icon="paper-plane-outline"
            onPress={() => void handleSendRemotePush()}
            loading={isSendingPush}
            disabled={isSendingPush}
          />
          {lastApiResponse ? (
            <View style={styles.tokenBox}>
              <Text selectable style={styles.codeText}>
                {lastApiResponse}
              </Text>
            </View>
          ) : null}
        </Card>

        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>3. Notifikasi Lokal & Terjadwal</Text>
          <Text style={styles.metaText}>
            Pengingat harian (08:00): {isDailyEnabled ? "Aktif" : "Nonaktif"}
          </Text>
          <View style={styles.buttonGroup}>
            <Button
              label="Uji Lokal (5 detik)"
              variant="secondary"
              icon="time-outline"
              onPress={() => void handleQuickLocalTest()}
              loading={isSchedulingQuick}
              disabled={isSchedulingQuick}
            />
            <Button
              label={
                isDailyEnabled
                  ? "Matikan Pengingat Harian"
                  : "Aktifkan Pengingat Harian (08:00)"
              }
              variant={isDailyEnabled ? "secondary" : "primary"}
              icon={isDailyEnabled ? "notifications-off-outline" : "alarm-outline"}
              onPress={() => void handleToggleDailyReminder()}
              loading={isTogglingDaily}
              disabled={isTogglingDaily}
            />
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>4. Penerimaan Foreground</Text>
          <Text style={styles.metaText}>
            {lastForeground || "Belum ada notifikasi masuk saat halaman terbuka."}
          </Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.screen, gap: spacing.md, paddingBottom: spacing.xxl },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  backButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { ...typography.heading, color: colors.textStrong, fontSize: 18 },
  card: { padding: spacing.base, gap: spacing.md, borderRadius: spacing.radiusPanel },
  sectionTitle: { ...typography.label, color: colors.textStrong },
  metaText: { ...typography.caption, color: colors.textMuted },
  tokenBox: {
    padding: spacing.md,
    borderRadius: spacing.radiusControl,
    backgroundColor: colors.fieldSurface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tokenText: { ...typography.caption, color: colors.textStrong },
  codeText: { fontSize: 12, lineHeight: 17, color: colors.textBody },
  buttonGroup: { gap: spacing.sm },
  input: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderRadius: spacing.radiusControl,
    backgroundColor: colors.fieldSurface,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.textStrong,
    ...typography.body,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: spacing.radiusBadge,
    backgroundColor: colors.fieldSurface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary100,
    borderColor: colors.primary600,
  },
  chipText: { ...typography.caption, color: colors.textBody },
  chipTextActive: { color: colors.primary800 },
});
