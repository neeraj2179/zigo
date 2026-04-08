import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ActivityIndicator,
    FlatList,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OlaPlacePrediction, getPlaceDetails, searchPlaces, reverseGeocode } from '../src/services/olaMapsApi';
import { useBookingStore } from '../src/store/useBookingStore';

// ─── Static recent fallback shown when search is empty ───────────────────────
const RECENT_LOCATIONS = [
    { id: '1', name: 'D238, Vipin Garden', address: 'Nawada, New Delhi, Delhi, 110059, India', lat: 28.6107, lng: 77.0547 },
    { id: '2', name: 'Shop No. 8, Rama Park', address: 'Block A, Rama Park, Uttam Nagar, New Delhi', lat: 28.6211, lng: 77.0465 },
    { id: '3', name: 'Devi Charitable Dental Hospital', address: '55 Foota Road, Bhagwati Garden Ext, Uttam Nagar', lat: 28.6195, lng: 77.0523 },
    { id: '4', name: 'K, 113, Anand Kunj', address: 'Ayesha Selection Boutique, Tilak Nagar, Delhi', lat: 28.6401, lng: 77.0947 },
    { id: '5', name: 'New Mahavir Nagar', address: 'Tilak Nagar, Delhi, 110018, India', lat: 28.6359, lng: 77.0981 },
];

