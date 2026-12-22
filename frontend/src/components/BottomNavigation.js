import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '../context/AppStateContext';

function BottomNavigation({ activeTab, setActiveTab, userRole = 'mahasiswa' }) {
  const { colors } = useAppState();
  const { bottom } = useSafeAreaInsets();
  const isAdmin = userRole === 'admin';

  return (
    <View
      style={[
        styles.bottomNavContainer,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 72 + bottom,
          paddingBottom: bottom,
        },
      ]}
    >
      <TouchableOpacity
        style={styles.navItem}
        onPress={() => setActiveTab('Home')}
        accessibilityRole="tab"
        accessibilityLabel="Beranda"
        accessibilityState={{ selected: activeTab === 'Home' }}
      >
        <Text style={[styles.navIcon, activeTab === 'Home' && styles.activeNavIcon]}>🏠</Text>
        <Text
          style={[
            styles.navLabel,
            { color: colors.textSecondary },
            activeTab === 'Home' && { color: colors.accent, fontWeight: '700' },
          ]}
        >
          Home
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItemCamera}
        onPress={() => setActiveTab('Camera')}
        activeOpacity={0.85}
        accessibilityRole="tab"
        accessibilityLabel="Kamera Lapor Kerusakan"
        accessibilityState={{ selected: activeTab === 'Camera' }}
      >
        <View style={[styles.cameraNavCircle, { backgroundColor: colors.accent }]}>
          <Text style={styles.cameraNavIcon}>📷</Text>
        </View>
        <Text
          style={[
            styles.navLabel,
            { color: colors.textSecondary, marginTop: 4 },
            activeTab === 'Camera' && { color: colors.accent, fontWeight: '700' },
          ]}
        >
          Camera
        </Text>
      </TouchableOpacity>

      {/* Tab Khusus Admin: Tugas Perbaikan */}
      {isAdmin && (
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setActiveTab('Reports')}
          accessibilityRole="tab"
          accessibilityLabel="Tugas Perbaikan"
          accessibilityState={{ selected: activeTab === 'Reports' }}
        >
          <Text style={[styles.navIcon, activeTab === 'Reports' && styles.activeNavIcon]}>🔧</Text>
          <Text
            style={[
              styles.navLabel,
              { color: colors.textSecondary },
              activeTab === 'Reports' && { color: colors.accent, fontWeight: '700' },
            ]}
            numberOfLines={1}
          >
            Tugas
          </Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.navItem}
        onPress={() => setActiveTab('Profile')}
        accessibilityRole="tab"
        accessibilityLabel="Profil"
        accessibilityState={{ selected: activeTab === 'Profile' }}
      >
        <Text style={[styles.navIcon, activeTab === 'Profile' && styles.activeNavIcon]}>👤</Text>
        <Text
          style={[
            styles.navLabel,
            { color: colors.textSecondary },
            activeTab === 'Profile' && { color: colors.accent, fontWeight: '700' },
          ]}
        >
          Profile
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNavContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 72,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 16,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  navItemCamera: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    top: -14,
  },
  cameraNavCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  cameraNavIcon: {
    fontSize: 24,
  },
  navIcon: {
    fontSize: 22,
    opacity: 0.5,
  },
  activeNavIcon: {
    opacity: 1,
  },
  navLabel: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
});

export default React.memo(BottomNavigation);
