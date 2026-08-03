import { useRouter } from 'expo-router';
import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Image, StyleSheet, Text, TouchableOpacity, View,
    ActivityIndicator, TextInput, Modal, FlatList,
    KeyboardAvoidingView, Platform, Keyboard, SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import tuktukImage from '../../assets/tuktuk.png';
import rideImage from '../../assets/yellowBannerImage.png';
import truckImage from '../../assets/home-truck.jpeg';
import moverImage from '../../assets/parker-mover.jpeg';

import { useBookingStore } from '../store/useBookingStore';
import { searchPlaces, getPlaceDetails, OlaPlacePrediction } from '../services/olaMapsApi';

interface VehicleCategory {
    categoryId: string;
    categoryName: string;
}

interface Props {
    categories?: VehicleCategory[];
    loading?: boolean;
    /** null = still resolving | true = service found | false = no service in this area */
    serviceAvailable?: boolean | null;
    onCheckLocation?: (lat: number, lng: number, name: string) => void;
    checkingLocation?: boolean;
}

function getCategoryImage(name: string) {
    const lower = name.toLowerCase();
    if (lower.includes('two') || lower.includes('2') || lower.includes('bike') || lower.includes('scooter')) return rideImage;
    if (lower.includes('three') || lower.includes('3') || lower.includes('tuk') || lower.includes('auto')) return tuktukImage;
    if (lower.includes('truck') || lower.includes('tempo') || lower.includes('tata') || lower.includes('eeco')) return truckImage;
    return moverImage;
}

