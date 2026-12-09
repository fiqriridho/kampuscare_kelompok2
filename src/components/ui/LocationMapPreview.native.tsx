import React from "react";
import { StyleSheet, View } from "react-native";
import MapView, { Marker } from "react-native-maps";

type Coordinates = {
  latitude: number;
  longitude: number;
};

export function LocationMapPreview({
  coordinates,
}: {
  coordinates: Coordinates;
}) {
  return (
    <View style={styles.container}>
      <MapView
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
