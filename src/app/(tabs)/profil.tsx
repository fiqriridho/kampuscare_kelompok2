import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { useFocusEffect, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { useReportDraft } from "../../context/ReportDraftContext";
import type { FacilityReportRow } from "../../services/reportService";
import { getReportErrorMessage, reportService } from "../../services/reportService";
import { Button } from "../../components/ui/Button";
import { Banner } from "../../components/ui/Banner";
import { Card } from "../../components/ui/Card";
import { colors } from "../../theme/colors";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";

const getStatus = (report: FacilityReportRow) => report.status ?? "dikirim";

type MenuRowProps = {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  subtitle: string;
  badge?: number;
  onPress: () => void;
};

function MenuRow({ icon, title, subtitle, badge, onPress }: MenuRowProps) {
  return (
    <TouchableOpacity
      style={profileStyles.menuRow}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <View style={profileStyles.menuIcon}>
        <Ionicons name={icon} size={22} color={colors.primary800} />
      </View>
      <View style={profileStyles.menuText}>
        <Text style={profileStyles.menuTitle}>{title}</Text>
        <Text style={profileStyles.menuSubtitle}>{subtitle}</Text>
      </View>
      {badge !== undefined && badge > 0 ? (
        <View style={profileStyles.countBadge}>
          <Text style={profileStyles.countBadgeText}>{badge}</Text>
        </View>
      ) : null}
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

export default function ProfilScreen() {
  const router = useRouter();
  const { email, isReady, isAuthenticated, role, signOut, userId } = useAuth();
  const { clearDraft } = useReportDraft();
  const [reports, setReports] = useState<FacilityReportRow[]>([]);
  const [localReportCount, setLocalReportCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);

  const loadReports = useCallback(async (active?: () => boolean) => {
    if (!userId) {
      setError("Sesi akun tidak tersedia. Silakan masuk kembali.");
      setIsLoading(false);
      return;
    }
    try {
      const data =
        role === "admin"
          ? await reportService.getAllReports()
          : await reportService.getUserReports(userId);
      if (!active || active()) {
        setReports(data);
        setLocalReportCount(0);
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

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadReports();
    setIsRefreshing(false);
  };

  const handleSignOut = () => {
    Alert.alert(
      "Keluar dari akun?",
      "Anda perlu masuk lagi untuk membuat laporan.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Keluar",
          style: "destructive",
          onPress: () => {
            setIsSigningOut(true);
            void signOut()
              .then(() => {
                clearDraft();
                router.replace("/login");
              })
              .catch((signOutError: unknown) => {
                Alert.alert(
                  "Gagal keluar",
                  signOutError instanceof Error ? signOutError.message : "Silakan coba lagi."
                );
              })
              .finally(() => setIsSigningOut(false));
          },
        },
      ]
    );
  };

  if (!isReady || !isAuthenticated) return null;

  const activeCount = reports.filter((report) =>
    ["dikirim", "diterima", "diproses"].includes(getStatus(report))
  ).length;
  const processingCount = reports.filter((report) =>
    ["diterima", "diproses"].includes(getStatus(report))
  ).length;
  const completedCount = reports.filter((report) => getStatus(report) === "selesai").length;
  const displayName = email?.split("@")[0] || "Mahasiswa";
  const initial = displayName.trim().charAt(0).toUpperCase() || "M";

  return (
    <SafeAreaView edges={["top"]} style={profileStyles.safeArea}>
      <StatusBar style="dark" />
      <LinearGradient
        colors={[colors.primary50, colors.surface]}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={profileStyles.scrollContent}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void handleRefresh()} tintColor={colors.primary600} />}
      >
        <View style={profileStyles.content}>
          <Text style={profileStyles.title}>Profil</Text>

          <Card style={profileStyles.profileCard}>
            <View style={profileStyles.profileTop}>
              <View style={profileStyles.avatar}>
                <Text style={profileStyles.avatarText}>{initial}</Text>
              </View>
              <View style={profileStyles.identity}>
                <Text style={profileStyles.name} numberOfLines={1}>{displayName}</Text>
                <Text style={profileStyles.email} numberOfLines={2}>{email ?? "Email tidak tersedia"}</Text>
              </View>
            </View>
            <View style={profileStyles.roleBadge}>
              <Ionicons
                name={role === "admin" ? "shield-checkmark-outline" : "person-outline"}
                size={16}
                color={colors.primary800}
              />
              <Text style={profileStyles.roleText}>
                {role === "admin" ? "Admin" : "Mahasiswa"}
              </Text>
            </View>
            <View style={profileStyles.statsRow}>
              {isLoading ? (
                <ActivityIndicator color={colors.primary600} />
              ) : error && reports.length === 0 && localReportCount === 0 ? (
                <Text style={profileStyles.statsError}>Ringkasan belum tersedia</Text>
              ) : (
                <>
                  <View style={profileStyles.statItem}>
                    <Text style={profileStyles.statValue}>{reports.length + localReportCount}</Text>
                    <Text style={profileStyles.statLabel}>Total laporan</Text>
                  </View>
                  <View style={profileStyles.statDivider} />
                  <View style={profileStyles.statItem}>
                    <Text style={profileStyles.statValue}>{processingCount}</Text>
                    <Text style={profileStyles.statLabel}>Diproses</Text>
                  </View>
                  <View style={profileStyles.statDivider} />
                  <View style={profileStyles.statItem}>
                    <Text style={profileStyles.statValue}>{completedCount}</Text>
                    <Text style={profileStyles.statLabel}>Selesai</Text>
                  </View>
                </>
              )}
            </View>
          </Card>

          {error ? <Banner variant="error" message={error} /> : null}

          <Text style={profileStyles.sectionTitle}>
            {role === "admin" ? "Administrasi" : "Laporan"}
          </Text>
          <View style={profileStyles.menuGroup}>
            <MenuRow
              icon={role === "admin" ? "clipboard-outline" : "document-text-outline"}
              title={role === "admin" ? "Kelola Laporan Masuk" : "Riwayat Pelaporan"}
              subtitle={
                role === "admin"
                  ? "Tinjau dan proses semua laporan mahasiswa"
                  : "Lihat semua laporan yang pernah dikirim"
              }
              badge={role === "admin" ? activeCount : undefined}
              onPress={() => router.push("/riwayat-pelaporan")}
            />
            <View style={profileStyles.menuDivider} />
            <MenuRow
              icon="navigate-outline"
              title={role === "admin" ? "Laporan Aktif" : "Lacak Pelaporan"}
              subtitle={
                role === "admin"
                  ? "Pantau laporan yang belum selesai"
                  : "Pantau perkembangan laporan"
              }
              badge={activeCount}
              onPress={() => router.push("/lacak-pelaporan")}
            />
          </View>

          <Text style={profileStyles.sectionTitle}>Pengaturan</Text>
          <View style={profileStyles.menuGroup}>
            <MenuRow
              icon="notifications-outline"
              title="Notifikasi & Push"
              subtitle="Pengingat harian, token push, dan uji notifikasi"
              onPress={() => router.push("/push")}
            />
          </View>

          <View style={profileStyles.bottom}>
            <Button
              label="Keluar"
              variant="secondary"
              icon="log-out-outline"
              onPress={handleSignOut}
              disabled={isSigningOut}
              loading={isSigningOut}
              style={profileStyles.signOutButton}
            />
            <Text style={profileStyles.version}>KampusCare versi {Constants.expoConfig?.version ?? "1.0.0"}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const profileStyles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  scrollContent: { flexGrow: 1, paddingBottom: spacing.xl },
  content: { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: spacing.screen, paddingTop: Platform.OS === "web" ? spacing.xl : spacing.md, flex: 1 },
  title: { ...typography.title, color: colors.textStrong, marginBottom: spacing.lg },
  profileCard: { borderRadius: spacing.radiusHero, padding: spacing.lg },
  profileTop: { flexDirection: "row", alignItems: "center", gap: spacing.base },
  avatar: { width: 80, height: 80, alignItems: "center", justifyContent: "center", borderRadius: 40, backgroundColor: colors.primary100 },
  avatarText: { ...typography.display, color: colors.primary800 },
  identity: { flex: 1, gap: spacing.xs },
  name: { ...typography.heading, color: colors.textStrong },
  email: { ...typography.body, color: colors.textMuted },
  roleBadge: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: spacing.xs, marginTop: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: spacing.radiusBadge, backgroundColor: colors.primary100 },
  roleText: { ...typography.caption, color: colors.primary800 },
  statsRow: { minHeight: 66, flexDirection: "row", alignItems: "center", justifyContent: "space-around", marginTop: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
  statItem: { flex: 1, alignItems: "center", gap: spacing.xs },
  statValue: { ...typography.heading, color: colors.textStrong },
  statLabel: { ...typography.caption, color: colors.textMuted, textAlign: "center" },
  statDivider: { width: 1, height: 32, backgroundColor: colors.border },
  statsError: { ...typography.caption, color: colors.textMuted, textAlign: "center", flex: 1 },
  sectionTitle: { ...typography.heading, color: colors.textStrong, marginTop: spacing.xl, marginBottom: spacing.md },
  menuGroup: { borderRadius: spacing.radiusPanel, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.base },
  menuRow: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: spacing.md },
  menuIcon: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: spacing.radiusControl, backgroundColor: colors.primary100 },
  menuText: { flex: 1, gap: spacing.xs },
  menuTitle: { ...typography.label, color: colors.textStrong },
  menuSubtitle: { ...typography.caption, color: colors.textMuted },
  countBadge: { minWidth: 24, height: 24, alignItems: "center", justifyContent: "center", borderRadius: 12, paddingHorizontal: spacing.xs, backgroundColor: colors.primary600 },
  countBadgeText: { ...typography.caption, color: colors.surface },
  menuDivider: { height: 1, marginLeft: 56, backgroundColor: colors.border },
  bottom: { marginTop: "auto", paddingTop: spacing.xxl, alignItems: "center", gap: spacing.md },
  signOutButton: { width: "100%" },
  version: { ...typography.caption, color: colors.textMuted },
});
