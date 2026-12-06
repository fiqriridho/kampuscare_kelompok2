import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  SafeAreaView,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useAuth } from "../../context/AuthContext";
import { useReportDraft } from "../../context/ReportDraftContext";
import { localReportService } from "../../services/localReportService";
import type { FacilityReportRow } from "../../services/reportService";
import { styles as globalStyles } from "../../style/UIstyles";

const formatReportDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak tersedia";
  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function ProfilScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ showHistory?: string }>();
  const scrollViewRef = useRef<ScrollViewInstance | null>(null);
  const historyOffset = useRef(0);
  const { email, isReady, isAuthenticated, signOut, userId } = useAuth();
  const { clearDraft } = useReportDraft();
  const [reportCount, setReportCount] = useState<number | null>(null);
  const [reports, setReports] = useState<FacilityReportRow[]>([]);
  const [historyError, setHistoryError] = useState("");
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  const loadReportHistory = useCallback(
    async (isActive: () => boolean) => {
      if (!userId) {
        if (isActive()) {
          setHistoryError("Informasi akun tidak tersedia.");
          setIsHistoryLoading(false);
        }
        return;
      }

      try {
        const history = await localReportService.getUserReportHistory(userId);
        if (isActive()) {
          setReportCount(history.count);
          setReports(history.reports);
          setHistoryError("");
        }
      } catch (error: unknown) {
        if (isActive()) {
          setHistoryError(
            error instanceof Error
              ? error.message
              : "Riwayat laporan lokal tidak dapat dimuat."
          );
        }
      } finally {
        if (isActive()) {
          setIsHistoryLoading(false);
        }
      }
    },
    [userId]
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void loadReportHistory(() => active);
      if (params.showHistory === "1") {
        requestAnimationFrame(() =>
          scrollViewRef.current?.scrollTo({
            y: historyOffset.current,
            animated: true,
          })
        );
      }
      return () => {
        active = false;
      };
    }, [loadReportHistory, params.showHistory])
  );

  const handleRetryHistory = () => {
    setIsHistoryLoading(true);
    setHistoryError("");
    void loadReportHistory(() => true);
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setSignOutError("");
    try {
      await signOut();
      clearDraft();
      router.replace("/login");
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : "Gagal keluar dari akun."
      );
    } finally {
      setIsSigningOut(false);
    }
  };

  if (!isReady || !isAuthenticated) return null;

  const userInitial = email?.trim().charAt(0).toUpperCase() || "K";

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar style="dark" />
      <ScrollView
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={profileStyles.scrollContent}
      >
        <View style={profileStyles.content}>
          <Text style={globalStyles.sectionTitle}>Profil</Text>
          <Text style={profileStyles.description}>
            Riwayat laporan disimpan secara lokal di perangkat ini.
          </Text>

          <View style={profileStyles.accountCard}>
            <View style={profileStyles.avatar}>
              <Text style={profileStyles.avatarText}>{userInitial}</Text>
            </View>
            <View style={profileStyles.accountDetails}>
              <Text style={profileStyles.accountEyebrow}>AKUN KAMPUSCARE</Text>
              <Text style={profileStyles.accountName} numberOfLines={1}>
                {email?.split("@")[0] || "Pengguna Kampus"}
              </Text>
              <Text style={profileStyles.accountEmail} numberOfLines={2}>
                {email ?? "Email tidak tersedia"}
              </Text>
            </View>
          </View>

          <View style={profileStyles.reportCard}>
            <Text style={profileStyles.cardTitle}>Laporan tersimpan</Text>
            <Text style={profileStyles.cardDescription}>
              Total laporan kerusakan di perangkat ini.
            </Text>
            <View style={profileStyles.countRow}>
              {isHistoryLoading && reportCount === null ? (
                <ActivityIndicator color="#7F1D1D" />
              ) : (
                <Text style={profileStyles.reportCount}>
                  {reportCount ?? "—"}
                </Text>
              )}
              <Text style={profileStyles.countLabel}>laporan tersimpan</Text>
            </View>
          </View>

          <View
            style={profileStyles.historySection}
            onLayout={(event) => {
              historyOffset.current = event.nativeEvent.layout.y;
              if (params.showHistory === "1") {
                requestAnimationFrame(() =>
                  scrollViewRef.current?.scrollTo({
                    y: historyOffset.current,
                    animated: true,
                  })
                );
              }
            }}
          >
            <View style={profileStyles.historyHeader}>
              <Text style={profileStyles.cardTitle}>Riwayat laporan</Text>
              {reportCount !== null ? (
                <Text style={profileStyles.historyTotal}>
                  {reportCount} total
                </Text>
              ) : null}
            </View>
            {historyError ? (
              <View style={profileStyles.errorBox}>
                <Text accessibilityRole="alert" style={profileStyles.errorText}>
                  {historyError}
                </Text>
                <TouchableOpacity
                  onPress={handleRetryHistory}
                  disabled={isHistoryLoading}
                  accessibilityRole="button"
                  accessibilityLabel="Coba muat ulang riwayat laporan"
                  accessibilityState={{ disabled: isHistoryLoading }}
                >
                  {isHistoryLoading ? (
                    <ActivityIndicator color="#7F1D1D" />
                  ) : (
                    <Text style={profileStyles.retryText}>Coba lagi</Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : null}
            {isHistoryLoading && reports.length === 0 ? (
              <View style={profileStyles.historyLoading}>
                <ActivityIndicator color="#7F1D1D" />
                <Text style={profileStyles.emptyText}>
                  Memuat riwayat laporan...
                </Text>
              </View>
            ) : reports.length > 0 ? (
              <>
                {reportCount !== null && reportCount > reports.length ? (
                  <Text style={profileStyles.historyHint}>
                    Menampilkan {reports.length} laporan terbaru.
                  </Text>
                ) : null}
                {reports.map((report) => (
                  <View key={report.id} style={profileStyles.historyCard}>
                    <View style={profileStyles.historyTopRow}>
                      <Text
                        style={profileStyles.historyLocation}
                        numberOfLines={2}
                      >
                        {report.location}
                      </Text>
                      <View style={profileStyles.sentBadge}>
                        <Text style={profileStyles.sentBadgeText}>
                          LOKAL
                        </Text>
                      </View>
                    </View>
                    {report.photo_urls[0] ? (
                      <Image
                        source={{ uri: report.photo_urls[0] }}
                        style={profileStyles.historyPhoto}
                        resizeMode="cover"
                        accessibilityLabel="Foto bukti laporan"
                      />
                    ) : null}
                    <Text style={profileStyles.historyType}>
                      {report.damage_type ?? "Kerusakan fasilitas"}
                      {report.severity ? ` · ${report.severity}` : ""}
                    </Text>
                    <Text
                      style={profileStyles.historyDescription}
                      numberOfLines={3}
                    >
                      {report.description}
                    </Text>
                    <View style={profileStyles.historyFooter}>
                      <Text style={profileStyles.historyMeta}>
                        {formatReportDate(report.created_at)}
                      </Text>
                      <Text style={profileStyles.historyMeta}>
                        {report.photo_urls.length} foto
                      </Text>
                    </View>
                    {report.document_name ? (
                      <Text
                        style={profileStyles.documentName}
                        numberOfLines={1}
                      >
                        Dokumen: {report.document_name}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </>
            ) : !isHistoryLoading && !historyError ? (
              <View style={profileStyles.emptyCard}>
                <Text style={profileStyles.emptyText}>
                  Belum ada laporan tersimpan di perangkat ini. Satu foto
                  sudah cukup untuk menyimpan laporan pertama Anda.
                </Text>
                <TouchableOpacity
                  style={profileStyles.newReportButton}
                  onPress={() => router.push("/laporan-kerusakan")}
                  accessibilityRole="button"
                >
                  <Text style={profileStyles.newReportButtonText}>
                    Buat Laporan
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>

          <View style={profileStyles.infoCard}>
            <Text style={profileStyles.cardTitle}>Informasi akun</Text>
            <View style={profileStyles.divider} />
            <Text style={profileStyles.infoLabel}>Email terdaftar</Text>
            <Text style={profileStyles.infoValue}>
              {email ?? "Email tidak tersedia"}
            </Text>
          </View>

          {signOutError ? (
            <View style={profileStyles.errorBox}>
              <Text accessibilityRole="alert" style={profileStyles.errorText}>
                {signOutError}
              </Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[
              profileStyles.signOutButton,
              isSigningOut && profileStyles.disabledButton,
            ]}
            onPress={() => void handleSignOut()}
            disabled={isSigningOut}
            accessibilityRole="button"
            accessibilityState={{ disabled: isSigningOut }}
          >
            {isSigningOut ? (
              <ActivityIndicator color="#7F1D1D" />
            ) : (
              <Text style={profileStyles.signOutText}>Keluar dari akun</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const profileStyles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 14,
  },
  description: {
    marginTop: -8,
    marginBottom: 4,
    color: "#64748B",
    fontSize: 14,
    lineHeight: 20,
  },
  accountCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    padding: 20,
    borderRadius: 20,
    backgroundColor: "#7F1D1D",
  },
  avatar: {
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.4)",
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "800",
  },
  accountDetails: {
    flex: 1,
  },
  accountEyebrow: {
    color: "#FECACA",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  accountName: {
    marginTop: 5,
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
  accountEmail: {
    marginTop: 4,
    color: "#FFE4E6",
    fontSize: 13,
    lineHeight: 18,
  },
  reportCard: {
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#FECACA",
    backgroundColor: "#FFF7F7",
  },
  historySection: {
    gap: 10,
  },
  historyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  historyTotal: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "700",
  },
  historyHint: {
    color: "#64748B",
    fontSize: 12,
  },
  historyLoading: {
    minHeight: 100,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
  },
  historyCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderLeftWidth: 4,
    borderLeftColor: "#7F1D1D",
    backgroundColor: "#FFFFFF",
  },
  historyTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  historyLocation: {
    flex: 1,
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "800",
  },
  sentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: "#F0FDF4",
  },
  sentBadgeText: {
    color: "#166534",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  historyType: {
    marginTop: 7,
    color: "#7F1D1D",
    fontSize: 13,
    fontWeight: "700",
  },
  historyPhoto: {
    width: "100%",
    height: 170,
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
  },
  historyDescription: {
    marginTop: 6,
    color: "#475569",
    fontSize: 13,
    lineHeight: 19,
  },
  historyFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  historyMeta: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "600",
  },
  documentName: {
    marginTop: 8,
    color: "#475569",
    fontSize: 12,
  },
  emptyCard: {
    alignItems: "center",
    gap: 12,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  emptyText: {
    color: "#64748B",
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
  },
  newReportButton: {
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: "#7F1D1D",
  },
  newReportButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  cardTitle: {
    color: "#0F172A",
    fontSize: 16,
    fontWeight: "800",
  },
  cardDescription: {
    marginTop: 5,
    color: "#64748B",
    fontSize: 13,
    lineHeight: 19,
  },
  countRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 10,
    marginTop: 14,
  },
  reportCount: {
    color: "#7F1D1D",
    fontSize: 34,
    fontWeight: "900",
  },
  countLabel: {
    color: "#475569",
    fontSize: 13,
    fontWeight: "600",
  },
  infoCard: {
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  divider: {
    height: 1,
    marginVertical: 15,
    backgroundColor: "#E2E8F0",
  },
  infoLabel: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "700",
  },
  infoValue: {
    marginTop: 5,
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "600",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FECDD3",
    backgroundColor: "#FFF1F2",
  },
  errorText: {
    flex: 1,
    color: "#9F1239",
    fontSize: 13,
    lineHeight: 19,
  },
  retryText: {
    color: "#7F1D1D",
    fontSize: 13,
    fontWeight: "800",
  },
  signOutButton: {
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#FECACA",
    backgroundColor: "#FFFFFF",
  },
  signOutText: {
    color: "#9F1239",
    fontSize: 14,
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.6,
  },
});
