import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { locationService } from "../services/locationService";
import { styles } from "../style/UIstyles";
import type { Location } from "../types/location";
import { colors } from "../theme/colors";

interface RoomListProps {
  search?: string;
  reloadSignal?: number;
}

export const RoomList = React.memo(function RoomList({
  search,
  reloadSignal,
}: RoomListProps) {
  const router = useRouter();
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    // Guard: request lama tidak boleh memperbarui state setelah komponen dilepas
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const items = await locationService.getLocations();
        if (!cancelled) setLocations(items);
      } catch (err: unknown) {
        if (!cancelled) {
          setLocations([]);
          setError(
            err instanceof Error ? err.message : "Gagal memuat data lokasi"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [tick, reloadSignal]);

  const keyword = (search ?? "").trim().toLowerCase();
  const displayedLocations = keyword
    ? locations.filter((location) =>
        location.name.toLowerCase().includes(keyword)
      )
    : locations;

  // Batasi render kartu; API mengembalikan ratusan lokasi
  const renderedLocations = displayedLocations.slice(0, 10);

  const renderLocationItem = useCallback(
    ({ item: location }: { item: Location }) => (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() =>
          router.push({
            pathname: "/detail-lokasi",
            params: {
              name: location.name,
              latitude: location.latitude,
              longitude: location.longitude,
            },
          })
        }
        style={{
          width: 280,
          backgroundColor: colors.surface,
          borderRadius: 16,
          padding: 18,
          borderWidth: 1.5,
          borderColor: colors.border,
          ...Platform.select({
            ios: {
              shadowColor: colors.textStrong,
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.04,
              shadowRadius: 6,
            },
            android: {
              elevation: 1,
            },
            default: {},
          }),
        }}
      >
            {/* Header: Location Name & Source Badge */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 14,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  flexShrink: 1,
                  minWidth: 0,
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: colors.background,
                    borderWidth: 1,
                    borderColor: colors.border,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="location-outline" size={20} color={colors.textBody} />
                </View>
                <Text
                  style={{
                    color: colors.textStrong,
                    letterSpacing: -0.3,
                    flexShrink: 1,
                  }}
                  numberOfLines={1}
                >
                  {location.name}
                </Text>
              </View>

              <View
                style={{
                  backgroundColor: colors.border,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text
                  style={{
                    color: colors.textBody,
                  }}
                >
                  NTHU
                </Text>
              </View>
            </View>

            {/* Info Badges: Coordinates */}
            <View
              style={{
                flexDirection: "row",
                gap: 8,
                paddingTop: 10,
                borderTopWidth: 1,
                borderTopColor: colors.border,
              }}
            >
              <View
                style={{
                  flex: 1,
                  minWidth: 0,
                  backgroundColor: colors.background,
                  paddingVertical: 8,
                  paddingHorizontal: 10,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ color: colors.textMuted, fontWeight: "600" }}>
                  Latitude
                </Text>
                <Text
                  style={{
                    color: colors.textBody,
                    marginTop: 2,
                  }}
                  numberOfLines={1}
                >
                  {location.latitude}
                </Text>
              </View>

              <View
                style={{
                  flex: 1,
                  minWidth: 0,
                  backgroundColor: colors.background,
                  paddingVertical: 8,
                  paddingHorizontal: 10,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ color: colors.textMuted, fontWeight: "600" }}>
                  Longitude
                </Text>
                <Text
                  style={{
                    color: colors.textBody,
                    marginTop: 2,
                  }}
                  numberOfLines={1}
                >
                  {location.longitude}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
    ),
    [router]
  );

  if (loading || error || renderedLocations.length === 0) {
    return (
      <View
        style={{
          gap: 14,
          paddingVertical: 4,
          paddingHorizontal: 2,
        }}
      >
        {loading && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingVertical: 12,
            }}
          >
            <ActivityIndicator size="small" color={colors.primary800} />
            <Text style={{ color: colors.textMuted }}>Memuat lokasi...</Text>
          </View>
        )}

        {!loading && error && (
          <View style={{ width: "100%", paddingVertical: 12, gap: 8 }}>
            <Text style={{ color: colors.primary600, fontWeight: "600" }}>{error}</Text>
            <TouchableOpacity
              style={[
                styles.actionButton,
                { width: "100%", flex: 0, minWidth: 0 },
              ]}
              activeOpacity={0.85}
              onPress={() => setTick((t) => t + 1)}
              disabled={loading}
            >
              <Text style={styles.actionButtonText}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        )}

        {!loading && !error && displayedLocations.length === 0 && (
          <Text style={{ color: colors.textMuted, paddingVertical: 12 }}>
            Lokasi tidak ditemukan
          </Text>
        )}
      </View>
    );
  }

  return (
    <FlatList
      horizontal
      data={renderedLocations}
      keyExtractor={(location) => location.name}
      renderItem={renderLocationItem}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        gap: 14,
        paddingVertical: 4,
        paddingHorizontal: 2,
      }}
      initialNumToRender={6}
      maxToRenderPerBatch={5}
      windowSize={5}
      removeClippedSubviews={true}
    />
  );
});