// ─────────────────────────────────────────────────────────────────────────────
// Location Search Modal
// ─────────────────────────────────────────────────────────────────────────────
function LocationSearchModal({
    visible,
    onClose,
    onSelect,
}: {
    visible: boolean;
    onClose: () => void;
    onSelect: (lat: number, lng: number, name: string) => void;
}) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<OlaPlacePrediction[]>([]);
    const [searching, setSearching] = useState(false);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const inputRef = useRef<TextInput>(null);

    // Reset state every time modal opens
    useEffect(() => {
        if (visible) {
            setQuery('');
            setResults([]);
            setTimeout(() => inputRef.current?.focus(), 300);
        }
    }, [visible]);

    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        if (!query.trim()) { setResults([]); return; }
        debounceRef.current = setTimeout(async () => {
            setSearching(true);
            const preds = await searchPlaces(query);
            setResults(preds);
            setSearching(false);
        }, 350);
        return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    }, [query]);

    const handleSelect = async (item: OlaPlacePrediction) => {
        Keyboard.dismiss();
        let lat = item.geometry?.location.lat;
        let lng = item.geometry?.location.lng;
        if (!lat || !lng) {
            const coords = await getPlaceDetails(item.place_id);
            if (coords) { lat = coords.lat; lng = coords.lng; }
        }
        if (lat && lng) {
            onSelect(lat, lng, item.structured_formatting.main_text || item.description);
            onClose();
        }
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                style={styles.modalOverlay}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                {/* Tap outside to close */}
                <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={onClose} />

                <View style={styles.modalSheet}>
                    {/* Handle */}
                    <View style={styles.sheetHandle} />

                    {/* Header */}
                    <View style={styles.modalHeader}>
                        <View>
                            <Text style={styles.modalTitle}>Check another location</Text>
                            <Text style={styles.modalSub}>Search a city or area to check availability</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="close" size={20} color="#374151" />
                        </TouchableOpacity>
                    </View>

                    {/* Search Input */}
                    <View style={styles.searchRow}>
                        <View style={styles.searchBox}>
                            <Ionicons name="search-outline" size={18} color="#6B7280" />
                            <TextInput
                                ref={inputRef}
                                style={styles.searchInput}
                                placeholder="e.g. Ludhiana, Delhi, Chandigarh..."
                                placeholderTextColor="#9CA3AF"
                                value={query}
                                onChangeText={setQuery}
                                returnKeyType="search"
                            />
                            {searching
                                ? <ActivityIndicator size="small" color="#025EE5" />
                                : query.length > 0
                                    ? <TouchableOpacity onPress={() => setQuery('')}>
                                        <Ionicons name="close-circle" size={18} color="#9CA3AF" />
                                    </TouchableOpacity>
                                    : null
                            }
                        </View>
                    </View>

                    {/* Results */}
                    <FlatList
                        data={results}
                        keyExtractor={item => item.place_id}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 40 }}
                        ListEmptyComponent={
                            query.trim().length > 0 && !searching ? (
                                <View style={styles.emptyState}>
                                    <Ionicons name="search-outline" size={36} color="#D1D5DB" />
                                    <Text style={styles.emptyText}>No results found</Text>
                                </View>
                            ) : null
                        }
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={styles.resultRow}
                                onPress={() => handleSelect(item)}
                                activeOpacity={0.7}
                            >
                                <View style={styles.resultIcon}>
                                    <Ionicons name="location-outline" size={18} color="#025EE5" />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.resultName} numberOfLines={1}>
                                        {item.structured_formatting.main_text}
                                    </Text>
                                    <Text style={styles.resultAddr} numberOfLines={1}>
                                        {item.structured_formatting.secondary_text}
                                    </Text>
                                </View>
                                <Ionicons name="arrow-forward" size={14} color="#D1D5DB" />
                            </TouchableOpacity>
                        )}
                    />
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────
export default function DeliveryTypes({
    categories = [],
    loading = false,
    serviceAvailable = null,
    onCheckLocation,
    checkingLocation = false,
}: Props) {
    const { t } = useTranslation();
    const router = useRouter();
    const { setSelectedCategoryId } = useBookingStore();
    const [modalVisible, setModalVisible] = useState(false);

    const handlePress = (categoryId?: string) => {
        const cat = categories.find(c => c.categoryId === categoryId);
        const catName = cat ? cat.categoryName : null;
        setSelectedCategoryId(categoryId ?? null, catName);
        router.push('/route-planner');
    };

    const handleLocationSelected = (lat: number, lng: number, name: string) => {
        onCheckLocation?.(lat, lng, name);
    };

    // ── Still loading / resolving GPS ─────────────────────────────────────
    if (loading || serviceAvailable === null) {
        return (
            <View style={styles.container}>
                <Text style={styles.title}>{t('typesOf')}<Text style={styles.titleBold}>{t('deliveriesBold')}</Text></Text>
                <View style={styles.loadingWrap}>
                    <ActivityIndicator size="small" color="#025EE5" />
                    <Text style={styles.loadingText}>Checking availability...</Text>
                </View>
            </View>
        );
    }

    // ── Service NOT available ─────────────────────────────────────────────
    if (serviceAvailable === false) {
        return (
            <View style={styles.container}>
                <Text style={styles.title}>{t('typesOf')}<Text style={styles.titleBold}>{t('deliveriesBold')}</Text></Text>

                <View style={styles.notAvailableWrap}>
                    <View style={styles.notAvailableLeft}>
                        <View style={styles.notAvailableIconWrap}>
                            <Ionicons name="location-outline" size={24} color="#9CA3AF" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.notAvailableTitle}>Not serviceable here</Text>
                            <Text style={styles.notAvailableSub}>We're expanding soon to your area.</Text>
                        </View>
                    </View>

                    {checkingLocation ? (
                        <View style={styles.recheckRow}>
                            <ActivityIndicator size="small" color="#025EE5" />
                            <Text style={styles.recheckText}>Checking...</Text>
                        </View>
                    ) : (
                        <TouchableOpacity
                            style={styles.tryBtn}
                            onPress={() => setModalVisible(true)}
                            activeOpacity={0.8}
                        >
                            <Ionicons name="map-outline" size={14} color="#025EE5" />
                            <Text style={styles.tryBtnText}>Try another area</Text>
                        </TouchableOpacity>
                    )}
                </View>

                <LocationSearchModal
                    visible={modalVisible}
                    onClose={() => setModalVisible(false)}
                    onSelect={handleLocationSelected}
                />
            </View>
        );
    }

    // ── Service available — real API categories ────────────────────────────
    const cards = categories.map(cat => ({
        id: cat.categoryId,
        label: cat.categoryName,
        image: getCategoryImage(cat.categoryName),
        categoryId: cat.categoryId,
    }));

    return (
        <View style={styles.container}>
            <Text style={styles.title}>{t('typesOf')}<Text style={styles.titleBold}>{t('deliveriesBold')}</Text></Text>
            <View style={styles.grid}>
                {cards.map((card) => (
                    <TouchableOpacity
                        key={card.id}
                        activeOpacity={0.8}
                        style={styles.card}
                        onPress={() => handlePress(card.categoryId)}
                    >
                        <View style={styles.imageWrap}>
                            <Image source={card.image} style={styles.image} />
                        </View>
                        <Text style={styles.label}>{card.label}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 20,
        marginTop: 15,
        marginBottom: 15,
    },
    title: {
        fontSize: 19,
        color: '#333',
        marginBottom: 15,
        fontWeight: '500',
    },
    titleBold: {
        fontWeight: '900',
    },

    // Loading
    loadingWrap: {
        height: 100,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    loadingText: {
        fontSize: 13,
        color: '#9CA3AF',
        fontWeight: '500',
    },

    // Not available banner — compact single row
    notAvailableWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        paddingHorizontal: 16,
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#F3F4F6',
        gap: 12,
    },
    notAvailableLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        gap: 10,
    },
    notAvailableIconWrap: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    notAvailableTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: '#374151',
    },
    notAvailableSub: {
        fontSize: 12,
        color: '#9CA3AF',
        fontWeight: '400',
        marginTop: 1,
    },
    tryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: '#EBF3FF',
        borderRadius: 10,
        paddingVertical: 8,
        paddingHorizontal: 12,
    },
    tryBtnText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#025EE5',
    },
    recheckRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    recheckText: {
        fontSize: 12,
        color: '#025EE5',
        fontWeight: '600',
    },

    // Categories grid
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'flex-start',
        gap: 12,
    },
    card: {
        width: '47%',
        marginBottom: 4,
        alignItems: 'center',
    },
    imageWrap: {
        width: 140,
        height: 110,
        marginBottom: 5,
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    image: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    label: {
        fontSize: 15,
        fontWeight: '700',
        color: '#111827',
        textAlign: 'center',
        marginTop: 2,
    },

    // ─── Modal ───────────────────────────────────────────────────────────────
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalBackdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    modalSheet: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        paddingHorizontal: 20,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
        maxHeight: '80%',
    },
    sheetHandle: {
        width: 40,
        height: 4,
        backgroundColor: '#E5E7EB',
        borderRadius: 2,
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 20,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#111',
    },
    modalSub: {
        fontSize: 13,
        color: '#9CA3AF',
        marginTop: 3,
    },
    closeBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    searchRow: {
        marginBottom: 16,
    },
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: '#E5E7EB',
        paddingHorizontal: 14,
        paddingVertical: 12,
        gap: 10,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        color: '#111',
        fontWeight: '500',
    },
    resultRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#F9FAFB',
        gap: 12,
    },
    resultIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#EBF3FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    resultName: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111',
    },
    resultAddr: {
        fontSize: 12,
        color: '#9CA3AF',
        marginTop: 2,
    },
    emptyState: {
        alignItems: 'center',
        paddingTop: 40,
        gap: 10,
    },
    emptyText: {
        fontSize: 14,
        color: '#9CA3AF',
        fontWeight: '500',
    },
});