export default function LocationSearchScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { setPickups, setDrops, pickups, drops, addressSheetType, activeAddressId } = useBookingStore();
    const locationType = addressSheetType;
    const locationId = activeAddressId;

    const [search, setSearch] = useState('');
    const [results, setResults] = useState<OlaPlacePrediction[]>([]);
    const [loading, setLoading] = useState(false);
    const [locating, setLocating] = useState(false);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const isPickup = locationType === 'pickup';
    const accentColor = isPickup ? '#22C55E' : '#EF4444';
    const accentBg = isPickup ? '#F0FDF4' : '#FEF2F2';

    // ── Debounced live search ──────────────────────────────────────────────────
    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        if (!search.trim()) { setResults([]); return; }

        debounceRef.current = setTimeout(async () => {
            setLoading(true);
            const preds = await searchPlaces(search);
            setResults(preds);
            setLoading(false);
        }, 350);

        return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    }, [search]);

    const handleCurrentLocation = async () => {
        setLocating(true);
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                alert('Permission to access location was denied');
                return;
            }

            const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            const result = await reverseGeocode(location.coords.latitude, location.coords.longitude);

            if (result) {
                const loc = {
                    name: result.name,
                    address: result.address,
                    lat: location.coords.latitude,
                    lng: location.coords.longitude,
                };

                if (locationType === 'pickup') {
                    setPickups(pickups.map(p => p.id === locationId ? { ...p, location: loc } : p));
                } else {
                    setDrops(drops.map(d => d.id === locationId ? { ...d, location: loc } : d));
                }
                router.replace('/address-details');
            } else {
                alert('Could not resolve your current location. Please try selecting on map.');
            }
        } catch (err) {
            console.error('Error fetching current location:', err);
            alert('Failed to get current location');
        } finally {
            setLocating(false);
        }
    };

    // ── Save selected place into booking store ────────────────────────────────
    const handleSelectPrediction = useCallback(async (item: OlaPlacePrediction) => {
        // Fetch coordinates for the chosen place
        let lat = item.geometry?.location.lat;
        let lng = item.geometry?.location.lng;

        if (!lat || !lng) {
            const coords = await getPlaceDetails(item.place_id);
            if (coords) { lat = coords.lat; lng = coords.lng; }
        }

        const location = {
            name: item.structured_formatting.main_text || item.description,
            address: item.description,
            lat: lat ?? 0,
            lng: lng ?? 0,
        };

        if (locationType === 'pickup') {
            setPickups(pickups.map(p =>
                p.id === locationId ? { ...p, location } : p
            ));
        } else {
            setDrops(drops.map(d =>
                d.id === locationId ? { ...d, location } : d
            ));
        }

        router.replace('/address-details');
    }, [locationType, locationId, pickups, drops]);

    // ── Select from recent (static fallback) ─────────────────────────────────
    const handleSelectRecent = useCallback((item: typeof RECENT_LOCATIONS[0]) => {
        const location = { name: item.name, address: item.address, lat: item.lat, lng: item.lng };
        if (locationType === 'pickup') {
            setPickups(pickups.map(p =>
                p.id === locationId ? { ...p, location } : p
            ));
        } else {
            setDrops(drops.map(d =>
                d.id === locationId ? { ...d, location } : d
            ));
        }
        router.replace('/address-details');
    }, [locationType, locationId, pickups, drops]);

    // ─── Render helpers ───────────────────────────────────────────────────────
    const renderPrediction = ({ item }: { item: OlaPlacePrediction }) => (
        <TouchableOpacity style={styles.resultItem} onPress={() => handleSelectPrediction(item)}>
            <View style={[styles.resultIconCircle, { backgroundColor: accentBg }]}>
                <Ionicons name="location-outline" size={18} color={accentColor} />
            </View>
            <View style={styles.resultTextCol}>
                <Text style={styles.resultName} numberOfLines={1}>
                    {item.structured_formatting.main_text}
                </Text>
                <Text style={styles.resultAddr} numberOfLines={1}>
                    {item.structured_formatting.secondary_text || item.description}
                </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />
        </TouchableOpacity>
    );

    const renderRecent = ({ item }: { item: typeof RECENT_LOCATIONS[0] }) => (
        <TouchableOpacity style={styles.resultItem} onPress={() => handleSelectRecent(item)}>
            <View style={styles.resultIconCircle}>
                <Ionicons name="time-outline" size={18} color="#6B7280" />
            </View>
            <View style={styles.resultTextCol}>
                <Text style={styles.resultName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.resultAddr} numberOfLines={1}>{item.address}</Text>
            </View>
            <TouchableOpacity style={styles.saveBtn}>
                <Ionicons name="bookmark-outline" size={18} color="#22C55E" />
            </TouchableOpacity>
        </TouchableOpacity>
    );

    const { t } = useTranslation();

    const showingLive = search.trim().length > 0;
    const listData = showingLive ? results : RECENT_LOCATIONS as any[];
    const listHeader = showingLive ? t('searchResults') : t('recentLocations');

    return (
        <View style={styles.container}>
            {/* ── Header ── */}
            <View style={[styles.headerWrapper, { paddingTop: insets.top + 10 }]}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtnCircle}>
                        <Ionicons name="chevron-back" size={22} color="#111" />
                    </TouchableOpacity>

                    <View style={styles.searchWrapper}>
                        <View style={[styles.inputDot, { backgroundColor: accentColor }]} />
                        <TextInput
                            style={styles.input}
                            placeholder={isPickup ? t('searchPlaceholderPickup') : t('searchPlaceholderDrop')}
                            placeholderTextColor="#9CA3AF"
                            value={search}
                            onChangeText={setSearch}
                            autoFocus
                            returnKeyType="search"
                        />
                        {loading ? (
                            <ActivityIndicator size="small" color={accentColor} style={{ marginLeft: 6 }} />
                        ) : search.length > 0 ? (
                            <TouchableOpacity onPress={() => setSearch('')}>
                                <Ionicons name="close-circle" size={20} color="#9CA3AF" />
                            </TouchableOpacity>
                        ) : (
                            <Ionicons name="search" size={18} color="#9CA3AF" />
                        )}
                    </View>
                </View>

                {/* Quick actions */}
                <View style={styles.quickActions}>
                    <TouchableOpacity style={styles.actionBtn} onPress={() => router.replace({ pathname: '/select-on-map', params: { returnTo: 'address-details' } })}>
                        <View style={styles.actionIconBg}>
                            <Ionicons name="map-outline" size={16} color="#22C55E" />
                        </View>
                        <Text style={styles.actionText}>{t('selectOnMap')}</Text>
                    </TouchableOpacity>
                    <View style={styles.vDivider} />
                    <TouchableOpacity style={styles.actionBtn} onPress={handleCurrentLocation} disabled={locating}>
                        <View style={styles.actionIconBg}>
                            {locating ? (
                                <ActivityIndicator size="small" color="#22C55E" />
                            ) : (
                                <Ionicons name="location-outline" size={16} color="#22C55E" />
                            )}
                        </View>
                        <Text style={styles.actionText}>{t('currentLocation')}</Text>
                    </TouchableOpacity>
                    <View style={styles.vDivider} />
                    <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/saved-addresses')}>
                        <View style={styles.actionIconBg}>
                            <Ionicons name="bookmark-outline" size={16} color="#22C55E" />
                        </View>
                        <Text style={styles.actionText}>{t('savedAddresses')}</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* ── Results / Recents ── */}
            <FlatList
                data={listData}
                keyExtractor={(item: any) => (showingLive ? item.place_id : item.id)}
                renderItem={showingLive ? (renderPrediction as any) : (renderRecent as any)}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                ListHeaderComponent={() => (
                    <View style={styles.listHeaderContainer}>
                        <Text style={styles.listHeaderText}>{listHeader}</Text>
                        {showingLive && (
                            <Text style={styles.poweredText}>
                                <Ionicons name="map" size={10} color="#9CA3AF" /> {t('poweredByOla')}
                            </Text>
                        )}
                    </View>
                )}
                ListEmptyComponent={() =>
                    !loading ? (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="search-outline" size={40} color="#D1D5DB" />
                            <Text style={styles.emptyText}>
                                {showingLive ? t('noResults') : t('noRecent')}
                            </Text>
                        </View>
                    ) : null
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },

    // Header
    headerWrapper: {
        backgroundColor: '#fff',
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        paddingBottom: 14,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        zIndex: 10,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        marginBottom: 12,
        gap: 10,
    },
    backBtnCircle: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    searchWrapper: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 14,
        paddingHorizontal: 12,
        height: 50,
        borderWidth: 1.5,
        borderColor: '#E5E7EB',
    },
    inputDot: {
        width: 9,
        height: 9,
        borderRadius: 5,
        marginRight: 10,
    },
    input: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
        color: '#111827',
    },

    // Quick actions
    quickActions: {
        flexDirection: 'row',
        paddingHorizontal: 16,
    },
    actionBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 38,
        gap: 6,
    },
    actionIconBg: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: '#F0FDF4',
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#22C55E',
    },
    vDivider: {
        width: 1,
        height: 22,
        backgroundColor: '#E5E7EB',
        alignSelf: 'center',
    },

    // List
    listContent: { paddingBottom: 40 },
    listHeaderContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 18,
        paddingBottom: 10,
    },
    listHeaderText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#9CA3AF',
        letterSpacing: 1.2,
    },
    poweredText: {
        fontSize: 10,
        color: '#9CA3AF',
    },

    // Result row
    resultItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#F9FAFB',
        gap: 12,
    },
    resultIconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    resultTextCol: { flex: 1 },
    resultName: {
        fontSize: 15,
        fontWeight: '700',
        color: '#111827',
    },
    resultAddr: {
        fontSize: 12,
        color: '#6B7280',
        marginTop: 2,
        fontWeight: '500',
    },
    saveBtn: { padding: 4 },

    // Empty
    emptyContainer: {
        alignItems: 'center',
        paddingTop: 60,
        gap: 10,
    },
    emptyText: {
        fontSize: 14,
        color: '#9CA3AF',
        fontWeight: '600',
    },
});
