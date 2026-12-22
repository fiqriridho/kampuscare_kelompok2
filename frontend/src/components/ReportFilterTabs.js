import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { useAppState } from '../context/AppStateContext';

const FILTER_OPTIONS = [
  { key: 'Semua', label: 'Semua' },
  { key: 'menunggu', label: 'Menunggu' },
  { key: 'diproses', label: 'Diproses' },
  { key: 'selesai', label: 'Selesai' },
];

function ReportFilterTabs({ activeFilter, onSelectFilter, counts = {} }) {
  const { colors } = useAppState();

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {FILTER_OPTIONS.map((item) => {
          const isActive =
            activeFilter.toLowerCase() === item.key.toLowerCase();
          const count = counts[item.key.toLowerCase()] ?? counts[item.key];

          return (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.tabButton,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                isActive && { backgroundColor: colors.accent, borderColor: colors.accent },
              ]}
              onPress={() => onSelectFilter(item.key)}
              activeOpacity={0.7}
              accessibilityRole="tab"
              accessibilityLabel={`Filter ${item.label}${typeof count === 'number' ? `, ${count} laporan` : ''}`}
              accessibilityState={{ selected: isActive }}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: colors.textSecondary },
                  isActive && styles.activeTabText,
                  isActive && { color: colors.onAccent },
                ]}
              >
                {item.label}
              </Text>
              {typeof count === 'number' && (
                <View
                  style={[
                    styles.countBadge,
                    { backgroundColor: colors.border },
                    isActive && styles.activeCountBadge,
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
                      { color: colors.textPrimary },
                      isActive && styles.activeCountText,
                      isActive && { color: colors.onAccent },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 12,
  },
  scrollContent: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 2,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  activeTabText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  countBadge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
  },
  activeCountBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  countText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  activeCountText: {
    color: '#FFFFFF',
  },
});

export default React.memo(ReportFilterTabs);
