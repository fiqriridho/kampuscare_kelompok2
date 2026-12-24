import React, { useState } from "react";
import * as Notifications from "expo-notifications";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import {
  cancelSpecificReminder,
  clearAllReminders,
  completeMissionAndCancelAlert,
  scheduleDailyLunchReminder,
  scheduleFiveSecondNotification,
  sendInstantNotification,
} from "../lib/notificationService";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { typography } from "../theme/typography";

if (Platform.OS === "android" || Platform.OS === "ios") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export default function LocalNotificationsScreen() {
  const [lastScheduledNotificationId, setLastScheduledNotificationId] = useState<
    string | null
  >(null);
  const [dailyReminderId, setDailyReminderId] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const runAction = async (action: () => Promise<void>) => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      await action();
    } catch (error) {
      Alert.alert(
        "Notifikasi gagal",
        error instanceof Error ? error.message : "Silakan coba lagi."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleInstantNotification = () =>
    runAction(async () => {
      await sendInstantNotification();
    });

  const handleFiveSecondReminder = () =>
    runAction(async () => {
      const notificationId = await scheduleFiveSecondNotification();
      setLastScheduledNotificationId(notificationId);
      Alert.alert("Pengingat terpasang", "Notifikasi akan muncul sekitar 5 detik lagi.");
    });

  const handleDailyReminder = () =>
    runAction(async () => {
      const notificationId = await scheduleDailyLunchReminder();
      setDailyReminderId(notificationId);
      Alert.alert("Pengingat harian terpasang", "Pengingat dijadwalkan setiap hari pukul 12.00.");
    });

  const handleCancelLastReminder = () => {
    if (!lastScheduledNotificationId) return;
    void runAction(async () => {
      await completeMissionAndCancelAlert(lastScheduledNotificationId);
      setLastScheduledNotificationId(null);
    });
  };

  const handleCancelDailyReminder = () => {
    if (!dailyReminderId) return;
    void runAction(async () => {
      await cancelSpecificReminder(dailyReminderId);
      setDailyReminderId(null);
    });
  };

  const handleClearAll = () =>
    runAction(async () => {
      await clearAllReminders();
      setLastScheduledNotificationId(null);
      setDailyReminderId(null);
    });

  return (
    <SafeAreaView edges={["bottom"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.intro}>
          Atur notifikasi untuk mengingatkan Anda memeriksa laporan kerusakan kampus.
        </Text>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Coba notifikasi</Text>
          <Text style={styles.description}>
            Tampilkan notifikasi lokal langsung di perangkat ini.
          </Text>
          <Button
            label="Kirim notifikasi instan"
            icon="notifications-outline"
            onPress={() => void handleInstantNotification()}
            disabled={isBusy}
            style={styles.button}
          />
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Pengingat 5 detik</Text>
          <Text style={styles.description}>
            Jadwalkan pengingat singkat untuk mengecek perkembangan laporan.
          </Text>
          <Button
            label="Jadwalkan pengingat 5 detik"
            icon="time-outline"
            onPress={() => void handleFiveSecondReminder()}
            disabled={isBusy}
            style={styles.button}
          />
          {lastScheduledNotificationId ? (
            <View style={styles.reminderActions}>
              <Text style={styles.reminderId} selectable>
                ID: {lastScheduledNotificationId}
              </Text>
              <Button
                label="Selesaikan & batalkan pengingat"
                variant="secondary"
                onPress={handleCancelLastReminder}
                disabled={isBusy}
              />
            </View>
          ) : null}
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Pengingat harian</Text>
          <Text style={styles.description}>
            Pengingat laporan kerusakan setiap hari pukul 12.00.
          </Text>
          <Button
            label="Jadwalkan pengingat harian"
            icon="calendar-outline"
            onPress={() => void handleDailyReminder()}
            disabled={isBusy}
            style={styles.button}
          />
          {dailyReminderId ? (
            <View style={styles.reminderActions}>
              <Text style={styles.reminderId} selectable>
                ID: {dailyReminderId}
              </Text>
              <Button
                label="Batalkan pengingat harian"
                variant="secondary"
                onPress={handleCancelDailyReminder}
                disabled={isBusy}
              />
            </View>
          ) : null}
        </Card>

        <Button
          label="Bersihkan semua notifikasi"
          variant="danger"
          icon="trash-outline"
          onPress={() => void handleClearAll()}
          disabled={isBusy}
          style={styles.clearButton}
        />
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
  intro: {
    ...typography.body,
    color: colors.textBody,
    marginBottom: spacing.xs,
  },
  card: { gap: spacing.sm },
  cardTitle: { ...typography.heading, color: colors.textStrong },
  description: { ...typography.body, color: colors.textMuted },
  button: { marginTop: spacing.xs },
  reminderActions: { gap: spacing.sm, marginTop: spacing.sm },
  reminderId: {
    ...typography.caption,
    color: colors.textMuted,
    ...(Platform.OS === "web" ? { wordBreak: "break-all" } : {}),
  },
  clearButton: { marginTop: spacing.xs },
});
