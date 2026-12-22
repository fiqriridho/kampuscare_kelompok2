import React, { useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import ClassroomCard from '../components/ClassroomCard';
import ReportCard from '../components/ReportCard';
import useRooms from '../hooks/useRooms';
import { useAppState } from '../context/AppStateContext';

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

export default function HomeScreen({
  userProfile,
  reports = [],
  isLoadingReports = false,
  reportsError = null,
  onRetryReports,
  onNavigateReports,
}) {
  const { displayName, isDark, colors, appState } = useAppState();
  const effectiveName = displayName || userProfile?.name || 'Mahasiswa';
  const {
    rooms,
    isLoadingRooms,
    roomsError,
    isOffline,
    isRefreshing,
    fetchRooms,
    handleRefresh,
  } = useRooms();

  const displayReports = useMemo(() => {
    if (!Array.isArray(reports) || reports.length === 0) {
      return [];
    }
    return reports.slice(0, 5).map((r) => ({
      id: String(r.id),
      title: r.title,
      location: r.location_detail || r.classroom_name || 'Kampus',
      status: (r.status || 'menunggu').charAt(0).toUpperCase() + (r.status || 'menunggu').slice(1),
      date: r.created_at
        ? new Date(r.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
        : 'Hari ini',
    }));
  }, [reports]);

  const roomKeyExtractor = useCallback((item) => String(item.id), []);
  const renderRoomItem = useCallback(({ item }) => <ClassroomCard item={item} />, []);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          colors={[colors.accent]}
          tintColor={colors.accent}
        />
      }
    >
      <View style={styles.innerWrapper}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.greetingText, { color: colors.textSecondary }]}>
              Halo, {effectiveName} 👋
            </Text>
            <Text style={[styles.brandTitle, { color: colors.textPrimary }]}>KampusCare</Text>
            {__DEV__ ? (
              <Text style={[styles.lifecycleMetaText, { color: colors.textSecondary }]}>
                Tema: {isDark ? 'Gelap' : 'Terang'} · Lifecycle: {appState.toUpperCase()}
              </Text>
            ) : null}
          </View>
          {userProfile?.avatar ? (
            <Image
              source={{ uri: userProfile.avatar }}
              style={styles.headerAvatar}
              accessibilityLabel={`Foto profil ${effectiveName}`}
            />
          ) : (
            <View
              style={[styles.avatarFallback, { backgroundColor: colors.accent }]}
              accessibilityLabel={`Avatar ${effectiveName}`}
            >
              <Text style={[styles.avatarFallbackText, { color: colors.onAccent }]}>
                {getInitials(effectiveName)}
              </Text>
            </View>
          )}
        </View>

        {/* Main Menu Shortcuts / Hero Cards */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Menu Utama</Text>
        <View style={styles.menuContainer}>
          <TouchableOpacity
            style={[styles.menuCard, { backgroundColor: '#4F46E5' }]}
            activeOpacity={0.8}
            onPress={fetchRooms}
          >
            <Text style={styles.menuIconText}>🏫</Text>
            <Text style={styles.menuCardTitle}>Ruang Kelas</Text>
            <Text style={styles.menuCardSubtitle}>Cek Status Ruangan Kosong</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuCard, { backgroundColor: '#0EA5E9' }]}
            activeOpacity={0.8}
            onPress={onNavigateReports}
          >
            <Text style={styles.menuIconText}>🛠️</Text>
            <Text style={styles.menuCardTitle}>Fasilitas & Laporan</Text>
            <Text style={styles.menuCardSubtitle}>
              {userProfile?.role === 'admin' ? 'Kelola Tugas Perbaikan' : 'Laporkan Kerusakan Kampus'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Status Ruang Kelas Section */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginBottom: 0 }]}>
            Status Ruang Kelas
          </Text>
          <TouchableOpacity onPress={fetchRooms} activeOpacity={0.7}>
            <Text style={[styles.seeAllText, { color: colors.accent }]}>Muat Ulang</Text>
          </TouchableOpacity>
        </View>

        {/* Loading State */}
        {isLoadingRooms ? (
          <View
            style={[
              styles.roomLoadingContainer,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <ActivityIndicator size="small" color={colors.accent} />
            <Text style={[styles.roomLoadingText, { color: colors.textSecondary }]}>
              Memuat data... Mohon tunggu sebentar
            </Text>
          </View>
        ) : roomsError ? (
          /* Error State + Retry */
          <View style={styles.roomErrorContainer}>
            <View style={styles.roomErrorTextContainer}>
              <Text style={styles.roomErrorTitle}>
                {isOffline ? 'Anda Sedang Offline' : 'Gagal Memuat Data Ruangan'}
              </Text>
              <Text style={styles.roomErrorMessage}>{roomsError}</Text>
            </View>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={fetchRooms}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Coba Lagi memuat data ruangan"
            >
              <Text style={styles.retryButtonText}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        ) : rooms.length === 0 ? (
          /* Empty State */
          <View
            style={[
              styles.roomEmptyContainer,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.roomEmptyIcon}>📭</Text>
            <Text style={[styles.roomEmptyTitle, { color: colors.textPrimary }]}>
              Tidak Ada Data Ruangan
            </Text>
            <Text style={[styles.roomEmptyText, { color: colors.textSecondary }]}>
              Saat ini belum ada data ruangan yang tersedia.
            </Text>
            <TouchableOpacity
              style={[styles.emptyRetryButton, { backgroundColor: colors.accent }]}
              onPress={fetchRooms}
              activeOpacity={0.8}
            >
              <Text style={[styles.emptyRetryButtonText, { color: colors.onAccent }]}>
                Muat Ulang
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* Data Ruangan dari REST API */
          <FlatList
            horizontal
            data={rooms}
            keyExtractor={roomKeyExtractor}
            renderItem={renderRoomItem}
            showsHorizontalScrollIndicator={false}
            style={styles.horizontalScroll}
            contentContainerStyle={styles.horizontalScrollContent}
            initialNumToRender={5}
            maxToRenderPerBatch={5}
            windowSize={3}
          />
        )}

        {/* Laporan Kerusakan Teratas */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginBottom: 0 }]}>
            Laporan Kerusakan Teratas
          </Text>
          <TouchableOpacity onPress={onNavigateReports}>
            <Text style={[styles.seeAllText, { color: colors.accent }]}>Lihat Semua</Text>
          </TouchableOpacity>
        </View>

        {isLoadingReports && displayReports.length === 0 ? (
          <View
            style={[
              styles.roomLoadingContainer,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <ActivityIndicator size="small" color={colors.accent} />
            <Text style={[styles.roomLoadingText, { color: colors.textSecondary }]}>
              Memuat laporan terbaru...
            </Text>
          </View>
        ) : reportsError && displayReports.length === 0 ? (
          <View style={styles.roomErrorContainer}>
            <View style={styles.roomErrorTextContainer}>
              <Text style={styles.roomErrorTitle}>Gagal Memuat Laporan</Text>
              <Text style={styles.roomErrorMessage}>{reportsError}</Text>
            </View>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={onRetryReports}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Coba Lagi memuat laporan"
            >
              <Text style={styles.retryButtonText}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        ) : displayReports.length === 0 ? (
          <View
            style={[
              styles.roomEmptyContainer,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.roomEmptyIcon}>📝</Text>
            <Text style={[styles.roomEmptyTitle, { color: colors.textPrimary }]}>
              Belum Ada Laporan
            </Text>
            <Text style={[styles.roomEmptyText, { color: colors.textSecondary }]}>
              Laporan kerusakan fasilitas yang dikirim akan tampil di sini.
            </Text>
          </View>
        ) : (
          displayReports.map((report) => <ReportCard key={report.id} report={report} />)
        )}
        <View style={{ height: 100 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  innerWrapper: {
    width: '100%',
    maxWidth: 960,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  greetingText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1E293B',
  },
  lifecycleMetaText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '600',
  },
  headerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 12,
  },
  seeAllText: {
    fontSize: 14,
    color: '#4F46E5',
    fontWeight: '600',
  },
  menuContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  menuCard: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    justifyContent: 'space-between',
    minHeight: 120,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  menuIconText: {
    fontSize: 28,
  },
  menuCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 8,
  },
  menuCardSubtitle: {
    fontSize: 11,
    color: '#E0E7FF',
    marginTop: 2,
  },
  horizontalScroll: {
    marginHorizontal: -20,
  },
  horizontalScrollContent: {
    paddingHorizontal: 20,
  },
  roomLoadingContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
    minHeight: 110,
    gap: 8,
  },
  roomLoadingText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  roomErrorContainer: {
    backgroundColor: '#FEF2F2',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 20,
    alignItems: 'center',
    marginVertical: 4,
    gap: 12,
  },
  roomErrorTextContainer: {
    alignItems: 'center',
  },
  roomErrorTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#991B1B',
    textAlign: 'center',
  },
  roomErrorMessage: {
    fontSize: 13,
    color: '#B91C1C',
    marginTop: 4,
    textAlign: 'center',
    lineHeight: 19,
  },
  retryButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  roomEmptyContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
    minHeight: 110,
  },
  roomEmptyIcon: {
    fontSize: 26,
    marginBottom: 6,
  },
  roomEmptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  roomEmptyText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    textAlign: 'center',
  },
  emptyRetryButton: {
    marginTop: 10,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  emptyRetryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
