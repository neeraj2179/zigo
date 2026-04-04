import React, { useRef, useMemo, useState, useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { OLA_MAPS_API_KEY } from '../constants/mapConfig';

interface Props {
  lat: number;
  lng: number;
  onLocationChange?: (lat: number, lng: number) => void;
}

export default function InteractiveMap({ lat, lng, onLocationChange }: Props) {
  const webViewRef = useRef<WebView>(null);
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
            top: 50%;
            left: 50%;
            transform: translate(-50%, -100%);
            z-index: 9999;
            pointer-events: none;
          }
          .olamaps-control-container { display: none !important; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <div class="center-pin">
          <svg width="42" height="42" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2ZM12 11.5C10.62 11.5 9.5 10.38 9.5 9C9.5 7.62 10.62 6.5 12 6.5C13.38 6.5 14.5 7.62 14.5 9C14.5 10.38 13.38 11.5 12 11.5Z" fill="#22C55E" stroke="white" stroke-width="2"/>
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
              });

              map.on('moveend', () => {
                const center = map.getCenter();
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'LOCATION_CHANGED',
                  lat: center.lat,
                  lng: center.lng
                }));
              });

              map.on('error', (e) => {
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ERROR', message: 'Map error: ' + (e.error?.message || 'unknown') }));
              });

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
  }, [lat, lng]);

  const onMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'LOCATION_CHANGED') {
        onLocationChange?.(data.lat, data.lng);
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
        scrollEnabled={false}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        style={styles.map}
        mixedContentMode="always"
        userAgent="Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Mobile Safari/537.36"
        onLoad={() => console.log('[InteractiveMap] WebView Component Loaded')}
        onError={(e) => console.warn('[InteractiveMap] WebView Component Error:', e.nativeEvent)}
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator color="#22C55E" size="large" />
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
