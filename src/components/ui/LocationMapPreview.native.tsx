import React from "react";
import { StyleSheet, View } from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import type { Coordinates } from "../../types/location";

export function LocationMapPreview({
  coordinates,
}: {
  coordinates: Coordinates;
}) {
  return (
    <View style={styles.container}>
      <MapView
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          ...coordinates,
          latitudeDelta: 0.008,
          longitudeDelta: 0.008,
        }}
      >
        <Marker coordinate={coordinates} title="Lokasi laporan" />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 220,
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: "#E2E8F0",
  },
  map: {
    flex: 1,
  },
});
