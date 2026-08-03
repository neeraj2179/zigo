import React, { useRef, useMemo, useState, useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { OLA_MAPS_API_KEY } from '../constants/mapConfig';

interface Props {
  lat: number;
  lng: number;
  onLocationChange?: (lat: number, lng: number) => void;
  sheetCoverage?: number; // 0 to 1, percentage of screen covered from bottom
  markers?: { lat: number; lng: number; type: 'pickup' | 'drop' }[];
}

export default function InteractiveMap({ lat, lng, onLocationChange, sheetCoverage = 0, markers = [] }: Props) {
  const webViewRef = useRef<WebView>(null);
  const [mapReady, setMapReady] = useState(false);
  const initialHtmlContent = useMemo(() => {
    return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link href="https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.css" rel="stylesheet" />
        <style>
          body { margin: 0; padding: 0; background-color: #f3f4f6; position: relative; width: 100vw; height: 100vh; overflow: hidden; }
          #map { position: absolute; top: 0; bottom: 0; left: 0; right: 0; z-index: 1; }
          .center-pin {
            position: absolute;
            top: ${ (1 - sheetCoverage) / 2 * 100 }%;
            left: 50%;
            transform: translate(-50%, -100%);
            z-index: 9999;
            pointer-events: none;
          }
          .olamaps-control-container, .maplibregl-ctrl-bottom-left, .maplibregl-ctrl-bottom-right, .maplibregl-ctrl-attrib, .maplibregl-ctrl-logo { display: none !important; }
          .static-pin { display: flex; flex-direction: column; align-items: center; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <div class="center-pin">
          <svg width="42" height="42" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2ZM12 11.5C10.62 11.5 9.5 10.38 9.5 9C9.5 7.62 10.62 6.5 12 6.5C13.38 6.5 14.5 7.62 14.5 9C14.5 10.38 13.38 11.5 12 11.5Z" fill="#025EE5" stroke="white" stroke-width="2"/>
          </svg>
        </div>

        <script src="https://unpkg.com/olamaps-web-sdk@latest/dist/olamaps-web-sdk.umd.js"></script>

        <script>
          window.onerror = function(message, source, lineno, colno, error) {
            window.ReactNativeWebView.postMessage(JSON.stringify({ 
              type: 'ERROR', 
              message: 'JS Error: ' + message + ' at ' + lineno + ':' + colno 
            }));
            return true;
          };

          let map;
          let activeMarkers = [];

          const makeMarkerEl = (type) => {
            const color = type === 'pickup' ? '#025EE5' : '#EF4444';
            const div = document.createElement('div');
            div.className = 'static-pin';
            div.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="' + color + '" stroke="white" stroke-width="2">' +
              '<path d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2Z"/></svg>';
            return div;
          };

          const initMap = () => {
            const sdk = window.OlaMapsWebSDK || window.OlaMaps || window.OlaMapsSDK || window.olaMapsWebSdk;
            if (!sdk) {
               window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ERROR', message: 'OlaMaps SDK failed to load. Found keys: ' + Object.keys(window).filter(k => k.toLowerCase().includes('ola')).join(',') }));
               return;
            }

            try {
              const OlaMapsClass = sdk.OlaMaps || sdk;
              const olaMaps = new OlaMapsClass({ apiKey: '${OLA_MAPS_API_KEY}' });
              map = olaMaps.init({
                style: "https://api.olamaps.io/tiles/vector/v1/styles/default-light-standard/style.json?api_key=${OLA_MAPS_API_KEY}",
                container: 'map',
                center: [${lng}, ${lat}],
                zoom: 16
              });

              map.on('load', () => {
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_READY' }));
                
                // Initial static markers
                const markersData = ${JSON.stringify(markers)};
                markersData.forEach(m => {
                  new maplibregl.Marker({ element: makeMarkerEl(m.type), anchor: 'bottom' })
                    .setLngLat([m.lng, m.lat])
                    .addTo(map);
                });

                // Add source for the route line
                map.addSource('route', {
                  'type': 'geojson',
                  'data': {
                    'type': 'Feature',
                    'properties': {},
                    'geometry': {
                      'type': 'LineString',
                      'coordinates': markersData.map(m => [m.lng, m.lat])
                    }
                  }
                });

                map.addLayer({
                  'id': 'route',
                  'type': 'line',
                  'source': 'route',
                  'layout': {
                    'line-join': 'round',
                    'line-cap': 'round'
                  },
                  'paint': {
                    'line-color': '#025EE5',
                    'line-width': 4
                  }
                });

                if (markersData.length > 0) {
                  // If we have markers, auto-zoom to show them + center pin
                  syncBounds(markersData, {lat: ${lat}, lng: ${lng}});
                }
              });

              map.on('move', () => {
                // Update the route line end to follow the center pin dynamically
                const center = map.getCenter();
                const markersData = ${JSON.stringify(markers)};
                if (markersData.length > 0 && map.getSource('route')) {
                  const coords = markersData.map(m => [m.lng, m.lat]);
                  coords.push([center.lng, center.lat]); // Attach the moving pin
                  map.getSource('route').setData({
                    'type': 'Feature',
                    'properties': {},
                    'geometry': {
                      'type': 'LineString',
                      'coordinates': coords
                    }
                  });
                }
              });

              map.on('moveend', () => {
                const center = map.getCenter();
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'LOCATION_CHANGED',
                  lat: center.lat,
                  lng: center.lng
                }));
              });

              // Apply padding to offset the logical center
              const bottomPadding = window.innerHeight * ${sheetCoverage};
              map.setPadding({ top: 0, bottom: bottomPadding, left: 0, right: 0 });

              map.on('error', (e) => {
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ERROR', message: 'Map error: ' + (e.error?.message || 'unknown') }));
              });

              // Listen for centering requests
              window.addEventListener('message', (event) => {
                try {
                  const data = JSON.parse(event.data);
                  if (data.type === 'SET_CENTER' && map) {
                    map.jumpTo({ center: [data.lng, data.lat], zoom: 16 });
                  } else if (data.type === 'FIT_BOUNDS' && map) {
                    syncBounds(data.markers, data.current);
                  }
                } catch (e) {}
              });

              function syncBounds(markers, current) {
                if (!map) return;
                const points = [...markers, current];
                const lngs = points.map(p => p.lng);
                const lats = points.map(p => p.lat);
                const bounds = [
                    [Math.min(...lngs), Math.min(...lats)],
                    [Math.max(...lngs), Math.max(...lats)]
                ];
                map.fitBounds(bounds, {
                  padding: { top: 60, bottom: window.innerHeight * ${sheetCoverage} + 40, left: 60, right: 60 },
                  maxZoom: 16,
                  duration: 1000
                });
              }

            } catch (err) {
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ERROR', message: 'Crash: ' + err.message }));
            }
          };

          if (document.readyState === 'complete') {
             initMap();
          } else {
             window.addEventListener('load', initMap);
          }
        </script>

      </body>
    </html>
  `;
  }, [sheetCoverage, markers.length]); // Init once, but refresh if sheet/markers change significantly

  // -- Sync lat/lng changes from parent to WebView --
  useEffect(() => {
    if (webViewRef.current && mapReady) {
      console.log('[InteractiveMap] Syncing center:', lat, lng);
      webViewRef.current.postMessage(JSON.stringify({
        type: 'SET_CENTER',
        lat,
        lng
      }));
    }
  }, [lat, lng, mapReady]);

  const onMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'LOCATION_CHANGED') {
        onLocationChange?.(data.lat, data.lng);
      } else if (data.type === 'MAP_READY') {
        console.log('[InteractiveMap] Map signaled READY');
        setMapReady(true);
      } else if (data.type === 'LOG') {
        console.log('[InteractiveMap] WebView Log:', data.message);
      } else if (data.type === 'ERROR') {
        console.warn('[InteractiveMap] WebView Error:', data.message);
      }
    } catch (e) {
      console.error('WebView message error:', e);
    }
  };

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ 
            html: initialHtmlContent,
            baseUrl: 'https://api.olamaps.io'
        }}
        onMessage={onMessage}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        style={styles.map}
        mixedContentMode="always"
        userAgent="Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Mobile Safari/537.36"
        onLoad={() => console.log('[InteractiveMap] WebView Component Loaded')}
        onError={(e) => console.warn('[InteractiveMap] WebView Component Error:', e.nativeEvent)}
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator color="#025EE5" size="large" />
          </View>
        )}
        startInLoadingState={true}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  loading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  }
});
