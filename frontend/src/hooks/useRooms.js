import { useState, useEffect, useCallback, useRef } from 'react';
import { API_ENDPOINTS } from '../constants/api';
import { getAuthToken } from '../services/tokenStorage';
import apiClient from '../services/apiClient';
import logger from '../utils/logger';

/**
 * Mapping status ruang dari REST API sesuai spesifikasi Task 03:
 * empty       → Kosong
 * occupied    → Digunakan
 * upcoming    → Akan Digunakan
 * maintenance → Maintenance
 */
export const mapRoomStatus = (status) => {
  const normalized = (status || '').toString().toLowerCase().trim();
  switch (normalized) {
    case 'empty':
    case 'kosong':
      return {
        label: 'Kosong',
        bgColor: '#DCFCE7', // soft green
        textColor: '#166534', // dark green
      };
    case 'occupied':
    case 'digunakan':
      return {
        label: 'Digunakan',
        bgColor: '#FEE2E2', // soft red
        textColor: '#991B1B', // dark red
      };
    case 'upcoming':
      return {
        label: 'Akan Digunakan',
        bgColor: '#FEF3C7', // soft amber
        textColor: '#92400E', // dark amber
      };
    case 'maintenance':
      return {
        label: 'Maintenance',
        bgColor: '#F1F5F9', // soft slate
        textColor: '#475569', // slate
      };
    default:
      return {
        label: status || '-',
        bgColor: '#F3F4F6',
        textColor: '#374151',
      };
  }
};

export const useRooms = () => {
  const [rooms, setRooms] = useState([]);
  const [isLoadingRooms, setIsLoadingRooms] = useState(true);
  const [roomsError, setRoomsError] = useState(null);
  const [isOffline, setIsOffline] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const isMountedRef = useRef(true);
  const activeControllerRef = useRef(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      activeControllerRef.current?.abort();
    };
  }, []);

  const loadRooms = useCallback(async ({ isRefresh = false } = {}) => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;

    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoadingRooms(true);
    }
    setRoomsError(null);
    setIsOffline(false);

    try {
      const token = await getAuthToken();
      if (!isMountedRef.current || controller.signal.aborted) return;

      if (!token) {
        throw new Error('Token otentikasi tidak ditemukan. Silakan login terlebih dahulu.');
      }

      const data = await apiClient.get(API_ENDPOINTS.ROOMS, {
        signal: controller.signal,
      });
      if (!isMountedRef.current || controller.signal.aborted) return;

      if (Array.isArray(data)) {
        // Mapping JSON response ke Data Model Room
        const mappedRooms = data.map((item) => ({
          id: item.id,
          name: item.name,
          status: item.status,
          capacity: item.capacity,
          location: item.location,
          facilities: item.facilities,
        }));
        setRooms(mappedRooms);
        setRoomsError(null);
        setIsOffline(false);
      } else {
        throw new Error('Format data ruangan tidak valid dari server');
      }
    } catch (error) {
      if (error?.name === 'AbortError' || !isMountedRef.current) {
        return;
      }
      logger.error(isRefresh ? 'Error refreshing rooms:' : 'Error fetching rooms:', error);
      setIsOffline(error?.status === 0);
      setRoomsError(error?.message || 'Gagal terhubung ke server.');
    } finally {
      if (activeControllerRef.current === controller) {
        activeControllerRef.current = null;
        if (isMountedRef.current) {
          setIsLoadingRooms(false);
          setIsRefreshing(false);
        }
      }
    }
  }, []);

  const fetchRooms = useCallback(() => loadRooms({ isRefresh: false }), [loadRooms]);
  const handleRefresh = useCallback(() => loadRooms({ isRefresh: true }), [loadRooms]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  return {
    rooms,
    isLoadingRooms,
    roomsError,
    isOffline,
    isRefreshing,
    fetchRooms,
    handleRefresh,
  };
};

export default useRooms;
