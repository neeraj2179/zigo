import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { customerApi, SavedAddress } from '../src/services/customerApi';
import { bookingApi } from '../src/services/bookingApi';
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
    const accentColor = isPickup ? '#025EE5' : '#EF4444';
    const accentBg = isPickup ? '#EBF3FF' : '#FEF2F2';

    const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
    const [recentLocations, setRecentLocations] = useState<any[]>([]);

    useEffect(() => {
        const fetchInitial = async () => {
            try {
                const [savedRes, recentRes] = await Promise.all([
                    customerApi.getSavedAddresses(),
                    bookingApi.getRecentLocations(10)
                ]);
                if (savedRes) setSavedAddresses(Array.isArray(savedRes) ? savedRes : []);
                if (recentRes) setRecentLocations(Array.isArray(recentRes) ? recentRes : []);
            } catch (err) {
                console.error('Error fetching locations:', err);
            }
        };
        fetchInitial();
    }, []);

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
    const handleSelectRecent = useCallback((location: { name: string, address: string, lat: number, lng: number }) => {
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

    // ── Select from saved (do not open map) ─────────────────────────────────
    const handleSelectSaved = useCallback((location: { name: string, address: string, lat: number, lng: number }) => {
        if (locationType === 'pickup') {
            setPickups(pickups.map(p =>
                p.id === locationId ? { ...p, location } : p
            ));
        } else {
            setDrops(drops.map(d =>
                d.id === locationId ? { ...d, location } : d
            ));
        }
        router.back();
    }, [locationType, locationId, pickups, drops]);

    // ─── Render helpers ───────────────────────────────────────────────────────
    const renderPrediction = ({ item }: { item: OlaPlacePrediction }) => (
        <TouchableOpacity style={styles.resultItem} onPress={() => handleSelectPrediction(item)}>
            <View style={styles.resultIconCircle}>
                <Ionicons name="time-outline" size={18} color="#6B7280" />
            </View>
            <View style={styles.resultTextCol}>
                <View style={styles.resultHeaderRow}>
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

    const renderSaved = ({ item }: { item: SavedAddress }) => (
        <TouchableOpacity style={styles.resultItem} onPress={() => handleSelectSaved({ name: item.label, address: item.addressLine, lat: item.latitude, lng: item.longitude })}>
            <View style={styles.resultIconCircle}>
                <Ionicons name="heart" size={18} color="#6B7280" />
            </View>
            <View style={styles.resultTextCol}>
                <View style={styles.resultHeaderRow}>
                    <Text style={[styles.resultName, { fontSize: 14, fontWeight: '600', color: '#111' }]} numberOfLines={1}>{item.label}</Text>
                </View>
                <Text style={[styles.resultAddr, { fontSize: 13, color: '#6B7280' }]} numberOfLines={1}>{item.addressLine}</Text>
            </View>
        </TouchableOpacity>
    );

    const renderRecent = ({ item }: { item: any }) => (
        <TouchableOpacity style={styles.resultItem} onPress={() => handleSelectRecent({ name: item.addressLine.split(',')[0] || 'Recent', address: item.addressLine, lat: item.latitude, lng: item.longitude })}>
            <View style={styles.resultIconCircle}>
                <Ionicons name="time-outline" size={18} color="#6B7280" />
            </View>
            <View style={styles.resultTextCol}>
                <View style={styles.resultHeaderRow}>
                    <Text style={[styles.resultName, { fontSize: 14, fontWeight: '600', color: '#111' }]} numberOfLines={1}>{item.addressLine.split(',')[0] || item.kind || 'Recent'}</Text>
                </View>
                <Text style={[styles.resultAddr, { fontSize: 13, color: '#6B7280' }]} numberOfLines={1}>{item.addressLine}</Text>
            </View>
        </TouchableOpacity>
    );

    const renderHeader = ({ item }: { item: any }) => (
        <View style={styles.listHeaderContainer}>
            <Text style={styles.listHeaderText}>{item.title}</Text>
        </View>
    );

    const renderListItem = ({ item }: { item: any }) => {
        if (showingLive) return renderPrediction({ item });
        if (item.type === 'header') return renderHeader({ item });
        if (item.type === 'saved') return renderSaved({ item });
        return renderRecent({ item });
    };

    const { t } = useTranslation();

    const showingLive = search.trim().length > 0;
    
    const listData = showingLive ? results : [
        ...(savedAddresses.length > 0 ? [{ type: 'header', title: t('savedPlaces', 'Saved Places') }] : []),
        ...savedAddresses.map(s => ({ type: 'saved', ...s })),
        ...(recentLocations.length > 0 ? [{ type: 'header', title: t('recentLocations', 'Recent Locations') }] : []),
        ...recentLocations.map(r => ({ type: 'recent', ...r }))
    ];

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
                keyExtractor={(item: any, index: number) => showingLive ? item.place_id : `${item.type}-${item.id || index}`}
                renderItem={renderListItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                ListHeaderComponent={() => showingLive ? (
                    <View style={styles.listHeaderContainer}>
                        <Text style={styles.listHeaderText}>{t('searchResults')}</Text>
                        <Text style={styles.poweredText}>
                            <Ionicons name="map" size={10} color="#9CA3AF" /> {t('poweredByOla')}
                        </Text>
                    </View>
                ) : null}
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
