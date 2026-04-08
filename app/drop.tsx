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

import { Colors } from '../src/constants/Colors';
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
            <View style={styles.resultIconCircle}>
                <Ionicons name="time-outline" size={18} color="#6B7280" />
            </View>
            <View style={styles.resultTextCol}>
                <View style={styles.resultHeaderRow}>
                    <Text style={styles.resultName} numberOfLines={1}>
                        Address label
                    </Text>
                    <View style={styles.nameBadge}>
                        <Text style={styles.nameBadgeText} numberOfLines={1}>{item.structured_formatting.main_text || 'NAME'}</Text>
                    </View>
                </View>
                <Text style={styles.resultAddr} numberOfLines={1}>
                    {item.structured_formatting.secondary_text || item.description}
                </Text>
            </View>
            <TouchableOpacity style={styles.saveBtn}>
                <Ionicons name="heart-outline" size={20} color="#6B7280" />
            </TouchableOpacity>
        </TouchableOpacity>
    );

    const renderRecent = ({ item }: { item: typeof RECENT_LOCATIONS[0] }) => (
        <TouchableOpacity style={styles.resultItem} onPress={() => handleSelectRecent(item)}>
            <View style={styles.resultIconCircle}>
                <Ionicons name="time-outline" size={18} color="#6B7280" />
            </View>
            <View style={styles.resultTextCol}>
                <View style={styles.resultHeaderRow}>
                    <Text style={styles.resultName} numberOfLines={1}>
                        Address label
                    </Text>
                    <View style={styles.nameBadge}>
                        <Text style={styles.nameBadgeText} numberOfLines={1}>{item.name}</Text>
                    </View>
                </View>
                <Text style={styles.resultAddr} numberOfLines={1}>{item.address}</Text>
            </View>
            <TouchableOpacity style={styles.saveBtn}>
                <Ionicons name="heart-outline" size={20} color="#6B7280" />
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
                {/* Title Row */}
                <View style={styles.headerTitleRow}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtnWrapper}>
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitleText}>
                        {isPickup ? 'Pick-up Location' : `Drop Location ${drops.findIndex(d => d.id === locationId) + 1 || ''}`}
                    </Text>
                </View>

                {/* Search Input Row */}
                <View style={styles.header}>
                    <View style={styles.searchWrapper}>
                        <Ionicons name="location-outline" size={20} color="#6B7280" style={{ marginRight: 8 }} />
                        <TextInput
                            style={styles.input}
                            placeholder={isPickup ? "Where is your pickup" : "Where is your drop"}
                            placeholderTextColor="#9CA3AF"
                            value={search}
                            onChangeText={setSearch}
                            autoFocus
                            returnKeyType="search"
                        />
                        {loading ? (
                            <ActivityIndicator size="small" color="#111" style={{ marginLeft: 6 }} />
                        ) : search.length > 0 ? (
                            <TouchableOpacity onPress={() => setSearch('')}>
                                <Ionicons name="close-circle" size={20} color="#9CA3AF" />
                            </TouchableOpacity>
                        ) : null}
                    </View>
                </View>

                {/* Quick actions (Select on Map | Saved Addresses) */}
                <View style={styles.quickActions}>
                    <TouchableOpacity style={styles.actionBtn} onPress={() => router.replace({ pathname: '/select-on-map', params: { returnTo: 'address-details' } })}>
                        <Ionicons name="map-outline" size={16} color={Colors.primary} />
                        <Text style={[styles.actionText, {color: Colors.primary}]}>Select on Map</Text>
                    </TouchableOpacity>
                    <View style={styles.vDivider} />
                    <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/saved-addresses')}>
                        <Ionicons name="heart" size={16} color={Colors.primary} />
                        <Text style={[styles.actionText, {color: Colors.primary}]}>Saved Addresses</Text>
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
        paddingBottom: 14,
        zIndex: 10,
    },
    headerTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        marginBottom: 16,
    },
    backBtnWrapper: {
        marginRight: 10,
        padding: 4,
    },
    headerTitleText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111',
    },
    header: {
        paddingHorizontal: 16,
        marginBottom: 16,
    },
    searchWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 25,
        paddingHorizontal: 16,
        height: 50,
        borderWidth: 1,
        borderColor: '#111',
    },
    input: {
        flex: 1,
        fontSize: 15,
        fontWeight: '500',
        color: '#111',
    },

    // Quick actions
    quickActions: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 16,
        marginBottom: 10,
    },
    actionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 16,
        paddingVertical: 8,
        gap: 6,
    },
    actionText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#4B5563',
    },
    vDivider: {
        width: 1,
        height: 18,
        backgroundColor: '#D1D5DB',
        marginHorizontal: 8,
    },

    // List
    listContent: { paddingBottom: 40 },
    listHeaderContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 10,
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
        alignItems: 'center',
        justifyContent: 'center',
    },
    resultTextCol: { flex: 1 },
    resultHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 4,
    },
    resultName: {
        fontSize: 14,
        fontWeight: '500',
        color: '#4B5563',
    },
    nameBadge: {
        backgroundColor: '#E5E7EB',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        maxWidth: 150,
    },
    nameBadgeText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#111',
    },
    resultAddr: {
        fontSize: 13,
        color: '#111',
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
