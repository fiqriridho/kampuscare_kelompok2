import React, { useCallback, useState } from "react";
import {
  Alert,
  Linking,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Image } from "expo-image";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { Banner } from "../components/ui/Banner";
import { Card } from "../components/ui/Card";
import { ReportStatusBadge, reportStatusLabel } from "../components/ui/ReportStatusBadge";
import { Skeleton } from "../components/ui/Skeleton";
import { colors } from "../theme/colors";
import { spacing } from "../theme/spacing";
import { typography } from "../theme/typography";
import type { FacilityReportRow, ReportStatus, ReportStatusHistoryRow } from "../services/reportService";
import { getReportErrorMessage, reportService } from "../services/reportService";
import { notifyReporterOfStatusChange } from "../services/pushNotificationService";

type ReportDetails = {
  report: FacilityReportRow;
  history: ReportStatusHistoryRow[];
  photoUrls: string[];
  documentUrl: string | null;
};

const trackedStatuses: ReportStatus[] = ["dikirim", "diterima", "diproses", "selesai"];

const formatDateTime = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak tersedia";
  return `${date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}, ${date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
};

export default function DetailLaporanScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { userId, role, isReady, isAuthenticated } = useAuth();
  const reportId = typeof id === "string" ? id : undefined;
  const [details, setDetails] = useState<ReportDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSharing, setIsSharing] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [statusFeedback, setStatusFeedback] = useState<{
    variant: "info" | "error";
    message: string;
  } | null>(null);
  const [error, setError] = useState("");

  const loadDetails = useCallback(async (active?: () => boolean) => {
    if (!reportId || !userId) {
      setError("Laporan atau sesi akun tidak tersedia.");
      setIsLoading(false);
      return;
    }

    try {
      const result = await reportService.getReportById(
        reportId,
        userId,
        role === "admin"
      );
      if (!result) {
        if (!active || active()) {
          setDetails(null);
          setError("Laporan tidak ditemukan atau tidak dapat diakses.");
        }
        return;
      }

      const photoUrls = await Promise.all(
        result.report.photo_urls.map(async (path) => {
          try {
            return await reportService.createSignedUrl(path);
          } catch {
            return path;
          }
        })
      );
      let documentUrl: string | null = null;
      if (result.report.document_url) {
        try {
          documentUrl = await reportService.createSignedUrl(
            result.report.document_url
          );
        } catch {
          documentUrl = result.report.document_url;
        }
      }

      if (!active || active()) {
        setDetails({
          report: result.report,
          history: result.history,
          photoUrls,
          documentUrl,
        });
        setError("");
      }
    } catch (loadError) {
      if (!active || active()) {
        setError(getReportErrorMessage(loadError));
      }
    } finally {
      if (!active || active()) setIsLoading(false);
    }
  }, [reportId, role, userId]);

  const handleUpdateStatus = async (nextStatus: ReportStatus) => {
    if (!details?.report || isUpdatingStatus || role !== "admin") return;
    setIsUpdatingStatus(true);
    setStatusFeedback(null);
    try {
      const updated = await reportService.updateReportStatus(
        details.report.id,
        nextStatus,
        statusNote
      );
      if (updated.user_id) {
        void notifyReporterOfStatusChange(
          {
            id: updated.id,
            user_id: updated.user_id,
            location: updated.location,
            ticket_code: updated.ticket_code,
          },
          nextStatus
        );
      }
      setStatusNote("");
      setStatusFeedback({
        variant: "info",
        message: `Status diperbarui ke ${reportStatusLabel(nextStatus)}.`,
      });
      await loadDetails();
    } catch (updateError) {
      setStatusFeedback({
        variant: "error",
        message: getReportErrorMessage(updateError),
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  useFocusEffect(useCallback(() => {
    let active = true;
    void loadDetails(() => active);
    return () => { active = false; };
  }, [loadDetails]));

  const openDocument = async () => {
    if (!details?.documentUrl) return;
    try {
      await Linking.openURL(details.documentUrl);
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : "Dokumen tidak dapat dibuka.");
    }
  };

  if (!isReady) return null;
  if (!isAuthenticated) return <Redirect href="/login" />;

  const report = details?.report;
  const currentStatus = report?.status ?? "dikirim";
  const history = details?.history.length
    ? details.history
    : report
      ? [{
          id: `initial-${report.id}`,
          report_id: report.id,
          status: currentStatus,
          note: report.status_note ?? null,
          changed_by: null,
          created_at: report.created_at,
        }]
      : [];
  const pendingStatuses = report && currentStatus !== "ditolak"
    ? trackedStatuses.slice(trackedStatuses.indexOf(currentStatus) + 1)
    : [];

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ padding: spacing.screen, gap: spacing.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Kembali" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="chevron-back" size={24} color={colors.textStrong} />
          </TouchableOpacity>
          <Text style={[typography.heading, { color: colors.textStrong }]}>Detail Laporan</Text>
        </View>

        {error ? <Banner variant="error" message={error} /> : null}
        {isLoading ? <Skeleton /> : null}
        {!isLoading && report ? (
          <>
            <Card style={{ gap: spacing.md }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md }}>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>Kode laporan</Text>
                  <Text style={[typography.heading, { color: colors.textStrong, marginTop: spacing.xs }]}>{report.ticket_code ?? "Belum tersedia"}</Text>
                </View>
                <ReportStatusBadge status={currentStatus} />
              </View>
              <Text style={[typography.caption, { color: colors.textMuted }]}>{formatDateTime(report.created_at)}</Text>
              <TouchableOpacity
                disabled={isSharing}
                onPress={async () => {
                  const fileUri = details.photoUrls[0] ?? details.documentUrl;
                  if (!fileUri) {
                    Alert.alert("Tidak ada lampiran", "Laporan ini tidak memiliki foto atau dokumen untuk dibagikan.");
                    return;
                  }
                  setIsSharing(true);
                  try {
                    const available = await Sharing.isAvailableAsync();
                    if (!available) {
                      Alert.alert("Tidak didukung", "Fitur berbagi tidak tersedia di perangkat ini.");
                      return;
                    }
                    let shareUri = fileUri;
                    if (/^https?:\/\//i.test(fileUri)) {
                      const safeCode = (report.ticket_code ?? "laporan").replace(/[^a-zA-Z0-9_-]/g, "_");
                      const ext = details.photoUrls[0] ? "jpg" : "pdf";
                      const target = new File(Paths.cache, `share_${safeCode}.${ext}`);
                      if (target.exists) {
                        target.delete();
                      }
                      const downloaded = await File.downloadFileAsync(fileUri, target);
                      shareUri = downloaded.uri;
                    }
                    await Sharing.shareAsync(shareUri, {
                      dialogTitle: `Bagikan Laporan ${report.ticket_code ?? ""}`,
                    });
                  } catch {
                    Alert.alert("Gagal membagikan", "Lampiran belum dapat diunduh untuk dibagikan. Silakan coba lagi.");
                  } finally {
                    setIsSharing(false);
                  }
                }}
                accessibilityRole="button"
                accessibilityLabel="Bagikan laporan"
                style={{ minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, borderRadius: spacing.radiusControl, backgroundColor: colors.primary50, opacity: isSharing ? 0.6 : 1 }}
              >
                <Ionicons name="share-social-outline" size={18} color={colors.primary800} />
                <Text style={[typography.label, { color: colors.primary800 }]}>{isSharing ? "Menyiapkan..." : "Bagikan Laporan"}</Text>
              </TouchableOpacity>
            </Card>

            {role === "admin" ? (
              <Card style={{ gap: spacing.md }}>
                <Text style={typography.heading}>Kelola Status (Admin)</Text>
                {statusFeedback ? (
                  <Banner
                    variant={statusFeedback.variant}
                    message={statusFeedback.message}
                  />
                ) : null}
                <TextInput
                  value={statusNote}
                  onChangeText={setStatusNote}
                  placeholder="Catatan pembaruan (opsional)"
                  placeholderTextColor={colors.textMuted}
                  style={{
                    minHeight: 44,
                    paddingHorizontal: spacing.md,
                    borderRadius: spacing.radiusControl,
                    backgroundColor: colors.fieldSurface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    color: colors.textStrong,
                    ...typography.body,
                  }}
                />
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
                  {(["diterima", "diproses", "selesai", "ditolak"] as ReportStatus[]).map(
                    (nextStatus) => {
                      const active = currentStatus === nextStatus;
                      return (
                        <TouchableOpacity
                          key={nextStatus}
                          disabled={isUpdatingStatus || active}
                          onPress={() => void handleUpdateStatus(nextStatus)}
                          accessibilityRole="button"
                          style={{
                            minHeight: 40,
                            justifyContent: "center",
                            paddingHorizontal: spacing.md,
                            borderRadius: spacing.radiusBadge,
                            backgroundColor: active
                              ? colors.primary600
                              : colors.primary50,
                            borderWidth: 1,
                            borderColor: active
                              ? colors.primary600
                              : colors.border,
                            opacity: isUpdatingStatus && !active ? 0.6 : 1,
                          }}
                        >
                          <Text
                            style={[
                              typography.caption,
                              {
                                color: active
                                  ? colors.surface
                                  : colors.primary800,
                              },
                            ]}
                          >
                            {reportStatusLabel(nextStatus)}
                          </Text>
                        </TouchableOpacity>
                      );
                    }
                  )}
                </View>
              </Card>
            ) : null}

            {details.photoUrls.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
                {details.photoUrls.map((uri, index) => (
                  <Image
                    key={`${report.id}-photo-${index}`}
                    source={{ uri }}
                    style={{ width: 260, height: 200, borderRadius: spacing.radiusPanel, backgroundColor: colors.border }}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    accessibilityLabel={`Foto kerusakan ${index + 1}`}
                  />
                ))}
              </ScrollView>
            ) : null}

            <Card style={{ gap: spacing.md }}>
              <Text style={typography.heading}>Informasi kerusakan</Text>
              <InfoRow label="Gedung" value={report.building ?? "Belum diisi"} />
              <InfoRow label="Ruangan" value={report.room ?? "Belum diisi"} />
              <InfoRow label="Jenis kerusakan" value={report.damage_type ?? "Belum tersedia"} />
              <InfoRow label="Keparahan" value={report.severity ?? "Belum tersedia"} />
              {report.latitude !== null && report.longitude !== null ? (
                <>
                  <InfoRow
                    label="Lokasi GPS"
                    value={`${report.latitude.toFixed(6)}, ${report.longitude.toFixed(6)}`}
                  />
                  <TouchableOpacity
                    onPress={() =>
                      void Linking.openURL(
                        `https://www.google.com/maps/search/?api=1&query=${report.latitude},${report.longitude}`
                      ).catch(() => setError("Peta tidak dapat dibuka."))
                    }
                    accessibilityRole="button"
                    accessibilityLabel="Buka lokasi di peta"
                    style={{ minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, borderRadius: spacing.radiusControl, backgroundColor: colors.primary50 }}
                  >
                    <Ionicons name="map-outline" size={18} color={colors.primary800} />
                    <Text style={[typography.label, { color: colors.primary800 }]}>Buka di Peta</Text>
                  </TouchableOpacity>
                </>
              ) : null}
              <View style={{ gap: spacing.xs }}>
                <Text style={[typography.label, { color: colors.textMuted }]}>Deskripsi</Text>
                <Text style={[typography.body, { color: colors.textStrong }]}>{report.description}</Text>
              </View>
              {report.document_name ? (
                <TouchableOpacity onPress={() => void openDocument()} accessibilityRole="button" style={{ minHeight: 52, flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, borderRadius: spacing.radiusControl, backgroundColor: colors.primary50 }}>
                  <Ionicons name="document-text-outline" size={20} color={colors.primary800} />
                  <Text style={[typography.label, { color: colors.primary800, flex: 1 }]} numberOfLines={1}>{report.document_name}</Text>
                  <Ionicons name="open-outline" size={20} color={colors.primary800} />
                </TouchableOpacity>
              ) : null}
            </Card>

            <Card style={{ gap: spacing.base }}>
              <Text style={typography.heading}>Linimasa status</Text>
              {history.map((item, index) => (
                <View key={item.id} style={{ flexDirection: "row", gap: spacing.md }}>
                  <View style={{ alignItems: "center" }}>
                    <Ionicons
                      name={item.status === "ditolak" ? "close-circle" : "checkmark-circle"}
                      size={22}
                      color={item.status === "ditolak" ? colors.errorText : colors.primary600}
                    />
                    {index < history.length - 1 || pendingStatuses.length > 0 ? <View style={{ width: 2, flex: 1, minHeight: 32, backgroundColor: colors.border }} /> : null}
                  </View>
                  <View style={{ flex: 1, paddingBottom: spacing.md }}>
                    <Text style={[typography.label, { color: colors.textStrong }]}>{reportStatusLabel(item.status)}</Text>
                    <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xs }]}>{formatDateTime(item.created_at)}</Text>
                    {item.note ? <Text style={[typography.body, { color: colors.textBody, marginTop: spacing.sm }]}>{item.note}</Text> : null}
                  </View>
                </View>
              ))}
              {pendingStatuses.map((status, index) => (
                <View key={`pending-${status}`} style={{ flexDirection: "row", gap: spacing.md }}>
                  <View style={{ alignItems: "center" }}>
                    <Ionicons name="ellipse-outline" size={22} color={colors.border} />
                    {index < pendingStatuses.length - 1 ? <View style={{ width: 2, flex: 1, minHeight: 32, backgroundColor: colors.border }} /> : null}
                  </View>
                  <View style={{ flex: 1, paddingBottom: spacing.md }}>
                    <Text style={[typography.label, { color: colors.textMuted }]}>
                      Belum {reportStatusLabel(status).toLowerCase()}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xs }]}>
                      Belum ada pembaruan status ini.
                    </Text>
                  </View>
                </View>
              ))}
            </Card>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.md, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <Text style={[typography.label, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[typography.body, { color: colors.textStrong, textAlign: "right", flex: 1 }]}>{value}</Text>
    </View>
  );
}
