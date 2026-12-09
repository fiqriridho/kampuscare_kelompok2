import React, { useCallback } from "react";
import { FlatList, Platform, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { rooms, type Room, type RoomStatus } from "../data/rooms";
import { colors } from "../theme/colors";

const STATUS_CONFIG: Record<
  RoomStatus,
  {
    label: string;
    background: string;
    text: string;
    border: string;
  }
> = {
  empty: { label: "Kosong", background: colors.successSurface, text: colors.successText, border: colors.successBorder },
  occupied: { label: "Terpakai", background: colors.errorSurface, text: colors.errorText, border: colors.errorBorder },
  upcoming: { label: "Akan Datang", background: colors.warningSurface, text: colors.warningText, border: colors.warningBorder },
  maintenance: { label: "Perbaikan", background: colors.background, text: colors.textBody, border: colors.border },
};

interface RoomCardsProps {
  onSelectRoom: (roomId: string) => void;
  items?: Room[];
}

export const RoomCards = React.memo(function RoomCards({
  onSelectRoom,
  items = rooms,
}: RoomCardsProps) {
  const renderItem = useCallback(({ item: room }: { item: Room }) => {
    const status = STATUS_CONFIG[room.status];

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`Lihat detail ${room.name}`}
        onPress={() => onSelectRoom(room.id)}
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
            {/* Header: Room Name & Status Badge */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 14,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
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
                  <Ionicons name="business-outline" size={20} color={colors.textBody} />
                </View>
                <Text
                  style={{
                    color: colors.textStrong,
                    letterSpacing: -0.3,
                    flexShrink: 1,
                  }}
                  numberOfLines={1}
                >
                  {room.name}
                </Text>
              </View>

              <View
                style={{
                  backgroundColor: status.background,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: status.border,
                }}
              >
                <Text
                  style={{
                    color: status.text,
                  }}
                >
                  {status.label}
                </Text>
              </View>
            </View>

            {/* Info Badges */}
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
                  Gedung
                </Text>
                <Text
                  style={{
                    color: colors.textBody,
                    marginTop: 2,
                  }}
                  numberOfLines={1}
                >
                  {room.building}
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
                  Kapasitas
                </Text>
                <Text
                  style={{
                    color: colors.textBody,
                    marginTop: 2,
                  }}
                  numberOfLines={1}
                >
                  {room.capacity} orang
                </Text>
              </View>
            </View>
          </TouchableOpacity>
    );
  }, [onSelectRoom]);

  return (
    <FlatList
      horizontal
      data={items}
      keyExtractor={(room) => room.id}
      renderItem={renderItem}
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
