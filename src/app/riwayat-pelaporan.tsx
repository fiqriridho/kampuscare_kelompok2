import React, { useCallback, useMemo, useState } from "react";
import {
  BackHandler,
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { Banner } from "../components/ui/Banner";
import { EmptyState } from "../components/ui/EmptyState";
import { ReportStatusBadge } from "../components/ui/ReportStatusBadge";
import { Skeleton } from "../components/ui/Skeleton";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { typography } from "../theme/typography";
import type { FacilityReportRow, ReportStatus } from "../services/reportService";
import { localReportService } from "../services/localReportService";

type Filter = "semua" | "dikirim" | "diproses" | "selesai";
type ReportListItem = {
  report: FacilityReportRow;
  imageUrl: string | null;
};

const filters: { value: Filter; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "dikirim", label: "Dikirim" },
  { value: "diproses", label: "Diproses" },
  { value: "selesai", label: "Selesai" },
];

const formatDate = (value: string) => new Date(value).toLocaleDateString("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export default function RiwayatPelaporanScreen() {
  const router = useRouter();
  const { afterSubmit } = useLocalSearchParams<{
    afterSubmit?: string | string[];
  }>();
  const { userId, isReady, isAuthenticated } = useAuth();
  const [items, setItems] = useState<ReportListItem[]>([]);
  const [filter, setFilter] = useState<Filter>("semua");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const returnToDashboard =
    afterSubmit === "1" || (Array.isArray(afterSubmit) && afterSubmit[0] === "1");

  const loadReports = useCallback(async (active?: () => boolean) => {
    if (!userId) {
      setError("Sesi akun tidak tersedia. Silakan masuk kembali.");
      setIsLoading(false);
      return;
    }

    try {
      const { reports } = await localReportService.getUserReportHistory(userId);
      if (!active || active()) {
        setItems(reports.map((report) => ({
          report,
          imageUrl: report.photo_urls[0] ?? null,
        })));
        setError("");
      }
    } catch (loadError) {
      if (!active || active()) {
        setError(loadError instanceof Error ? loadError.message : "Riwayat lokal gagal dimuat.");
      }
    } finally {
      if (!active || active()) {
        setIsLoading(false);
      }
    }
  }, [userId]);

  useFocusEffect(useCallback(() => {
    let active = true;
    void loadReports(() => active);
    return () => { active = false; };
  }, [loadReports]));

  useFocusEffect(useCallback(() => {
    if (!returnToDashboard || Platform.OS !== "android") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      router.replace("/(tabs)/dashboard");
      return true;
    });
    return () => subscription.remove();
  }, [returnToDashboard, router]));

  const refresh = async () => {
    setIsRefreshing(true);
    await loadReports();
    setIsRefreshing(false);
  };

  const visibleItems = useMemo(() => items.filter(({ report }) => {
    if (filter === "semua") return true;
    const status = report.status ?? "dikirim";
    if (filter === "dikirim") return status === "dikirim";
    if (filter === "diproses") return status === "diterima" || status === "diproses";
    return status === "selesai";
  }), [filter, items]);

  if (!isReady || !isAuthenticated) return null;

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
          <TouchableOpacity
            onPress={() =>
              returnToDashboard
                ? router.replace("/(tabs)/dashboard")
                : router.back()
            }
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
          >
            <Ionicons name="chevron-back" size={24} color={colors.textStrong} />
          </TouchableOpacity>
          <Text
            style={[
              Platform.OS === "web" ? typography.title : typography.heading,
              Platform.OS !== "web" && { fontSize: 16, lineHeight: 22 },
              { color: colors.textStrong },
            ]}
          >
            Riwayat Pelaporan
          </Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
          {filters.map((item) => {
            const selected = filter === item.value;
            return (
              <TouchableOpacity
                key={item.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setFilter(item.value)}
                style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.base, borderRadius: 22, backgroundColor: selected ? colors.primary600 : colors.surface, borderWidth: 1, borderColor: selected ? colors.primary600 : colors.border }}
              >
                <Text
                  style={[
                    typography.label,
                    Platform.OS !== "web" && {
                      fontSize: 12,
                      lineHeight: 16,
                    },
                    { color: selected ? colors.surface : colors.textBody },
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {error ? (
          <Banner
            variant="error"
            message={error}
            compact={Platform.OS !== "web"}
          />
        ) : null}
        {isLoading ? <Skeleton /> : null}
        {!isLoading && (!error || items.length > 0) && visibleItems.length === 0 ? (
          <EmptyState
            title="Belum ada laporan"
            description="Laporan yang Anda kirim akan tampil di sini."
            actionLabel="Buat Laporan"
            onAction={() => router.push("/laporan-kerusakan")}
            compact={Platform.OS !== "web"}
          />
        ) : null}
        {!isLoading ? visibleItems.map(({ report, imageUrl }) => (
          <TouchableOpacity
            key={report.id}
            accessibilityRole="button"
            accessibilityLabel={`Buka laporan ${report.ticket_code ?? report.id}`}
            onPress={() => router.push({ pathname: "/detail-laporan", params: { id: report.id } })}
            style={{ flexDirection: "row", gap: spacing.md, padding: spacing.md, borderRadius: spacing.radiusPanel, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
          >
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={{ width: 64, height: 64, borderRadius: spacing.radiusControl, backgroundColor: colors.border }} accessibilityLabel="Foto laporan" />
            ) : (
              <View style={{ width: 64, height: 64, alignItems: "center", justifyContent: "center", borderRadius: spacing.radiusControl, backgroundColor: colors.primary100 }}>
                <Ionicons name="construct-outline" size={24} color={colors.primary800} />
              </View>
            )}
            <View style={{ flex: 1, gap: spacing.xs }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm }}>
                <Text
                  style={[
                    typography.label,
                    Platform.OS !== "web" && {
                      fontSize: 12,
                      lineHeight: 16,
                    },
                    { flex: 1, color: colors.textStrong },
                  ]}
                  numberOfLines={1}
                >
                  {report.room || report.location}
                  {report.building ? `, ${report.building}` : ""}
                </Text>
                <ReportStatusBadge
                  status={(report.status ?? "dikirim") as ReportStatus}
                  compact={Platform.OS !== "web"}
                />
              </View>
              <Text
                style={[
                  typography.caption,
                  Platform.OS !== "web" && {
                    fontSize: 11,
                    lineHeight: 15,
                  },
                  { color: colors.primary800 },
                ]}
                numberOfLines={1}
              >
                {report.damage_type ?? "Kerusakan fasilitas"}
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
              >
                {report.ticket_code ?? "Kode lokal belum tersedia"} · {formatDate(report.created_at)}
              </Text>
            </View>
          </TouchableOpacity>
        )) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
