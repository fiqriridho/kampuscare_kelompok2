import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";

import { RoomStatus, rooms } from "../data/rooms";
import { useReportDraft } from "../context/ReportDraftContext";
import { useAuth } from "../context/AuthContext";
import { ReportStatusBadge } from "../components/ui/ReportStatusBadge";
import {
  getReportErrorMessage,
  isActiveReport,
  reportService,
  type FacilityReportRow,
} from "../services/reportService";
import { formatDate } from "../utils/formatDate";
import { styles as globalStyles } from "../style/UIstyles";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";

const STATUS_DETAILS: Record<
  RoomStatus,
  { label: string; icon: React.ComponentProps<typeof Ionicons>["name"]; color: string }
> = {
  empty: { label: "Kosong", icon: "checkmark-circle" as const, color: colors.successText },
  occupied: { label: "Terpakai", icon: "people" as const, color: colors.errorText },
  upcoming: { label: "Akan Datang", icon: "time" as const, color: colors.warningText },
  maintenance: { label: "Perbaikan", icon: "construct" as const, color: colors.textBody },
};

export default function DetailRuanganScreen() {
  const router = useRouter();
  const { setRoomFromSelection } = useReportDraft();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const roomId = typeof id === "string" ? id : undefined;
  const room = rooms.find((item) => item.id === roomId);
  const { role } = useAuth();
  const isAdmin = role === "admin";
  const [roomReports, setRoomReports] = useState<FacilityReportRow[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState("");

  useFocusEffect(
    useCallback(() => {
      if (!isAdmin || !room) return undefined;
      let active = true;
      setReportsLoading(true);
      reportService
        .getAllReports()
        .then((data) => {
          if (!active) return;
          setRoomReports(
            data.filter(
              (report) =>
                report.room === room.name && report.building === room.building
            )
          );
          setReportsError("");
        })
        .catch((error: unknown) => {
          if (active) setReportsError(getReportErrorMessage(error));
        })
        .finally(() => {
          if (active) setReportsLoading(false);
        });
      return () => {
        active = false;
      };
    }, [isAdmin, room])
  );

  const activeCount = useMemo(
    () => roomReports.filter(isActiveReport).length,
    [roomReports]
  );

  const handleBack = () => router.back();
  const handleGoHome = () => router.replace("/(tabs)/dashboard");
  const handleReport = () => {
    if (room) {
      setRoomFromSelection(room.building, room.name);
      router.push({
        pathname: "/laporan-kerusakan",
        params: { roomId: room.id },
      });
    }
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar style="dark" />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={globalStyles.content}>
          {!room ? (
            <View style={globalStyles.card}>
              <Text style={globalStyles.sectionTitle}>Ruangan tidak ditemukan</Text>
              <Text style={globalStyles.sectionDescription}>
                ID ruangan {roomId ? `"${roomId}"` : "tidak tersedia"} tidak
                cocok dengan data ruangan.
              </Text>
              <TouchableOpacity
                style={globalStyles.submitButton}
                activeOpacity={0.85}
                onPress={handleGoHome}
              >
                <Text style={globalStyles.submitButtonText}>
                  Kembali ke Beranda
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={handleBack}
                style={detailStyles.backButton}
              >
                <View style={{ flexDirection: "row", alignItems: "center", minHeight: 44, gap: spacing.xs }}>
                  <Ionicons name="chevron-back" size={24} color={colors.primary800} />
                  <Text style={detailStyles.backButtonText}>Kembali</Text>
                </View>
              </TouchableOpacity>

          {/* Room Hero Banner */}
          <View style={detailStyles.heroBanner}>
            <View style={detailStyles.heroBadgeRow}>
              <View style={detailStyles.heroTag}>
                <Text style={detailStyles.heroTagText}>Ruang Kelas</Text>
              </View>
              <View style={detailStyles.statusBadge}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>
                  <Ionicons name={STATUS_DETAILS[room.status].icon} size={16} color={STATUS_DETAILS[room.status].color} />
                  <Text style={[detailStyles.statusBadgeText, { color: STATUS_DETAILS[room.status].color }]}>
                    {STATUS_DETAILS[room.status].label}
                  </Text>
                </View>
              </View>
            </View>

            <Text style={detailStyles.roomTitle}>{room.name}</Text>
            <Text style={detailStyles.roomSubtitle}>
              Gedung {room.building} · ID {room.id}
            </Text>
          </View>

          {/* Quick Info Grid */}
          <View style={detailStyles.statsGrid}>
            <View style={detailStyles.statCard}>
              <Text style={detailStyles.statValue}>{room.capacity} Orang</Text>
              <Text style={detailStyles.statLabel}>Kapasitas</Text>
            </View>

            <View style={detailStyles.statCard}>
              <Text style={detailStyles.statValue}>{room.building}</Text>
              <Text style={detailStyles.statLabel}>Gedung</Text>
            </View>

            <View style={detailStyles.statCard}>
              <Text style={detailStyles.statValue}>Tersedia</Text>
              <Text style={detailStyles.statLabel}>Wi-Fi Kampus</Text>
            </View>
          </View>

          {/* Facility Checklist Card */}
          <View style={globalStyles.card}>
            <Text style={globalStyles.sectionTitle}>Fasilitas Ruangan</Text>
            <Text style={globalStyles.sectionDescription}>
              Daftar kelengkapan sarana yang ada di dalam ruangan ini.
            </Text>

            <View style={globalStyles.infoRow}>
              <Text style={detailStyles.facilityItem}>Proyektor LCD</Text>
              <View style={[globalStyles.badge, { backgroundColor: colors.successSurface }]}>
                <Text style={[globalStyles.badgeText, { color: colors.successText }]}>
                  Berfungsi
                </Text>
              </View>
            </View>

            <View style={globalStyles.infoRow}>
              <Text style={detailStyles.facilityItem}>AC Pendingin (2 Unit)</Text>
              <View style={[globalStyles.badge, { backgroundColor: colors.successSurface }]}>
                <Text style={[globalStyles.badgeText, { color: colors.successText }]}>
                  Dingin
                </Text>
              </View>
            </View>

            <View style={globalStyles.infoRow}>
              <Text style={detailStyles.facilityItem}>Penerangan Ruangan</Text>
              <View style={[globalStyles.badge, { backgroundColor: colors.successSurface }]}>
                <Text style={[globalStyles.badgeText, { color: colors.successText }]}>
                  Normal
                </Text>
              </View>
            </View>

            <View style={globalStyles.infoRow}>
              <Text style={detailStyles.facilityItem}>Papan Tulis & Spidol</Text>
              <View style={[globalStyles.badge, { backgroundColor: colors.successSurface }]}>
                <Text style={[globalStyles.badgeText, { color: colors.successText }]}>
                  Lengkap
                </Text>
              </View>
            </View>

            <View style={[globalStyles.infoRow, { borderBottomWidth: 0 }]}>
              <Text style={detailStyles.facilityItem}>Terminal Listrik</Text>
              <View style={[globalStyles.badge, { backgroundColor: colors.successSurface }]}>
                <Text style={[globalStyles.badgeText, { color: colors.successText }]}>
                  Aman
                </Text>
              </View>
            </View>
          </View>

          {isAdmin ? (
            <>
              <View style={globalStyles.card}>
                <Text style={globalStyles.sectionTitle}>Laporan di Ruangan Ini</Text>
                <Text style={globalStyles.sectionDescription}>
                  {roomReports.length} laporan · {activeCount} aktif ·{" "}
                  {roomReports.length - activeCount} selesai/ditolak
                </Text>

                {reportsLoading ? (
                  <ActivityIndicator color={colors.primary600} />
                ) : reportsError ? (
                  <Text style={detailStyles.errorText}>{reportsError}</Text>
                ) : roomReports.length === 0 ? (
                  <Text style={globalStyles.sectionDescription}>
                    Belum ada laporan kerusakan untuk ruangan ini.
                  </Text>
                ) : (
                  roomReports.map((report, index) => (
                    <TouchableOpacity
                      key={report.id}
                      style={[
                        globalStyles.infoRow,
                        index === roomReports.length - 1 && { borderBottomWidth: 0 },
                      ]}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel={`Buka laporan ${report.ticket_code ?? report.id}`}
                      onPress={() =>
                        router.push({
                          pathname: "/detail-laporan",
                          params: { id: report.id },
                        })
                      }
                    >
                      <View style={detailStyles.reportInfo}>
                        <Text style={detailStyles.facilityItem} numberOfLines={1}>
                          {report.damage_type ?? "Kerusakan fasilitas"}
                        </Text>
                        <Text style={detailStyles.reportMeta} numberOfLines={1}>
                          {report.ticket_code ?? "Tanpa tiket"} ·{" "}
                          {formatDate(report.created_at)}
                        </Text>
                      </View>
                      <ReportStatusBadge status={report.status ?? "dikirim"} compact />
                    </TouchableOpacity>
                  ))
                )}
              </View>

              <TouchableOpacity
                style={globalStyles.submitButton}
                activeOpacity={0.85}
                onPress={() => router.push("/riwayat-pelaporan")}
              >
                <Text style={globalStyles.submitButtonText}>
                  Kelola Semua Laporan
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={globalStyles.submitButton}
              activeOpacity={0.85}
              onPress={handleReport}
            >
              <Text style={globalStyles.submitButtonText}>
                Laporkan Kendala di Ruangan Ini
              </Text>
            </TouchableOpacity>
          )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const detailStyles = StyleSheet.create({
  heroBanner: {
    backgroundColor: colors.primary800,
    borderRadius: 20,
    padding: 22,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: colors.primary700,
    ...Platform.select({
      ios: {
        shadowColor: colors.primary900,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
      },
      android: {
        elevation: 3,
      },
      default: {},
    }),
  },
  heroBadgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  heroTag: {
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  heroTagText: {
    color: colors.surface,
    textTransform: "uppercase",
  },
  statusBadge: {
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusBadgeText: {
    color: colors.successText,
  },
  roomTitle: {
    color: colors.surface,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  roomSubtitle: {
    color: colors.primary100,
    fontWeight: "500",
  },

  statsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 18,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: colors.border,
    ...Platform.select({
      ios: {
        shadowColor: colors.textStrong,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1,
      },
      default: {},
    }),
  },
  statValue: {
    color: colors.textStrong,
    textAlign: "center",
  },
  statLabel: {
    fontWeight: "600",
    color: colors.textMuted,
    marginTop: 2,
  },

  facilityItem: {
    fontWeight: "600",
    color: colors.textBody,
  },
  reportInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
    marginRight: spacing.sm,
  },
  reportMeta: {
    color: colors.textMuted,
  },
  errorText: {
    color: colors.errorText,
  },
  backButton: {
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 10,
  },
  backButtonText: {
    color: colors.primary800,
  },
});
