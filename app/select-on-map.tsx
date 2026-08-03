import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { Colors } from '../src/constants/Colors';
import { OLA_MAPS_API_KEY } from '../src/constants/mapConfig';
import { reverseGeocode } from '../src/services/olaMapsApi';
import { useBookingStore } from '../src/store/useBookingStore';

// Default coordinates if none provided
const DEFAULT_LAT = 28.6139;
const DEFAULT_LNG = 77.2090;

export default function SelectOnMapScreen() {
    const router = useRouter();
    const { t } = useTranslation();
    const webViewRef = useRef<WebView>(null);
    
    const { 
        pickups, 
        drops, 
        activeAddressId, 
        addressSheetType, 
        setPickups, 
        setDrops 
    } = useBookingStore();

    // Determine initial coordinates from the active address
    const activeEntry = addressSheetType === 'pickup'
        ? pickups.find(p => p.id === activeAddressId)
        : drops.find(d => d.id === activeAddressId);

    // ── Determine intelligent fallback coordinates ─────────────────────────────
    const getFallbackCoords = () => {
        // If we have an existing location for this point, use it
        if (activeEntry?.location) return { lat: activeEntry.location.lat, lng: activeEntry.location.lng };

        // If it's a drop, try to find the previous drop or the first pickup
        if (addressSheetType === 'drop') {
            const dropIdx = drops.findIndex(d => d.id === activeAddressId);
            if (dropIdx > 0 && drops[dropIdx - 1].location) {
                return { lat: drops[dropIdx - 1].location!.lat, lng: drops[dropIdx - 1].location!.lng };
            }
            if (pickups.length > 0 && pickups[0].location) {
                return { lat: pickups[0].location!.lat, lng: pickups[0].location!.lng };
            }
        }
        
        // Default to Delhi if no sequence found
        return { lat: DEFAULT_LAT, lng: DEFAULT_LNG };
    };
    
    // -- Extract existing markers for orientation --
    const getExistingMarkers = () => {
        const markers: { lat: number; lng: number; type: 'pickup' | 'drop' }[] = [];
        pickups.forEach(p => {
            if (p.location && p.id !== activeAddressId) {
                markers.push({ lat: p.location.lat, lng: p.location.lng, type: 'pickup' });
            }
        });
        drops.forEach(d => {
            if (d.location && d.id !== activeAddressId) {
                markers.push({ lat: d.location.lat, lng: d.location.lng, type: 'drop' });
            }
        });
        return markers;
    };

    const fallback = getFallbackCoords();
    const existingMarkers = getExistingMarkers();
    const [currentLat, setCurrentLat] = useState(fallback.lat);
    const [currentLng, setCurrentLng] = useState(fallback.lng);
    const [resolvedAddress, setResolvedAddress] = useState<{ name: string; address: string } | null>(null);
    const [resolving, setResolving] = useState(false);
    const [isLocating, setIsLocating] = useState(false);
    const [mapReady, setMapReady] = useState(false);

    // Store initial coordinates to avoid WebView reload on every move
    const initialCoords = useRef({ lat: fallback.lat, lng: fallback.lng });

    // Initial HTML for Ola Maps, now taking the injected SDK script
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
                top: 30%;
                left: 50%;
                transform: translate(-50%, -100%);
                z-index: 9999;
                pointer-events: none;
              }
              .olamaps-control-container { display: none !important; }
              .static-pin { display: flex; flex-direction: column; align-items: center; }
            </style>
          </head>
          <body>
            <div id="map"></div>
            <div class="center-pin">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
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
                  window.ReactNativeWebView.postMessage(JSON.stringify({type:'LOG', message:'Initializing Map with injected SDK...'}));
                  const OlaMapsClass = sdk.OlaMaps || sdk;
                  const olaMaps = new OlaMapsClass({ apiKey: '${OLA_MAPS_API_KEY}' });
                   map = olaMaps.init({
                    container: 'map',
                    style: "https://api.olamaps.io/tiles/vector/v1/styles/default-light-standard/style.json?api_key=${OLA_MAPS_API_KEY}",
                    center: [${initialCoords.current.lng}, ${initialCoords.current.lat}],
                    zoom: 16
                  });

                  // Offset logical center to account for bottom card
                  map.setPadding({ top: 0, bottom: window.innerHeight * 0.4, left: 0, right: 0 });

                  map.on('load', () => {
                    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_READY' }));
                    
                    // Initial static markers
                    const markersData = ${JSON.stringify(existingMarkers)};
                    markersData.forEach(m => {
                      new maplibregl.Marker({ element: makeMarkerEl(m.type), anchor: 'bottom' })
                        .setLngLat([m.lng, m.lat])
                        .addTo(map);
                    });

                    if (markersData.length > 0) {
                      syncBounds(markersData, {lat: ${fallback.lat}, lng: ${fallback.lng}});
                    }
                  });

                  map.on('error', (e) => {
                    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ERROR', message: 'Map internal error: ' + (e.error?.message || 'unknown') }));
                  });

                  map.on('moveend', () => {
                    const center = map.getCenter();
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                      type: 'LOCATION_CHANGED',
                      lat: center.lat,
                      lng: center.lng
                    }));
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
                      padding: { top: 60, bottom: window.innerHeight * 0.4 + 40, left: 60, right: 60 },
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
    }, []); // Empty dependency to keep the WebView stable

    // Reverse geocode when coordinates change
    useEffect(() => {
        const resolve = async () => {
            setResolving(true);
            try {
                const result = await reverseGeocode(currentLat, currentLng);
                if (result) {
                    setResolvedAddress(result);
                }
            } catch (err) {
                console.error('[SelectOnMap] geocode error:', err);
            } finally {
                setResolving(false);
            }
        };

        const timer = setTimeout(resolve, 800); // Increased debounce for stability
        return () => clearTimeout(timer);
    }, [currentLat, currentLng]);

    // -- Auto-detect location on load if missing --
    useEffect(() => {
        if (!activeEntry?.location) {
            handleLocateMe();
        }
    }, [activeEntry?.id]);

    // -- Sync center once map is ready --
    useEffect(() => {
        if (webViewRef.current && mapReady) {
            console.log('[SelectOnMap] Initial sync after ready');
            webViewRef.current.postMessage(JSON.stringify({
                type: 'SET_CENTER',
                lat: currentLat,
                lng: currentLng
            }));
        }
    }, [mapReady]);

    const onMessage = (event: any) => {
        try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'LOCATION_CHANGED') {
                setCurrentLat(data.lat);
                setCurrentLng(data.lng);
            } else if (data.type === 'LOG') {
                console.log('[SelectOnMap] WebView Log:', data.message);
            } else if (data.type === 'ERROR') {
                console.warn('[SelectOnMap] WebView Error:', data.message);
            } else if (data.type === 'MAP_READY') {
                console.log('[SelectOnMap] Map signalled READY');
                setMapReady(true);
            }
        } catch (e) {
            console.error('WebView message error:', e);
        }
    };

    const handleLocateMe = async () => {
        setIsLocating(true);
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                alert('Permission denied');
                return;
            }

            const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            const { latitude, longitude } = location.coords;
            
            setCurrentLat(latitude);
            setCurrentLng(longitude);
            
            webViewRef.current?.postMessage(JSON.stringify({
                type: 'SET_CENTER',
                lat: latitude,
                lng: longitude
            }));
        } catch (err) {
            console.error('Locate me error:', err);
        } finally {
            setIsLocating(false);
        }
    };

    const params = useLocalSearchParams<{ returnTo?: string }>();

    const handleConfirm = () => {
        const location = {
            lat: currentLat,
            lng: currentLng,
            name: resolvedAddress?.name || t('selectedLocation'),
            address: resolvedAddress?.address || '',
        };

        if (addressSheetType === 'pickup') {
            setPickups(prev =>
                prev.map(p => p.id === activeAddressId ? { ...p, location } : p)
            );
        } else {
            setDrops(prev =>
                prev.map(d => d.id === activeAddressId ? { ...d, location } : d)
            );
        }
        
        if (params.returnTo === 'address-details') {
            router.replace('/address-details');
        } else {
            router.back();
        }
    };

    return (
        <View style={styles.container}>
            {/* Map */}
            <WebView
                ref={webViewRef}
                source={{ 
                    html: initialHtmlContent,
                    baseUrl: 'https://api.olamaps.io'
                }}
                onMessage={onMessage}
                style={StyleSheet.absoluteFillObject}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                mixedContentMode="always"
                userAgent="Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Mobile Safari/537.36"
                startInLoadingState={true}
                renderLoading={() => (
                    <View style={styles.loadingOverlay}>
                        <ActivityIndicator color={Colors.primary} size="large" />
                    </View>
                )}
            />

            {/* Header */}
            <SafeAreaView style={styles.headerWrapper}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                        <Ionicons name="chevron-back" size={24} color="#111" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{t('selectOnMap')}</Text>
                    <View style={{ width: 44 }} /> 
                </View>
            </SafeAreaView>

            {/* Locate Me Button */}
            <TouchableOpacity 
                style={styles.locateBtn} 
                onPress={handleLocateMe}
                disabled={isLocating}
            >
                {isLocating ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                ) : (
                    <Ionicons name="locate" size={24} color={Colors.primary} />
                )}
            </TouchableOpacity>

            {/* Bottom Card */}
            <View style={styles.bottomCard}>
                <View style={styles.handle} />
                <View style={styles.addressRow}>
                    <View style={styles.iconCircle}>
                        <Ionicons name="location" size={20} color={Colors.primary} />
                    </View>
                    <View style={styles.addressInfo}>
                        {resolving ? (
                            <ActivityIndicator size="small" color={Colors.primary} style={{ alignSelf: 'flex-start' }} />
                        ) : (
                            <>
                                <Text style={styles.addressName} numberOfLines={1}>
                                    {resolvedAddress?.name || t('fetchingAddress')}
                                </Text>
                                <Text style={styles.addressFull} numberOfLines={2}>
                                    {resolvedAddress?.address || t('pleaseWait')}
                                </Text>
                            </>
                        )}
                    </View>
                </View>

                <TouchableOpacity 
                    style={[styles.confirmBtn, resolving && styles.confirmBtnDisabled]} 
                    onPress={handleConfirm}
                    disabled={resolving}
                >
                    <Text style={styles.confirmBtnText}>{t('confirmLocation')}</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    map: {
        flex: 1,
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
    },
    headerWrapper: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 10,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    backBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111',
    },
    locateBtn: {
        position: 'absolute',
        bottom: 230,
        right: 20,
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        zIndex: 100,
    },
    bottomCard: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        paddingBottom: 40,
        elevation: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
    },
    handle: {
        width: 40,
        height: 4,
        backgroundColor: '#E5E7EB',
        borderRadius: 2,
        alignSelf: 'center',
        marginBottom: 20,
    },
    addressRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginBottom: 24,
    },
    iconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#EBF3FF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    addressInfo: {
        flex: 1,
    },
    addressName: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111',
        marginBottom: 4,
    },
    addressFull: {
        fontSize: 14,
        color: '#6B7280',
        lineHeight: 20,
    },
    confirmBtn: {
        backgroundColor: Colors.primary,
        height: 56,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    confirmBtnDisabled: {
        backgroundColor: '#9CA3AF',
        shadowOpacity: 0,
    },
    confirmBtnText: {
        color: Colors.accent,
        fontSize: 18,
        fontWeight: '700',
    },
});
