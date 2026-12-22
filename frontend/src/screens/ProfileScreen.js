import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
  TextInput,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { getApiBaseUrl, resolveAssetUrl } from '../constants/api';
import { useAppState } from '../context/AppStateContext';
import { MapView as ProfileMapView, Marker as ProfileMarker } from '../utils/nativeMaps';

const ProfileHistoryItem = React.memo(function ProfileHistoryItem({ item, baseUrl }) {
  const { colors } = useAppState();
  const resolvedPhotoUrl = resolveAssetUrl(item.photo_url, baseUrl);
  const photoSource = resolvedPhotoUrl
    ? { uri: resolvedPhotoUrl }
    : item.photoUri
    ? { uri: item.photoUri }
    : null;

  const statusNorm = (item.status || 'menunggu').toLowerCase();
  const isSuccess = statusNorm === 'selesai';
  const isWarning = statusNorm === 'menunggu';
  const statusDisplay = statusNorm.charAt(0).toUpperCase() + statusNorm.slice(1);

  const dateDisplay = item.created_at
    ? new Date(item.created_at).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : item.date || 'Hari ini';

  const rawLat = item.latitude ?? item.location_latitude;
  const rawLng = item.longitude ?? item.location_longitude;
  const hasCoords =
    rawLat !== null &&
    rawLat !== undefined &&
    rawLng !== null &&
    rawLng !== undefined &&
    Number.isFinite(Number(rawLat)) &&
    Number.isFinite(Number(rawLng));
  const lat = hasCoords ? Number(rawLat) : 0;
  const lng = hasCoords ? Number(rawLng) : 0;

  return (
    <View
      style={[
        styles.historyCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={styles.historyTopRow}>
        {photoSource ? (
          <Image
            source={photoSource}
            style={[styles.historyPhoto, { backgroundColor: colors.surfaceAlt }]}
            accessibilityLabel="Foto laporan kerusakan"
          />
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={[styles.historyTitle, { color: colors.textPrimary }]}>{item.title}</Text>
          <Text style={[styles.historyLocation, { color: colors.textSecondary }]}>
            📍 {item.location_detail || item.location || 'Kampus'}
          </Text>
          {item.description ? (
            <Text
              style={[styles.historyDescription, { color: colors.textPrimary }]}
              numberOfLines={3}
            >
              {item.description}
            </Text>
          ) : null}
          <Text style={[styles.historyDate, { color: colors.textSecondary }]}>{dateDisplay}</Text>
        </View>
        <View
          style={[
            styles.reportStatusBadge,
            isSuccess ? styles.badgeSuccess : isWarning ? styles.badgeDanger : styles.badgeWarning,
          ]}
        >
          <Text style={styles.reportStatusText}>{statusDisplay}</Text>
        </View>
      </View>
      {hasCoords ? (
        <View style={styles.historyLocationInfo}>
          <Text style={[styles.historyCoordinates, { color: colors.textSecondary }]}>
            {lat.toFixed(6)}, {lng.toFixed(6)}
          </Text>
          {item.location_address || item.address ? (
            <Text
              style={[styles.historyAddress, { color: colors.textPrimary }]}
              numberOfLines={2}
            >
              {item.location_address || item.address}
            </Text>
          ) : null}
          {ProfileMapView ? (
            <ProfileMapView
              style={styles.historyMap}
              scrollEnabled={false}
              zoomEnabled={false}
              pitchEnabled={false}
              rotateEnabled={false}
              initialRegion={{
                latitude: lat,
                longitude: lng,
                latitudeDelta: 0.004,
                longitudeDelta: 0.004,
              }}
            >
              <ProfileMarker coordinate={{ latitude: lat, longitude: lng }} />
            </ProfileMapView>
          ) : null}
        </View>
      ) : null}
    </View>
  );
});

export default function ProfileScreen({
  userProfile,
  reportHistory = [],
  isLoading = false,
  reportsError = null,
  onRetryReports,
  handleLogout,
  authToken = null,
}) {
  const baseUrl = useMemo(() => getApiBaseUrl(), []);
  const {
    displayName,
    isDark,
    colors,
    notificationsEnabled,
    isHydrated,
    appState,
    lastBackgroundAt,
    lifecycleHistory,
    updateDisplayName,
    toggleTheme,
    toggleNotifications,
    resetPreferences,
  } = useAppState();

  const effectiveName = displayName || userProfile?.name || 'Mahasiswa';
  // Local state (UI sementara): mode edit & input draft sebelum disimpan ke global state
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(effectiveName);

  useEffect(() => {
    if (!isEditingName) {
      setNameDraft(effectiveName);
    }
  }, [effectiveName, isEditingName]);

  const handleSaveName = useCallback(() => {
    const trimmed = nameDraft.trim();
    if (!trimmed) return;
    updateDisplayName(trimmed);
    setIsEditingName(false);
  }, [nameDraft, updateDisplayName]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile Header Card */}
      <View
        style={[
          styles.profileHeaderCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {userProfile?.avatar ? (
          <Image source={{ uri: userProfile.avatar }} style={styles.profileAvatarLarge} />
        ) : (
          <View style={[styles.profileAvatarLarge, { backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }]}>
            <Text style={{ color: colors.onAccent, fontSize: 28, fontWeight: '800' }}>
              {String(effectiveName || 'KC').trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
            </Text>
          </View>
        )}
        <Text style={[styles.profileName, { color: colors.textPrimary }]}>{effectiveName}</Text>
        <Text style={[styles.profileNim, { color: colors.textSecondary }]}>
          {userProfile?.role === 'admin' ? 'Role: Administrator' : `NIM: ${userProfile?.nim || '-'}`}
        </Text>
        <Text style={[styles.profileMajor, { color: colors.accent }]}>
          {userProfile?.major || '-'}
        </Text>
        {userProfile?.email && (
          <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>
            ✉️ {userProfile.email}
          </Text>
        )}

        {__DEV__ ? (
          <>
            <View style={styles.badgeProfileStorage}>
              <Text style={styles.badgeProfileStorageText}>
                ✓ Profil tersimpan di AsyncStorage (Non-Sensitif)
              </Text>
            </View>
            <View style={styles.badgeSessionStorage}>
              <Text style={styles.badgeSessionStorageText}>
                {Platform.OS !== 'web'
                  ? '🔒 Sesi aktif terverifikasi dari Expo SecureStore'
                  : '💻 Sesi aktif terverifikasi (In-Memory Web Demo)'}
              </Text>
            </View>
          </>
        ) : null}
      </View>

      {/* Riwayat Pelaporan Header */}
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Riwayat Pelaporan Saya</Text>
        <Text
          style={[
            styles.badgeCounterText,
            { color: colors.accent, backgroundColor: colors.surfaceAlt },
          ]}
        >
          {reportHistory.length} Laporan
        </Text>
      </View>

      {/* List Riwayat Pelaporan: loading → error + retry → empty → list */}
      {isLoading && reportHistory.length === 0 ? (
        <View
          style={[
            styles.emptyHistoryCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <ActivityIndicator size="small" color={colors.accent} />
          <Text style={[styles.emptyHistorySubtext, { color: colors.textSecondary }]}>
            Memuat riwayat laporan...
          </Text>
        </View>
      ) : reportsError && reportHistory.length === 0 ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorCardTitle}>Gagal Memuat Laporan</Text>
          <Text style={styles.errorCardMessage}>{reportsError}</Text>
          <TouchableOpacity
            style={styles.errorRetryButton}
            onPress={onRetryReports}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Coba Lagi memuat laporan"
          >
            <Text style={styles.errorRetryButtonText}>Coba Lagi</Text>
          </TouchableOpacity>
        </View>
      ) : reportHistory.length === 0 ? (
        <View
          style={[
            styles.emptyHistoryCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={styles.emptyHistoryIcon}>📝</Text>
          <Text style={[styles.emptyHistoryText, { color: colors.textSecondary }]}>
            Belum ada riwayat laporan kerusakan.
          </Text>
          <Text style={[styles.emptyHistorySubtext, { color: colors.textSecondary }]}>
            Gunakan tab Camera untuk membuat laporan pertama Anda.
          </Text>
        </View>
      ) : (
        reportHistory.map((item) => (
          <ProfileHistoryItem key={item.id} item={item} baseUrl={baseUrl} />
        ))
      )}

      {/* Pengaturan & Preferensi (Settings - Global State + AsyncStorage) */}
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Pengaturan & Preferensi
        </Text>
        <Text
          style={[
            styles.badgeCounterText,
            { color: colors.accent, backgroundColor: colors.surfaceAlt },
          ]}
        >
          {isHydrated ? 'Tersimpan' : 'Memuat...'}
        </Text>
      </View>

      <View
        style={[
          styles.settingsCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {/* Edit Nama Tampilan */}
        <View style={styles.settingBlock}>
          <View style={styles.settingHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
                Nama Tampilan
              </Text>
              <Text style={[styles.settingHint, { color: colors.textSecondary }]}>
                Perubahan langsung tampil di Home & Profile.
              </Text>
            </View>
            {!isEditingName && (
              <TouchableOpacity
                style={[styles.smallActionBtn, { backgroundColor: colors.surfaceAlt }]}
                onPress={() => setIsEditingName(true)}
                activeOpacity={0.8}
              >
                <Text style={[styles.smallActionBtnText, { color: colors.accent }]}>Ubah</Text>
              </TouchableOpacity>
            )}
          </View>

          {isEditingName ? (
            <View style={styles.editNameRow}>
              <TextInput
                style={[
                  styles.nameInput,
                  {
                    color: colors.textPrimary,
                    backgroundColor: colors.surfaceAlt,
                    borderColor: colors.border,
                  },
                ]}
                value={nameDraft}
                onChangeText={setNameDraft}
                placeholder="Masukkan nama tampilan"
                placeholderTextColor={colors.textSecondary}
              />
              <TouchableOpacity
                style={[styles.saveNameBtn, { backgroundColor: colors.accent }]}
                onPress={handleSaveName}
                activeOpacity={0.8}
              >
                <Text style={[styles.saveNameBtnText, { color: colors.onAccent }]}>Simpan</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.cancelNameBtn, { backgroundColor: colors.surfaceAlt }]}
                onPress={() => {
                  setNameDraft(effectiveName);
                  setIsEditingName(false);
                }}
                activeOpacity={0.8}
              >
                <Text style={[styles.cancelNameBtnText, { color: colors.textPrimary }]}>Batal</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Toggle Tema Gelap */}
        <View style={styles.settingSwitchRow}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
              Tema Gelap (Dark Mode)
            </Text>
            <Text style={[styles.settingHint, { color: colors.textSecondary }]}>
              Preferensi tampilan disimpan otomatis di perangkat.
            </Text>
          </View>
          <Switch value={isDark} onValueChange={toggleTheme} />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Toggle Notifikasi */}
        <View style={styles.settingSwitchRow}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
              Notifikasi Laporan Lokal
            </Text>
            <Text style={[styles.settingHint, { color: colors.textSecondary }]}>
              Tampilkan notifikasi lokal saat laporan berhasil dikirim.
            </Text>
          </View>
          <Switch value={notificationsEnabled} onValueChange={toggleNotifications} />
        </View>

        <TouchableOpacity
          style={[styles.resetPrefsBtn, { backgroundColor: colors.surfaceAlt }]}
          onPress={resetPreferences}
          activeOpacity={0.8}
        >
          <Text style={[styles.resetPrefsBtnText, { color: colors.textSecondary }]}>
            Reset Preferensi Tersimpan
          </Text>
        </TouchableOpacity>
      </View>

      {__DEV__ ? (
        <>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              App Lifecycle Monitor
            </Text>
            <Text
              style={[
                styles.badgeCounterText,
                { color: colors.accent, backgroundColor: colors.surfaceAlt },
              ]}
            >
              {appState.toUpperCase()}
            </Text>
          </View>

          <View
            style={[
              styles.settingsCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.settingHint, { color: colors.textSecondary, marginBottom: 8 }]}>
              {lastBackgroundAt
                ? `Terakhir masuk background: ${new Date(lastBackgroundAt).toLocaleTimeString('id-ID')}`
                : 'Belum berpindah ke background pada sesi ini.'}
            </Text>
            {lifecycleHistory.map((entry, index) => (
              <View key={`${entry.at}-${index}`} style={styles.lifecycleRow}>
                <Text style={[styles.lifecycleStateText, { color: colors.textPrimary }]}>
                  • {entry.state.toUpperCase()}
                </Text>
                <Text style={[styles.lifecycleTimeText, { color: colors.textSecondary }]}>
                  {new Date(entry.at).toLocaleTimeString('id-ID')}
                </Text>
              </View>
            ))}
          </View>
        </>
      ) : null}

      {/* Tombol Logout: Menghapus token dari SecureStore */}
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleLogout}
        activeOpacity={0.8}
      >
        <Text style={styles.logoutButtonText}>Keluar / Logout</Text>
      </TouchableOpacity>
      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  content: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
  },
  profileHeaderCard: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  profileAvatarLarge: {
    width: 84,
    height: 84,
    borderRadius: 42,
    marginBottom: 12,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  profileNim: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 2,
  },
  profileMajor: {
    fontSize: 13,
    color: '#4F46E5',
    fontWeight: '600',
    marginTop: 4,
  },
  profileEmail: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },
  badgeProfileStorage: {
    marginTop: 12,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  badgeProfileStorageText: {
    fontSize: 11,
    color: '#166534',
    fontWeight: '600',
  },
  badgeSessionStorage: {
    marginTop: 6,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  badgeSessionStorageText: {
    fontSize: 11,
    color: '#3730A3',
    fontWeight: '600',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 0,
  },
  badgeCounterText: {
    fontSize: 13,
    color: '#4F46E5',
    fontWeight: '600',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 10,
  },
  emptyHistoryCard: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyHistoryIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  emptyHistoryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  emptyHistorySubtext: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 4,
    textAlign: 'center',
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  historyTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FECACA',
    gap: 8,
  },
  errorCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#991B1B',
    textAlign: 'center',
  },
  errorCardMessage: {
    fontSize: 13,
    color: '#B91C1C',
    textAlign: 'center',
    lineHeight: 19,
  },
  errorRetryButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 4,
  },
  errorRetryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  historyPhoto: {
    width: 56,
    height: 56,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: '#E2E8F0',
  },
  historyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  historyLocation: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  historyLocationInfo: {
    marginTop: 10,
  },
  historyCoordinates: {
    fontSize: 11,
    color: '#64748B',
  },
  historyAddress: {
    fontSize: 12,
    color: '#334155',
    marginTop: 3,
  },
  historyMap: {
    width: '100%',
    height: 120,
    borderRadius: 10,
    marginTop: 6,
  },
  historyDescription: {
    fontSize: 13,
    color: '#334155',
    marginTop: 6,
    lineHeight: 18,
  },
  historyDate: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  reportStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeSuccess: {
    backgroundColor: '#DCFCE7',
  },
  badgeWarning: {
    backgroundColor: '#FEF3C7',
  },
  badgeDanger: {
    backgroundColor: '#FEE2E2',
  },
  reportStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  logoutButton: {
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#991B1B',
    fontWeight: '700',
    fontSize: 14,
  },
  settingsCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  settingBlock: {
    gap: 10,
  },
  settingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  settingSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  settingHint: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  smallActionBtn: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  smallActionBtnText: {
    color: '#4F46E5',
    fontWeight: '700',
    fontSize: 12,
  },
  editNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nameInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  saveNameBtn: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  saveNameBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  cancelNameBtn: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
  },
  cancelNameBtnText: {
    color: '#334155',
    fontWeight: '600',
    fontSize: 12,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  resetPrefsBtn: {
    marginTop: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  resetPrefsBtnText: {
    color: '#475569',
    fontWeight: '700',
    fontSize: 12,
  },
  lifecycleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  lifecycleStateText: {
    fontSize: 12,
    fontWeight: '700',
  },
  lifecycleTimeText: {
    fontSize: 12,
  },
});
