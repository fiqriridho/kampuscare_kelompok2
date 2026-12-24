import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import type { Coordinates } from "../../types/location";

// Peta OpenStreetMap (Leaflet di WebView): gratis, tanpa API key Google Maps.
export function LocationMapPreview({
  coordinates,
}: {
  coordinates: Coordinates;
}) {
  const { latitude, longitude } = coordinates;
  const html = useMemo(
    () => `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#map{height:100%;margin:0;background:#E2E8F0}</style>
</head><body><div id="map"></div><script>
var map = L.map('map', { zoomControl: false }).setView([${latitude}, ${longitude}], 17);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19, attribution: '&copy; OpenStreetMap'
}).addTo(map);
L.marker([${latitude}, ${longitude}]).addTo(map).bindPopup('Lokasi laporan');
</script></body></html>`,
    [latitude, longitude]
  );

  return (
    <View style={styles.container}>
      <WebView
        style={styles.map}
        originWhitelist={["*"]}
        source={{ html, baseUrl: "https://kampuscare.local" }}
        scrollEnabled={false}
        accessibilityLabel="Peta lokasi laporan"
      />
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
