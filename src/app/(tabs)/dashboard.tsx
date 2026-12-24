import React, { useCallback, useMemo, useState } from "react";
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { RoomList } from "../../components/RoomList";
import { RoomCards } from "../../components/RoomCards";
import { Banner } from "../../components/ui/Banner";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { ReportStatusBadge } from "../../components/ui/ReportStatusBadge";
import { Skeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/AuthContext";
import { useReportDraft } from "../../context/ReportDraftContext";
import { DAMAGE_TYPES, type DamageType } from "../../data/damageTypes";
import { rooms } from "../../data/rooms";
import type { FacilityReportRow } from "../../services/reportService";
import { getReportErrorMessage, reportService } from "../../services/reportService";
import { colors } from "../../theme/colors";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const DAMAGE_ICONS: Record<DamageType, IconName> = {
  "Listrik/Elektronik": "flash-outline",
  "AC/Pendingin": "snow-outline",
  "Air/Sanitasi": "water-outline",
  Furnitur: "cube-outline",
  "Bangunan (atap, dinding, lantai)": "business-outline",
  "Jaringan/IT": "wifi-outline",
  Lainnya: "ellipsis-horizontal-circle-outline",
};

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak tersedia";
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function Dashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { email, userId, role } = useAuth();
  const { updateDraft } = useReportDraft();
  const [search, setSearch] = useState("");
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [locationReloadSignal, setLocationReloadSignal] = useState(0);
  const [reports, setReports] = useState<FacilityReportRow[]>([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsRefreshing, setReportsRefreshing] = useState(false);
  const [reportsError, setReportsError] = useState("");

  const loadReports = useCallback(async (active?: () => boolean) => {
    if (!userId) {
      if (!active || active()) {
        setReportsError("Sesi akun tidak tersedia. Silakan masuk kembali.");
        setReportsLoading(false);
      }
      return;
    }

    try {
      const data =
        role === "admin"
          ? await reportService.getAllReports()
          : await reportService.getUserReports(userId);
      if (!active || active()) {
        setReports(data);
        setReportsError("");
      }
    } catch (error) {
      if (!active || active()) {
        setReportsError(getReportErrorMessage(error));
      }
    } finally {
      if (!active || active()) setReportsLoading(false);
    }
  }, [role, userId]);

  useFocusEffect(useCallback(() => {
    let active = true;
    void loadReports(() => active);
    return () => {
      active = false;
    };
  }, [loadReports]));

  const refreshReports = useCallback(async () => {
    setReportsRefreshing(true);
    await loadReports();
    setReportsRefreshing(false);
  }, [loadReports]);

  const filteredRooms = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return rooms;
    return rooms.filter((room) =>
      `${room.name} ${room.building}`.toLocaleLowerCase().includes(query)
    );
  }, [search]);

  const displayedDamageTypes = useMemo(
    () => (showAllCategories ? DAMAGE_TYPES : DAMAGE_TYPES.slice(0, 4)),
    [showAllCategories]
  );
  const activeReportCount = useMemo(
    () =>
      reports.filter((report) =>
        ["dikirim", "diterima", "diproses"].includes(report.status ?? "dikirim")
      ).length,
    [reports]
  );
  const displayName = email?.split("@")[0] || "Mahasiswa";
  const initial = displayName.trim().charAt(0).toUpperCase() || "M";
  const recentReports = useMemo(() => reports.slice(0, 5), [reports]);

  const openReportForm = useCallback(
    (damageType?: DamageType) => {
      if (damageType) updateDraft({ damageType });
      router.push("/laporan-kerusakan");
    },
    [router, updateDraft]
  );

  const openRoom = useCallback(
    (roomId: string) => {
      router.push({ pathname: "/detail-ruangan", params: { id: roomId } });
    },
    [router]
  );

  const openReport = useCallback(
    (reportId: string) => {
      router.push({ pathname: "/detail-laporan", params: { id: reportId } });
    },
    [router]
  );

  return (
    <SafeAreaView edges={["top"]} style={dashboardStyles.safeArea}>
      <StatusBar style="light" />
      <ScrollView
        style={dashboardStyles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={reportsRefreshing}
            onRefresh={() => {
              setLocationReloadSignal((current) => current + 1);
              void refreshReports();
            }}
            tintColor={colors.primary600}
          />
        }
      >
        <View style={[dashboardStyles.header, { paddingTop: Math.max(insets.top, 16) + 12 }]}>
          <View style={dashboardStyles.headerTop}>
            <View style={dashboardStyles.greeting}>
              <Text style={dashboardStyles.greetingTitle}>Halo, {displayName}</Text>
              <Text style={dashboardStyles.greetingSubtitle}>
                Selamat datang di KampusCare
              </Text>
            </View>
            <View style={dashboardStyles.headerActions}>
              <TouchableOpacity
                style={dashboardStyles.headerIconButton}
                onPress={() => router.push("/lacak-pelaporan")}
                accessibilityRole="button"
                accessibilityLabel={`Lacak laporan${activeReportCount ? `, ${activeReportCount} aktif` : ""}`}
              >
                <Ionicons name="notifications-outline" size={22} color={colors.surface} />
                {activeReportCount > 0 ? (
                  <View style={dashboardStyles.notificationBadge}>
                    <Text style={dashboardStyles.notificationBadgeText}>
                      {activeReportCount > 9 ? "9+" : activeReportCount}
                    </Text>
                  </View>
                ) : null}
              </TouchableOpacity>
              <TouchableOpacity
                style={dashboardStyles.avatarButton}
                onPress={() => router.push("/(tabs)/profil")}
                accessibilityRole="button"
                accessibilityLabel="Buka profil"
              >
                <Text style={dashboardStyles.avatarText}>{initial}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={dashboardStyles.searchField}>
            <Ionicons name="search-outline" size={20} color={colors.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Cari ruangan atau gedung"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel="Cari ruangan atau gedung"
              style={dashboardStyles.searchInput}
              maxFontSizeMultiplier={1.3}
            />
            {search ? (
              <TouchableOpacity
                onPress={() => setSearch("")}
                accessibilityRole="button"
                accessibilityLabel="Hapus pencarian"
                style={dashboardStyles.clearSearchButton}
              >
                <Ionicons name="close-circle" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={dashboardStyles.reportBanner}>
            <View style={dashboardStyles.reportBannerCopy}>
              <Text style={dashboardStyles.reportBannerTitle}>
                {role === "admin"
                  ? "Mode Admin: Kelola Laporan Masuk"
                  : "Ada yang rusak? Laporkan sekarang."}
              </Text>
              <Text style={dashboardStyles.reportBannerDescription}>
                {role === "admin"
                  ? `${activeReportCount} laporan aktif menunggu ditinjau atau diproses.`
                  : "Foto, isi detail, lalu simpan laporan."}
              </Text>
              <TouchableOpacity
                style={dashboardStyles.reportBannerButton}
                onPress={() =>
                  role === "admin"
                    ? router.push("/riwayat-pelaporan")
                    : openReportForm()
                }
                accessibilityRole="button"
                accessibilityLabel={
                  role === "admin" ? "Kelola laporan masuk" : "Lapor sekarang"
                }
              >
                <Text style={dashboardStyles.reportBannerButtonText}>
                  {role === "admin" ? "Proses Laporan" : "Lapor Sekarang"}
                </Text>
                <Ionicons name="arrow-forward" size={18} color={colors.surface} />
              </TouchableOpacity>
            </View>
            <View style={dashboardStyles.reportBannerIcon}>
              <Ionicons
                name={role === "admin" ? "shield-checkmark-outline" : "construct-outline"}
                size={40}
                color={colors.primary800}
              />
            </View>
          </View>
        </View>

        <View style={dashboardStyles.content}>
          <View style={dashboardStyles.section}>
            <View style={dashboardStyles.sectionHeader}>
              <Text style={dashboardStyles.sectionTitle}>Kategori Kerusakan</Text>
              <TouchableOpacity
                onPress={() => setShowAllCategories((current) => !current)}
                accessibilityRole="button"
                accessibilityLabel={showAllCategories ? "Tampilkan kategori utama" : "Lihat semua kategori"}
                style={dashboardStyles.sectionLink}
              >
                <Text style={dashboardStyles.sectionLinkText}>
                  {showAllCategories ? "Tutup" : "Lihat semua"}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={dashboardStyles.categoryGrid}>
              {displayedDamageTypes.map((damageType) => (
                <TouchableOpacity
                  key={damageType}
                  style={dashboardStyles.categoryCard}
                  onPress={() => openReportForm(damageType)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={`Buat laporan: ${damageType}`}
                >
                  <View style={dashboardStyles.categoryIcon}>
                    <Ionicons name={DAMAGE_ICONS[damageType]} size={22} color={colors.primary800} />
                  </View>
                  <Text style={dashboardStyles.categoryLabel} numberOfLines={2}>
                    {damageType.replace(/\//g, " / ")}
                  </Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={dashboardStyles.section}>
            <View style={dashboardStyles.sectionHeader}>
              <Text style={dashboardStyles.sectionTitle}>
                {search.trim() ? "Hasil Ruangan" : "Ruangan Kampus"}
              </Text>
            </View>
            {filteredRooms.length ? (
              <RoomCards items={filteredRooms} onSelectRoom={openRoom} />
            ) : (
              <EmptyState
                title="Ruangan tidak ditemukan"
                description="Coba kata kunci nama ruangan atau gedung lainnya."
                actionLabel="Hapus Pencarian"
                onAction={() => setSearch("")}
              />
            )}
          </View>

          <View style={dashboardStyles.section}>
            <View style={dashboardStyles.sectionHeader}>
              <Text style={dashboardStyles.sectionTitle}>Status Ruang Kelas</Text>
            </View>
            <View style={dashboardStyles.roomStatusGrid}>
              <RoomStatusCard label="Kosong" count={rooms.filter((room) => room.status === "empty").length} color={colors.successText} background={colors.successSurface} icon="checkmark-circle-outline" />
              <RoomStatusCard label="Terpakai" count={rooms.filter((room) => room.status === "occupied").length} color={colors.errorText} background={colors.errorSurface} icon="people-outline" />
              <RoomStatusCard label="Akan datang" count={rooms.filter((room) => room.status === "upcoming").length} color={colors.warningText} background={colors.warningSurface} icon="time-outline" />
              <RoomStatusCard label="Perbaikan" count={rooms.filter((room) => room.status === "maintenance").length} color={colors.textBody} background={colors.fieldSurface} icon="construct-outline" />
            </View>
          </View>

          <View style={dashboardStyles.section}>
            <View style={dashboardStyles.sectionHeader}>
              <Text style={dashboardStyles.sectionTitle}>Laporan Terbaru</Text>
              <TouchableOpacity
                onPress={() => router.push("/riwayat-pelaporan")}
                accessibilityRole="button"
                accessibilityLabel="Lihat semua laporan"
                style={dashboardStyles.sectionLink}
              >
                <Text style={dashboardStyles.sectionLinkText}>Lihat semua</Text>
              </TouchableOpacity>
            </View>
            {reportsError ? <Banner variant="error" message={reportsError} /> : null}
            {reportsLoading ? (
              <Skeleton />
            ) : reports.length === 0 ? (
              <EmptyState
                title="Belum ada laporan"
                description="Laporan yang Anda simpan akan tampil di sini."
                actionLabel="Buat Laporan"
                onAction={() => openReportForm()}
              />
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={dashboardStyles.reportList}
              >
                {recentReports.map((report) => (
                  <TouchableOpacity
                    key={report.id}
                    style={dashboardStyles.latestReportCard}
                    onPress={() => openReport(report.id)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={`Buka laporan ${report.ticket_code ?? report.id}`}
                  >
                    {report.photo_urls[0] ? (
                      <Image
                        source={{ uri: report.photo_urls[0] }}
                        style={dashboardStyles.latestReportImage}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                        accessibilityLabel="Foto laporan"
                      />
                    ) : (
                      <View style={dashboardStyles.latestReportPlaceholder}>
                        <Ionicons name="construct-outline" size={32} color={colors.primary800} />
                      </View>
                    )}
                    <View style={dashboardStyles.latestReportContent}>
                      <View style={dashboardStyles.latestReportHeading}>
                        <Text style={dashboardStyles.latestReportTitle} numberOfLines={1}>
                          {report.room || report.location}
                          {report.building ? `, ${report.building}` : ""}
                        </Text>
                        <ReportStatusBadge status={report.status ?? "dikirim"} />
                      </View>
                      <Text style={dashboardStyles.latestReportDescription} numberOfLines={1}>
                        {report.damage_type ?? "Kerusakan fasilitas"}
                      </Text>
                      <Text style={dashboardStyles.latestReportDate}>
                        {formatDate(report.created_at)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
            {reports.length > 0 ? (
              <TouchableOpacity
                style={dashboardStyles.refreshReports}
                onPress={() => void refreshReports()}
                disabled={reportsRefreshing}
                accessibilityRole="button"
                accessibilityState={{ disabled: reportsRefreshing }}
              >
                <Ionicons name="refresh-outline" size={18} color={colors.primary600} />
                <Text style={dashboardStyles.sectionLinkText}>
                  {reportsRefreshing ? "Memuat..." : "Muat ulang"}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {!search.trim() ? (
            <View style={dashboardStyles.section}>
              <View style={dashboardStyles.sectionHeader}>
                <Text style={dashboardStyles.sectionTitle}>Lokasi Kampus</Text>
                <TouchableOpacity
                  style={dashboardStyles.sectionLink}
                  onPress={() => setLocationReloadSignal((current) => current + 1)}
                  accessibilityRole="button"
                  accessibilityLabel="Muat ulang lokasi"
                >
                  <Ionicons name="refresh-outline" size={18} color={colors.primary600} />
                  <Text style={dashboardStyles.sectionLinkText}>Muat ulang</Text>
                </TouchableOpacity>
              </View>
              <Text style={dashboardStyles.sectionDescription}>
                Data lokasi publik dari NTHU Taiwan, bukan fasilitas resmi kampus.
              </Text>
              <RoomList reloadSignal={locationReloadSignal} />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function RoomStatusCard({
  label,
  count,
  color,
  background,
  icon,
}: {
  label: string;
  count: number;
  color: string;
  background: string;
  icon: IconName;
}) {
  return (
    <Card style={[dashboardStyles.roomStatusCard, { backgroundColor: background }]}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[typography.heading, { color }]}>{count}</Text>
      <Text style={[typography.caption, { color }]}>{label}</Text>
    </Card>
  );
}

const dashboardStyles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.primary800 },
  scrollView: { backgroundColor: colors.background },
  header: {
    backgroundColor: colors.primary800,
    paddingHorizontal: spacing.screen,
    paddingTop: Platform.OS === "web" ? spacing.base : spacing.sm,
    paddingBottom: Platform.OS === "web" ? spacing.xxl : spacing.xl,
    borderBottomLeftRadius: spacing.radiusHero,
    borderBottomRightRadius: spacing.radiusHero,
    gap: spacing.lg,
  },
  headerTop: { maxWidth: 960, width: "100%", alignSelf: "center", flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.base },
  greeting: { flex: 1, gap: spacing.xs },
  greetingTitle: { ...typography.heading, color: colors.surface },
  greetingSubtitle: { ...typography.caption, color: colors.surface },
  headerActions: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  headerIconButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 22, backgroundColor: "rgba(255,255,255,0.16)" },
  notificationBadge: { position: "absolute", top: 0, right: 0, minWidth: 18, height: 18, paddingHorizontal: 3, alignItems: "center", justifyContent: "center", borderRadius: 9, backgroundColor: colors.surface },
  notificationBadgeText: { ...typography.caption, color: colors.primary800, fontSize: 10, lineHeight: 14 },
  avatarButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 22, backgroundColor: colors.surface },
  avatarText: { ...typography.label, color: colors.primary800 },
  searchField: { maxWidth: 960, width: "100%", minHeight: 52, alignSelf: "center", flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, borderRadius: spacing.radiusHero, backgroundColor: colors.surface },
  searchInput: { ...typography.body, flex: 1, color: colors.textStrong, paddingVertical: spacing.sm },
  clearSearchButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  reportBanner: { maxWidth: 960, width: "100%", minHeight: 168, alignSelf: "center", flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.base, padding: spacing.lg, borderRadius: spacing.radiusPanel, backgroundColor: colors.surface },
  reportBannerCopy: { flex: 1, alignItems: "flex-start", gap: spacing.sm },
  reportBannerTitle: { ...typography.heading, color: colors.textStrong, maxWidth: 300 },
  reportBannerDescription: { ...typography.caption, color: colors.textBody },
  reportBannerButton: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, paddingHorizontal: spacing.base, borderRadius: spacing.radiusControl, backgroundColor: colors.primary600 },
  reportBannerButtonText: { ...typography.label, color: colors.surface },
  reportBannerIcon: { width: 64, height: 64, alignItems: "center", justifyContent: "center", borderRadius: 32, backgroundColor: colors.primary100 },
  content: { width: "100%", maxWidth: 960, alignSelf: "center", paddingHorizontal: spacing.screen, paddingTop: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.xl },
  section: { gap: spacing.md },
  sectionHeader: { minHeight: 32, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.base },
  sectionTitle: { ...typography.heading, color: colors.textStrong },
  sectionLink: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs, paddingHorizontal: spacing.xs },
  sectionLinkText: { ...typography.caption, color: colors.primary600 },
  sectionDescription: { ...typography.caption, color: colors.textMuted },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: spacing.md },
  categoryCard: { width: "48%", minHeight: 108, flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.md, paddingHorizontal: spacing.sm, overflow: "hidden", borderRadius: spacing.radiusPanel, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  categoryIcon: { width: 40, height: 40, flexShrink: 0, alignItems: "center", justifyContent: "center", borderRadius: spacing.radiusControl, backgroundColor: colors.primary100 },
  categoryLabel: { ...typography.label, flex: 1, flexShrink: 1, minWidth: 0, color: colors.textStrong },
  roomStatusGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  roomStatusCard: { width: "48%", minHeight: 100, alignItems: "flex-start", justifyContent: "center", gap: spacing.xs },
  reportList: { gap: spacing.md, paddingBottom: spacing.sm },
  latestReportCard: { width: 280, overflow: "hidden", borderRadius: spacing.radiusPanel, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  latestReportImage: { width: "100%", height: 128, backgroundColor: colors.primary50 },
  latestReportPlaceholder: { height: 128, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary50 },
  latestReportContent: { gap: spacing.xs, padding: spacing.md },
  latestReportHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  latestReportTitle: { ...typography.label, flex: 1, flexShrink: 1, minWidth: 0, color: colors.textStrong },
  latestReportDescription: { ...typography.caption, color: colors.textBody },
  latestReportDate: { ...typography.caption, color: colors.textMuted },
  refreshReports: { minHeight: 44, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingHorizontal: spacing.sm },
});
