import React, { useCallback, useMemo, useState } from "react";
import {
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { Banner } from "../components/ui/Banner";
import { EmptyState } from "../components/ui/EmptyState";
import { ReportProgress } from "../components/ui/ReportProgress";
import { ReportStatusBadge } from "../components/ui/ReportStatusBadge";
import { Skeleton } from "../components/ui/Skeleton";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { typography } from "../theme/typography";
import type { FacilityReportRow } from "../services/reportService";
import {
  getReportErrorMessage,
  isActiveReport,
  reportService,
} from "../services/reportService";
import {
  ensureNotificationSetup,
  // [LIVE CODING · STATUS AKTIF] Langkah 4 — import fungsi sinkronisasi
  // syncActiveReportNotification,
} from "../services/localNotificationService";

export default function LacakPelaporanScreen() {
  const router = useRouter();
  const { userId, role, isReady, isAuthenticated } = useAuth();
  const [reports, setReports] = useState<FacilityReportRow[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadReports = useCallback(async (active?: () => boolean) => {
    void ensureNotificationSetup();
    if (!userId) {
      setError("Sesi akun tidak tersedia. Silakan masuk kembali.");
      setIsLoading(false);
      // [LIVE CODING · STATUS AKTIF] Langkah 5a — tidak ada sesi → hapus notifikasi
      // void syncActiveReportNotification(0);
      return;
    }
    try {
      const data = await reportService.getReportsFor(userId, role === "admin");
      if (!active || active()) {
        const activeReports = data.filter(isActiveReport);
        setReports(activeReports);
        // [LIVE CODING · STATUS AKTIF] Langkah 5b — sinkronkan dengan jumlah laporan aktif
        // void syncActiveReportNotification(activeReports.length);
        setError("");
      }
    } catch (loadError) {
      if (!active || active()) {
        setError(getReportErrorMessage(loadError));
      }
    } finally {
      if (!active || active()) setIsLoading(false);
    }
  }, [role, userId]);

  useFocusEffect(useCallback(() => {
    let active = true;
    void loadReports(() => active);
    return () => { active = false; };
  }, [loadReports]));

  const refresh = async () => {
    setIsRefreshing(true);
    await loadReports();
    setIsRefreshing(false);
  };

  const visibleReports = useMemo(() => {
    const query = search.trim().toUpperCase();
    return reports.filter((report) =>
      !query || (report.ticket_code ?? "").toUpperCase().includes(query)
    );
  }, [reports, search]);

  if (!isReady) return null;
  if (!isAuthenticated) return <Redirect href="/login" />;

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ padding: spacing.screen, gap: spacing.md }}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void refresh()} tintColor={colors.primary600} />}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Kembali" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="chevron-back" size={24} color={colors.textStrong} />
          </TouchableOpacity>
          <Text
            style={[
              Platform.OS === "web"
                ? typography.title
                : { ...typography.heading, fontSize: 16, lineHeight: 22 },
              { color: colors.textStrong },
            ]}
          >
            Lacak Pelaporan
          </Text>
        </View>
        <Text
          style={[
            typography.body,
            Platform.OS !== "web" && { fontSize: 13, lineHeight: 19 },
            { color: colors.textBody },
          ]}
        >
          Cari dengan kode tiket. Tahapan yang belum tercapai akan ditandai Belum.
        </Text>

        <View style={{ minHeight: 56, flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, borderRadius: spacing.radiusControl, backgroundColor: colors.fieldSurface, borderWidth: 1.5, borderColor: search ? colors.primary600 : "transparent" }}>
          <Ionicons name="search-outline" size={20} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Contoh: KC-8F3A21"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            accessibilityLabel="Cari berdasarkan kode laporan"
            style={[
              typography.body,
              Platform.OS !== "web" && { fontSize: 13, lineHeight: 19 },
              { flex: 1, color: colors.textStrong },
            ]}
            maxFontSizeMultiplier={1.3}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch("")} accessibilityRole="button" accessibilityLabel="Hapus pencarian" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="close-circle" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {error ? (
          <Banner
            variant="error"
            message={error}
            compact={Platform.OS !== "web"}
          />
        ) : null}
        {isLoading ? <Skeleton /> : null}
        {!isLoading && !error && reports.length === 0 ? (
          <EmptyState
            title="Tidak ada laporan aktif"
            description="Laporan yang masih menunggu atau sedang ditangani akan muncul di sini."
            actionLabel="Buka Riwayat"
            onAction={() => router.push("/riwayat-pelaporan")}
            compact={Platform.OS !== "web"}
          />
        ) : null}
        {!isLoading && !error && reports.length > 0 && visibleReports.length === 0 ? (
          <EmptyState
            title="Kode tidak ditemukan"
            description="Periksa kembali kode laporan, lalu coba lagi."
            compact={Platform.OS !== "web"}
          />
        ) : null}
        {!isLoading ? visibleReports.map((report) => (
          <TouchableOpacity
            key={report.id}
            accessibilityRole="button"
            accessibilityLabel={`Lacak laporan ${report.ticket_code ?? ""}`}
            onPress={() => router.push({ pathname: "/detail-laporan", params: { id: report.id } })}
            style={{ padding: spacing.base, gap: spacing.md, borderRadius: spacing.radiusPanel, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md }}>
              <View style={{ flex: 1, gap: spacing.xs }}>
                <Text
                  style={[
                    typography.label,
                    Platform.OS !== "web" && {
                      fontSize: 12,
                      lineHeight: 16,
                    },
                    { color: colors.textStrong },
                  ]}
                >
                  {report.ticket_code ?? "Kode belum tersedia"}
                </Text>
                <Text
                  style={[
                    typography.caption,
                    Platform.OS !== "web" && {
                      fontSize: 11,
                      lineHeight: 15,
                    },
                    { color: colors.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {report.room || report.location}{report.building ? ` · ${report.building}` : ""}
                </Text>
              </View>
              <ReportStatusBadge
                status={report.status ?? "dikirim"}
                compact={Platform.OS !== "web"}
              />
            </View>
            <ReportProgress
              status={report.status ?? "dikirim"}
              compact={Platform.OS !== "web"}
            />
          </TouchableOpacity>
        )) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
