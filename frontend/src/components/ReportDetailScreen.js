import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { API_ENDPOINTS } from '../constants/api';
import { apiClient } from '../services/apiClient';
import { useAppState } from '../context/AppStateContext';
import logger from '../utils/logger';

export default function ReportDetailScreen({ reportId, onBack }) {
  const { colors } = useAppState();
  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const activeControllerRef = useRef(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      activeControllerRef.current?.abort();
    };
  }, []);

  const loadReport = useCallback(async () => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;

    setIsLoading(true);
    setErrorMessage('');

    try {
      const response = await apiClient.get(API_ENDPOINTS.REPORT_BY_ID(reportId), {
        signal: controller.signal,
      });
      if (!isMountedRef.current || controller.signal.aborted) return;

      if (!response?.data) {
        throw new Error('Detail laporan tidak ditemukan.');
      }
      setReport(response.data);
    } catch (error) {
      if (error?.name === 'AbortError' || !isMountedRef.current) return;
      logger.error('Gagal memuat detail laporan:', error);
      setErrorMessage(error.message || 'Detail laporan tidak dapat dimuat.');
    } finally {
      if (activeControllerRef.current === controller) {
        activeControllerRef.current = null;
      }
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [reportId]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.innerWrapper}>
        <TouchableOpacity
          onPress={onBack}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Kembali ke Home"
        >
          <Text style={[styles.backButtonText, { color: colors.accent }]}>‹ Kembali ke Home</Text>
        </TouchableOpacity>

        {isLoading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={[styles.stateText, { color: colors.textSecondary }]}>
              Memuat detail laporan...
            </Text>
          </View>
        ) : errorMessage ? (
          <View style={styles.stateContainer}>
            <Text style={[styles.errorText, { color: colors.error }]}>{errorMessage}</Text>
            <TouchableOpacity
              onPress={loadReport}
              style={[styles.retryButton, { backgroundColor: colors.accent }]}
              accessibilityRole="button"
              accessibilityLabel="Coba muat ulang detail laporan"
            >
              <Text style={[styles.retryButtonText, { color: colors.onAccent }]}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={[styles.heading, { color: colors.textSecondary }]}>Detail Laporan</Text>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {report.title || 'Laporan Kerusakan Fasilitas'}
            </Text>
            <Text style={[styles.status, { color: colors.accent }]}>
              Status: {String(report.status || 'menunggu')}
            </Text>

            <View style={[styles.section, { borderTopColor: colors.border }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Lokasi</Text>
              <Text style={[styles.value, { color: colors.textPrimary }]}>
                {report.location_detail || report.location || 'Tidak tersedia'}
              </Text>
            </View>
            <View style={[styles.section, { borderTopColor: colors.border }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Deskripsi</Text>
              <Text style={[styles.value, { color: colors.textPrimary }]}>
                {report.description || 'Tidak ada deskripsi.'}
              </Text>
            </View>
            <View style={[styles.section, { borderTopColor: colors.border }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Tanggal</Text>
              <Text style={[styles.value, { color: colors.textPrimary }]}>
                {report.created_at
                  ? new Date(report.created_at).toLocaleString('id-ID')
                  : 'Tidak tersedia'}
              </Text>
            </View>
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  innerWrapper: {
    flex: 1,
    width: '100%',
    maxWidth: 760,
  },
  backButton: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButtonText: {
    color: '#4F46E5',
    fontSize: 15,
    fontWeight: '700',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  heading: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  title: {
    color: '#0F172A',
    fontSize: 22,
    fontWeight: '800',
  },
  status: {
    color: '#4F46E5',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 10,
  },
  section: {
    borderTopColor: '#E2E8F0',
    borderTopWidth: 1,
    marginTop: 20,
    paddingTop: 16,
  },
  label: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  value: {
    color: '#1E293B',
    fontSize: 15,
    lineHeight: 22,
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  stateText: {
    color: '#64748B',
    marginTop: 12,
  },
  errorText: {
    color: '#B91C1C',
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#4F46E5',
    borderRadius: 10,
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
