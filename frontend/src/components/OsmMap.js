import React, { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { WebView } from 'react-native-webview';

// Peta OpenStreetMap via Leaflet di WebView: gratis, tanpa API key.
const buildHtml = ({ latitude, longitude, zoom, interactive, draggableMarker, circle }) => `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#map{height:100%;margin:0;background:#e5e7eb}</style>
</head><body><div id="map"></div><script>
var post=function(m){window.ReactNativeWebView.postMessage(JSON.stringify(m))};
var map=L.map('map',{zoomControl:${interactive},dragging:${interactive},scrollWheelZoom:${interactive},
  touchZoom:${interactive},doubleClickZoom:${interactive},boxZoom:false,keyboard:false,attributionControl:true})
  .setView([${latitude},${longitude}],${zoom});
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,
  attribution:'&copy; OpenStreetMap'}).addTo(map);
var marker=L.marker([${latitude},${longitude}],{draggable:${draggableMarker}}).addTo(map);
${circle ? `L.circle([${circle.latitude},${circle.longitude}],{radius:${circle.radius},color:'#4F46E5',weight:2,fillColor:'#4F46E5',fillOpacity:0.12}).addTo(map);` : ''}
${draggableMarker ? `
marker.on('dragend',function(){var p=marker.getLatLng();post({lat:p.lat,lng:p.lng})});
map.on('click',function(e){marker.setLatLng(e.latlng);post({lat:e.latlng.lat,lng:e.latlng.lng})});` : ''}
window.setPoint=function(lat,lng,zoom){marker.setLatLng([lat,lng]);map.setView([lat,lng],zoom||map.getZoom())};
</script></body></html>`;

const OsmMap = forwardRef(function OsmMap(
  { style, latitude, longitude, zoom = 17, interactive = true, onSelect, circle },
  ref
) {
  const webRef = useRef(null);
  // HTML dibangun sekali dari posisi awal; perubahan posisi dikirim lewat setPoint
  // agar WebView tidak dimuat ulang (dan tidak mengganggu drag marker).
  const html = useMemo(
    () =>
      buildHtml({
        latitude,
        longitude,
        zoom,
        interactive,
        draggableMarker: Boolean(onSelect),
        circle,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useImperativeHandle(ref, () => ({
    animateToRegion: ({ latitude: lat, longitude: lng }) => {
      webRef.current?.injectJavaScript(`window.setPoint(${lat},${lng});true;`);
    },
  }));

  return (
    <WebView
      ref={webRef}
      style={style}
      originWhitelist={['*']}
      source={{ html, baseUrl: 'https://kampuscare.local' }}
      scrollEnabled={false}
      javaScriptEnabled
      onMessage={(event) => {
        if (!onSelect) return;
        try {
          const { lat, lng } = JSON.parse(event.nativeEvent.data);
          onSelect({ latitude: lat, longitude: lng });
        } catch {
          // pesan tak valid diabaikan
        }
      }}
    />
  );
});

export default OsmMap;
