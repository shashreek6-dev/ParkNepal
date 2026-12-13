import React, { useEffect, useRef } from 'react';
import { WebView } from 'react-native-webview';
import { LotView } from '../types';

// Leaflet + OpenStreetMap inside a WebView: free, no API key, works in Expo Go.
// Upgrade path: MapLibre React Native for a fully native map (needs an Expo development build).
const html = (lat: number, lng: number) => `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>html,body,#map{height:100%;margin:0}</style></head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
var map = L.map('map').setView([${lat}, ${lng}], 15);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '&copy; OpenStreetMap contributors'}).addTo(map);
var layer = L.layerGroup().addTo(map);
var COLORS = {FREE: '#16A34A', PAID: '#DC2626'};
window.setLots = function (lots) {
  layer.clearLayers();
  lots.forEach(function (l) {
    var m = L.circleMarker([l.lat, l.lng], {radius: 11, color: '#fff', weight: 3, fillColor: COLORS[l.feeLabel] || '#D97706', fillOpacity: 1}).addTo(layer);
    m.on('click', function () { window.ReactNativeWebView.postMessage(JSON.stringify({type: 'select', id: l.id})); });
  });
};
</script></body></html>`;

export default function LotMap({ lots, center, onSelect }: {
  lots: LotView[]; center: { lat: number; lng: number }; onSelect: (id: number) => void;
}) {
  const ref = useRef<WebView>(null);
  const ready = useRef(false);
  const push = () => ref.current?.injectJavaScript(`window.setLots(${JSON.stringify(lots)}); true;`);
  useEffect(() => { if (ready.current) push(); }, [lots]);   // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <WebView
      ref={ref}
      originWhitelist={['*']}
      source={{ html: html(center.lat, center.lng) }}
      javaScriptEnabled
      onLoadEnd={() => { ready.current = true; push(); }}
      onMessage={(e) => {
        try {
          const m = JSON.parse(e.nativeEvent.data);
          if (m.type === 'select') onSelect(m.id);
        } catch { /* ignore malformed messages */ }
      }}
    />
  );
}
