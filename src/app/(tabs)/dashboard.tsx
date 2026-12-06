import React, { useCallback, useState } from "react";
import {
  Alert,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { RoomList } from "../../components/RoomList";
import { RoomCards } from "../../components/RoomCards";
import { styles } from "../../style/UIstyles";
import { useAuth } from "../../context/AuthContext";
import { useReportDraft } from "../../context/ReportDraftContext";
import {
  getReportErrorMessage,
  reportService,
  type FacilityReportRow,
} from "../../services/reportService";

export default function Dashboard() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { clearDraft } = useReportDraft();

  const handlePress = () => {
    router.push("/laporan-kerusakan");
  };

  const handleLogout = async () => {
    try {
      await signOut();
      clearDraft();
      router.replace("/login");
    } catch (error) {
      Alert.alert(
        "Gagal Keluar",
        error instanceof Error ? error.message : "Sesi tidak dapat diakhiri."
      );
    }
  };

  const [search, setSearch] = useState("");
  const [reloadSignal, setReloadSignal] = useState(0);
  const [reports, setReports] = useState<FacilityReportRow[]>([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsRefreshing, setReportsRefreshing] = useState(false);
  const [reportsError, setReportsError] = useState("");

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const fetchReports = async () => {
        try {
          const data = await reportService.getReports();
          if (active) {
            setReports(data);
            setReportsError("");
          }
        } catch (error) {
          if (active) {
            setReportsError(getReportErrorMessage(error));
          }
        } finally {
          if (active) {
            setReportsLoading(false);
          }
        }
      };

      void fetchReports();
      return () => {
        active = false;
      };
    }, [])
  );

  const handleRefreshReports = async () => {
    setReportsRefreshing(true);
    setReportsError("");
    try {
      setReports(await reportService.getReports());
    } catch (error) {
      setReportsError(getReportErrorMessage(error));
    } finally {
      setReportsRefreshing(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={reportsRefreshing}
            onRefresh={() => {
              setReloadSignal((signal) => signal + 1);
              void handleRefreshReports();
            }}
            tintColor="#7F1D1D"
          />
        }
      >
        <View style={styles.content}>
          {/* Hero Banner Header (Refined Executive Burgundy Maroon) */}
          <View style={styles.heroCard}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroBadge}>
                <Text style={styles.heroBadgeText}>Portal Mahasiswa & Fasilitas</Text>
              </View>
              <TouchableOpacity
                style={styles.logoutButton}
                onPress={() => void handleLogout()}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Logout"
              >
                <Text style={styles.logoutButtonText}>Keluar</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.heroSubtitle}>Selamat Datang di</Text>
            <Text style={styles.heroTitle}>KampusCare</Text>
            <Text style={styles.heroDesc}>
              Platform resmi civitas akademika untuk monitoring ketersediaan ruang
              kelas dan pelaporan kendala fasilitas kampus.
            </Text>
          </View>

          {/* Fasilitas & Laporan Quick Actions */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Fasilitas & Laporan</Text>
            </View>

            <View style={styles.actionContainer}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={handlePress}
                activeOpacity={0.85}
              >
                <Text style={styles.actionButtonText}>Lapor Kerusakan</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Lokasi Kampus Section (External API NTHU) */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Lokasi Kampus</Text>
            </View>

            <Text style={styles.sectionDescription}>
              Data lokasi dari API eksternal NTHU Taiwan (bukan fasilitas resmi
              kampus).
            </Text>

            {/* Modern Clean Search Input */}
            <View style={styles.searchWrapper}>
              <TextInput
                style={styles.searchInput}
                placeholder="Cari lokasi..."
                placeholderTextColor="#94A3B8"
                value={search}
                onChangeText={setSearch}
              />
            </View>

            <TouchableOpacity
              style={styles.actionButton}
              activeOpacity={0.85}
              onPress={() => setReloadSignal((s) => s + 1)}
            >
              <Text style={styles.actionButtonText}>Muat Ulang Lokasi</Text>
            </TouchableOpacity>

            <RoomList search={search} reloadSignal={reloadSignal} />
          </View>

          {/* Ruang Kelas (Data Lokal KampusCare) */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Ruang Kelas</Text>
            </View>

            <Text style={styles.sectionDescription}>
              Lihat status dan informasi ruang kelas KampusCare.
            </Text>

            <RoomCards
              onSelectRoom={(roomId) => {
                router.push({
                  pathname: "/detail-ruangan",
                  params: { id: roomId },
                });
              }}
            />
          </View>

          {/* Status Ruang Kelas (Harmonious Pastel Cards) */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Status Ruang Kelas</Text>
            </View>

            <View style={styles.statusContainer}>
              <View style={styles.statusCardEmpty}>
                <Text style={styles.statusNumberEmpty}>1</Text>
                <Text style={[styles.statusLabel, { color: "#166534" }]}>
                  Kosong
                </Text>
              </View>

              <View style={styles.statusCardOccupied}>
                <Text style={styles.statusNumberOccupied}>1</Text>
                <Text style={[styles.statusLabel, { color: "#9F1239" }]}>
                  Terpakai
                </Text>
              </View>

              <View style={styles.statusCardUpcoming}>
                <Text style={styles.statusNumberUpcoming}>1</Text>
                <Text style={[styles.statusLabel, { color: "#92400E" }]}>
                  Akan Datang
                </Text>
              </View>

              <View style={styles.statusCardMaintenance}>
                <Text style={styles.statusNumberMaintenance}>1</Text>
                <Text style={[styles.statusLabel, { color: "#475569" }]}>
                  Perbaikan
                </Text>
              </View>
            </View>
          </View>

          {/* Laporan Terbaru dari Supabase */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Laporan Terbaru</Text>
              <TouchableOpacity
                onPress={() => void handleRefreshReports()}
                disabled={reportsRefreshing}
                accessibilityRole="button"
                accessibilityLabel="Muat ulang laporan"
              >
                <Text style={{ color: "#7F1D1D", fontWeight: "700" }}>
                  Muat Ulang
                </Text>
              </TouchableOpacity>
            </View>

            {reportsLoading ? (
              <Text style={styles.sectionDescription}>Memuat laporan...</Text>
            ) : reportsError ? (
              <Text style={{ color: "#9F1239" }}>{reportsError}</Text>
            ) : reports.length === 0 ? (
              <Text style={styles.sectionDescription}>
                Belum ada laporan yang dikirim.
              </Text>
            ) : (
              reports.map((report) => (
                <View
                  key={report.id}
                  style={[styles.reportCard, { marginBottom: 10 }]}
                >
                  <Text style={styles.reportTitle}>{report.location}</Text>
                  <Text style={styles.reportDescription}>
                    {report.description}
                  </Text>
                  <Text style={styles.reportFooterText}>
                    {report.damage_type ?? "Jenis belum tersedia"}
                    {report.severity ? ` · ${report.severity}` : ""}
                  </Text>
                  <Text style={styles.reportFooterText}>
                    {report.photo_urls.length} foto
                    {report.document_name
                      ? ` · Dokumen: ${report.document_name}`
                      : ""}
                  </Text>
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}