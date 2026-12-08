import React from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

import { styles as globalStyles } from "../style/UIstyles";
import { colors } from "../theme/colors";

export default function DetailLokasiScreen() {
  const router = useRouter();
  const { name, latitude, longitude } = useLocalSearchParams<{
    name?: string | string[];
    latitude?: string | string[];
    longitude?: string | string[];
  }>();

  const locationName = typeof name === "string" ? name : "Lokasi";
  const locationLatitude = typeof latitude === "string" ? latitude : "-";
  const locationLongitude = typeof longitude === "string" ? longitude : "-";

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar style="dark" />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={globalStyles.content}>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => router.back()}
            style={detailStyles.backButton}
          >
            <View style={{ flexDirection: "row", alignItems: "center", minHeight: 44, gap: 4 }}>
              <Ionicons name="chevron-back" size={24} color={colors.primary800} />
              <Text style={detailStyles.backButtonText}>Kembali</Text>
            </View>
          </TouchableOpacity>

          <View style={globalStyles.heroCard}>
            <View style={globalStyles.heroTopRow}>
              <View style={globalStyles.heroBadge}>
                <Text style={globalStyles.heroBadgeText}>Lokasi Kampus</Text>
              </View>
            </View>

            <Text style={globalStyles.heroTitle}>{locationName}</Text>
            <Text style={globalStyles.heroDesc}>
              Informasi koordinat lokasi yang diambil dari API eksternal NTHU.
            </Text>
          </View>

          <View style={globalStyles.card}>
            <Text style={globalStyles.sectionTitle}>Detail Koordinat</Text>
            <Text style={globalStyles.sectionDescription}>
              Data lokasi ini menampilkan posisi geografis berdasarkan koordinat.
            </Text>

            <View style={detailStyles.infoRow}>
              <Text style={detailStyles.label}>Latitude</Text>
              <Text style={detailStyles.value}>{locationLatitude}</Text>
            </View>

            <View style={detailStyles.infoRow}>
              <Text style={detailStyles.label}>Longitude</Text>
              <Text style={detailStyles.value}>{locationLongitude}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={globalStyles.submitButton}
            activeOpacity={0.85}
            onPress={() => router.replace("/(tabs)/dashboard")}
          >
            <Text style={globalStyles.submitButtonText}>Kembali ke Beranda</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const detailStyles = StyleSheet.create({
  backButton: {
    alignSelf: "flex-start",
    marginBottom: 18,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  backButtonText: {
    color: colors.primary800,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  label: {
    color: colors.textBody,
    fontWeight: "600",
  },
  value: {
    color: colors.textStrong,
    textAlign: "right",
    flexShrink: 1,
    marginLeft: 16,
  },
});
