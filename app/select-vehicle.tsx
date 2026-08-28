import { Ionicons } from '@expo/vector-icons';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Dimensions,
    Image,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import Animated, {
    FadeIn,
    FadeOut,
    Layout,
    SlideInLeft,
    SlideOutLeft
} from 'react-native-reanimated';

import RoutePreviewMap from '../src/components/RoutePreviewMap';
import { Colors } from '../src/constants/Colors';
import { bookingApi } from '../src/services/bookingApi';
import { useBookingStore } from '../src/store/useBookingStore';
import GoodsDetailSheet from '../src/components/GoodsDetailSheet';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

import BikeImg from '../assets/2Wheeler-Bike.png';
import ScooterImg from '../assets/2Wheeler-Scooter.png';
import Auto3WImg from '../assets/3Wheeler-Auto.png';
import ELoaderImg from '../assets/3Wheeler-Eloader.png';
import Mini3WImg from '../assets/3Wheeler-Mini.png';
import EecoImg from '../assets/Truck - Eeco.png';
import TataAceImg from '../assets/Truck - Tata Ace.png';


export interface UIDisplayVehicle {
    id: string;
    categoryId: string;
    category: string;
    name: string;
    weight: string;
    capacity: string;
    dimensions: string;
    price: string;
    estimatedFare: number;
    baseFare: number;
    taxAmount: number;
    taxMode: string;
    lines: Array<{ type: string; label: string; amount: number }>;
    time: string;
    image: any;
    isRecommended: boolean;
    originalPrice?: string;
}

type CategoryKey = '2 Wheeler' | '3 Wheeler' | 'Trucks';

/** Returns a color for each fare-line type */
function getFareLineColor(type: string): string {
    switch (type) {
        case 'base': return '#025EE5';
        case 'distance': return '#0EA5E9';
        case 'delivery-time': return '#8B5CF6';
        case 'waiting': return '#F59E0B';
        case 'dry-run': return '#F97316';
        case 'pickup': return '#10B981';
        case 'loading': return '#14B8A6';
        case 'unloading': return '#06B6D4';
        case 'stops': return '#6366F1';
        case 'weight': return '#84CC16';
        case 'volume': return '#22C55E';
        case 'toll': return '#EF4444';
        case 'surge': return '#F43F5E';
        case 'tax': return '#9CA3AF';
        default: return '#6B7280';
    }
}

export default function SelectVehicleScreen() {
    const router = useRouter();
    const { t } = useTranslation();
    const { clusterId, pickups, drops, setSelectedVehicle, isSharedRoute, setIsSharedRoute, setDistanceKm, selectedCategoryId, selectedCategoryName } = useBookingStore();

    // Step state
    const [vehiclesData, setVehiclesData] = useState<UIDisplayVehicle[]>([]);
    const [loadingVehicles, setLoadingVehicles] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [currentCoverage, setCurrentCoverage] = useState(0.80);
    const [sheetIndex, setSheetIndex] = useState(0);
    const [isInfoSheetOpen, setIsInfoSheetOpen] = useState(false);
    const [isGoodsSheetOpen, setIsGoodsSheetOpen] = useState(false);

    const [distance, setDistance] = useState<number | null>(null);
    const [duration, setDuration] = useState<number | null>(null);

    const bottomSheetRef = useRef<BottomSheet>(null);
    const infoBottomSheetRef = useRef<BottomSheet>(null);
    const scrollViewRef = useRef<any>(null);
    const snapPoints = useMemo(() => {
        return [SCREEN_HEIGHT * 0.80];
    }, []);

    const infoSnapPoints = useMemo(() => ['75%', '90%'], []);

    const [infoVehicle, setInfoVehicle] = useState<UIDisplayVehicle | null>(null);

    const showVehicleInfo = (vehicle: UIDisplayVehicle) => {
        setInfoVehicle(vehicle);
        requestAnimationFrame(() => {
            infoBottomSheetRef.current?.snapToIndex(0);
        });
    };

    // Build dynamic category keys from API response
    const categoryKeys = useMemo(() => {
        const uniqueCategories = [...new Set(vehiclesData.map(v => v.category))];
        return uniqueCategories.filter(c => c !== 'Recommended');
    }, [vehiclesData]);

    // Collapsible category state — dynamically built
    const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

    // Auto-expand the first category when data loads
    useEffect(() => {
        if (categoryKeys.length > 0) {
            const initial: Record<string, boolean> = {};
            categoryKeys.forEach((key, idx) => {
                initial[key] = idx === 0;
            });
            setExpandedCategories(initial);
        }
    }, [categoryKeys.join(',')]);

    // Snapshot the selectedCategoryId at the time this screen mounts.
    const categoryIdAtMount = useRef(selectedCategoryId).current;

    // Filter vehicles: the category selected on home screen
    const displayedVehicles = useMemo(() => {
        let vList = vehiclesData;
        if (categoryIdAtMount) {
            vList = vList.filter(v => v.categoryId === categoryIdAtMount);
        }
        return vList;
    }, [vehiclesData, categoryIdAtMount]);

    const selectedVehicle = vehiclesData.find(v => v.id === selectedId) || vehiclesData[0] || null;

    // Fetch quote once on mount (with the snapshotted categoryId)
    useEffect(() => {
        const fetchQuote = async () => {
            const pickupLoc = pickups[0]?.location;
            const dropLocs = drops.map(d => d.location).filter(Boolean);
            if (clusterId && pickupLoc && dropLocs.length > 0) {
                setLoadingVehicles(true);
                try {
                    const res = await bookingApi.getQuote(
                        clusterId,
                        categoryIdAtMount ?? undefined,
                        { latitude: pickupLoc.lat, longitude: pickupLoc.lng },
                        dropLocs.map((d: any) => ({ latitude: d.lat, longitude: d.lng }))
                    );
                    console.log('vehicle apis res', res);

                    if (res && res.vehicles && res.vehicles.length > 0) {
                        if (res.distanceKm) {
                            setDistance(res.distanceKm);
                            setDistanceKm(res.distanceKm);
                        }
                        if (res.durationMinutes) {
                            setDuration(res.durationMinutes);
                        }

                        const mapped = res.vehicles.map((v: any, index: number) => ({
                            id: v.vehicleTypeId,
                            categoryId: v.categoryId,
                            category: v.categoryName || 'Trucks',
                            name: v.vehicleTypeName,
                            weight: `${v.capacity} Kg`,
                            capacity: `${v.capacity} kg`,
                            dimensions: v.dimensions || 'N/A',
                            price: `₹${Math.round(v.estimatedFare)}`,
                            estimatedFare: v.estimatedFare,
                            baseFare: v.baseFare,
                            taxAmount: v.taxAmount ?? 0,
                            taxMode: v.taxMode ?? '',
                            lines: (v.lines ?? []) as Array<{ type: string; label: string; amount: number }>,
                            time: res.durationMinutes
                                ? `${Math.round(res.durationMinutes)} min`
                                : '—',
                            image: v.iconUrl ? { uri: v.iconUrl } : BikeImg,
                            isRecommended: index === 0,
                        }));
                        setVehiclesData(mapped);
                        if (mapped.length > 0) {
                            setSelectedId(mapped[0].id);
                        }
                    }
                } catch (error) {
                    console.error('Error fetching quote:', error);
                } finally {
                    setLoadingVehicles(false);
                }
            }
        };
        fetchQuote();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [clusterId, pickups, drops]);


    const toggleCategory = useCallback((category: string) => {
        setExpandedCategories(prev => ({
            ...prev,
            [category]: !prev[category],
        }));
    }, []);


    const handleSelectVehicle = (id: string) => {
        setSelectedId(id);
    };

    const handleVehiclePress = (item: UIDisplayVehicle) => {
        if (selectedId === item.id) {
            showVehicleInfo(item);
        } else {
            handleSelectVehicle(item.id);
        }
    };

    const handleProceedToGoods = () => {
        if (!selectedVehicle) return;
        setSelectedVehicle(selectedVehicle);
        router.push('/review-booking');
    };

    const handleSheetChange = useCallback((index: number) => {
        setSheetIndex(index);
        setCurrentCoverage(0.80);
    }, []);



    const renderVehicleItem = (item: UIDisplayVehicle) => {
        const isSelected = selectedId === item.id;
        return (
            <Animated.View
                key={item.id}
                layout={Layout.springify().damping(20).stiffness(150)}
            >
                <TouchableOpacity
                    style={[styles.vehicleRow, isSelected && styles.selectedRow]}
                    onPress={() => handleVehiclePress(item)}
                    activeOpacity={0.8}
                >
                    {/* Selected vehicle shows dimension badges */}
                    {isSelected && item.dimensions && item.dimensions !== 'N/A' && (
                        <View style={styles.dimensionBadgesRow}>
                            {item.dimensions.split('x').map((dim, idx) => (
                                <View key={idx} style={styles.dimensionBadge}>
                                    <Text style={styles.dimensionBadgeText}>
                                        {dim.trim()}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    )}
                    <View style={styles.vehicleRowContent}>
                        <View style={[styles.vehicleIconWrap, isSelected && styles.vehicleIconWrapSelected]}>
                            <Image source={item.image} style={[styles.vehicleImg, isSelected && styles.vehicleImgSelected]} resizeMode="contain" />
                        </View>
                        <View style={styles.vehicleInfo}>
                            <View style={styles.nameRow}>
                                <Text style={[styles.vehicleName, isSelected && styles.selectedText]}>{item.name}</Text>
                                <TouchableOpacity onPress={() => showVehicleInfo(item)} style={styles.infoIconBtn}>
                                    <Ionicons name="information-circle-outline" size={18} color="#9CA3AF" />
                                </TouchableOpacity>
                            </View>
                            <Text style={styles.vehicleSub}>
                                {item.weight} · {item.time}
                            </Text>
                        </View>
                        <View style={styles.priceCol}>
                            {item.originalPrice && (
                                <Text style={styles.originalPrice}>{item.originalPrice}</Text>
                            )}
                            <Text style={[styles.vehiclePrice, isSelected && styles.selectedPrice]}>{item.price}</Text>
                            {item.isRecommended && isSelected && (
                                <View style={styles.ecoBadge}>
                                    <Ionicons name="leaf" size={10} color={Colors.success} />
                                </View>
                            )}
                        </View>
                    </View>
                </TouchableOpacity>
            </Animated.View>
        );
    };


    const renderCategorySection = (category: string) => {
        const isExpanded = expandedCategories[category];
        const vehicles = displayedVehicles.filter(v => v.category === category);

        if (vehicles.length === 0) return null;

        return (
            <View key={category} style={styles.categorySection}>
                <TouchableOpacity
                    style={styles.categoryHeader}
                    onPress={() => toggleCategory(category)}
                    activeOpacity={0.7}
                >
                    <Text style={styles.sectionLabel}>{category.toUpperCase()}</Text>
                    <Ionicons
                        name={isExpanded ? "chevron-up" : "chevron-down"}
                        size={20}
                        color="#9CA3AF"
                    />
                </TouchableOpacity>
                {isExpanded && vehicles.map(renderVehicleItem)}
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {/* 1. Map Layer */}
            <View style={styles.mapFrame}>
                <RoutePreviewMap
                    pickups={pickups}
                    drops={drops}
                    sheetCoverage={currentCoverage}
                    selectedVehicleCategory={selectedVehicle?.category || selectedCategoryName || 'Trucks'}
                    vehicleCount={displayedVehicles.length}
                />
            </View>

            {/* 2. Floating Header */}
            <View style={styles.header} pointerEvents="box-none">
                <TouchableOpacity
                    onPress={() => router.back()}
                    style={styles.backBtn}
                >
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Select Vehicle</Text>
                <View style={{ width: 44 }} />
            </View>

            {/* 3. Bottom Sheet */}
            <BottomSheet
                ref={bottomSheetRef}
                index={0}
                snapPoints={snapPoints}
                onChange={handleSheetChange}
                backgroundStyle={styles.sheetBackground}
                handleIndicatorStyle={styles.handleIndicator}
            >
                <BottomSheetScrollView
                    ref={scrollViewRef}
                    style={styles.sheetInner}
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    <Animated.View
                        layout={Layout.springify().mass(0.8).damping(18)}
                        style={{ flex: 1, minHeight: SCREEN_HEIGHT * 0.55 }}
                    >
                        <Animated.View
                            key="vehicle-step"
                            entering={SlideInLeft.duration(300)}
                            exiting={SlideOutLeft.duration(200)}
                        >

                            {/* Route info: distance + ETA pills */}
                            {loadingVehicles ? (
                                <View style={styles.routeInfoRow}>
                                    <Ionicons name="navigate-outline" size={14} color="#9CA3AF" />
                                    <Text style={styles.routeInfoLoading}>Calculating route...</Text>
                                </View>
                            ) : (distance || duration) ? (
                                <View style={styles.routeInfoRow}>
                                    {distance && (
                                        <View style={styles.routeInfoPill}>
                                            <Ionicons name="map-outline" size={12} color={Colors.primary} />
                                            <Text style={styles.routeInfoPillText}>{distance.toFixed(1)} km</Text>
                                        </View>
                                    )}
                                    {duration && (
                                        <View style={styles.routeInfoPill}>
                                            <Ionicons name="time-outline" size={12} color={Colors.primary} />
                                            <Text style={styles.routeInfoPillText}>{Math.round(duration)} min</Text>
                                        </View>
                                    )}
                                </View>
                            ) : null}

                            {displayedVehicles.length > 0 && (
                                categoryIdAtMount ? (
                                    <>
                                        <View style={styles.categoryPillRow}>
                                            <View style={styles.categoryPill}>
                                                <Text style={styles.categoryPillText}>
                                                    {displayedVehicles[0]?.category || 'Vehicles'}
                                                </Text>
                                            </View>
                                            <Text style={styles.vehicleCountText}>
                                                {displayedVehicles.length} vehicle{displayedVehicles.length !== 1 ? 's' : ''}
                                            </Text>
                                        </View>
                                        {displayedVehicles.map(renderVehicleItem)}
                                    </>
                                ) : (
                                    <>
                                        <Text style={styles.sectionLabel}>{t('recommended')}</Text>
                                        {displayedVehicles.filter(v => v.isRecommended || v.category === 'Recommended').slice(0, 1).map(renderVehicleItem)}
                                        {categoryKeys.map(cat => renderCategorySection(cat))}
                                    </>
                                )
                            )}
                        </Animated.View>
                    </Animated.View>
                </BottomSheetScrollView>
            </BottomSheet>

            {/* Fixed Footer — Simple Proceed Button */}
            <View style={styles.footer}>
                <View style={styles.actionRow}>
                    {selectedVehicle && (
                        <Animated.View
                            entering={FadeIn.duration(300)}
                            exiting={FadeOut.duration(200)}
                            style={{ flex: 1 }}
                        >
                            <TouchableOpacity style={styles.bookNowCompleteBtn} onPress={handleProceedToGoods}>
                                <Text style={styles.btnMainText}>Proceed with {selectedVehicle.name}</Text>
                            </TouchableOpacity>
                        </Animated.View>
                    )}
                </View>
            </View>

            <BottomSheet
                ref={infoBottomSheetRef}
                index={-1}
                snapPoints={infoSnapPoints}
                enablePanDownToClose
                backgroundStyle={styles.sheetBackground}
                handleIndicatorStyle={styles.handleIndicator}
                onChange={(index) => setIsInfoSheetOpen(index !== -1)}
                containerStyle={{ zIndex: 1000 }}
                style={{ elevation: 10 }}
            >
                {infoVehicle && (
                    <BottomSheetScrollView
                        style={{ flex: 1 }}
                        contentContainerStyle={styles.infoSheetContent}
                        showsVerticalScrollIndicator={false}
                    >
                        {/* Vehicle Diagram — Front + Side views with dimension labels */}
                        <View style={styles.diagramBox}>
                            <View style={styles.diagramViews}>
                                {/* Front View */}
                                <View style={styles.diagramViewCol}>
                                    <View style={styles.dimLabelTop}>
                                        <Text style={styles.dimValue}>
                                            {infoVehicle.dimensions ? infoVehicle.dimensions.split('x')[1]?.replace(/[^0-9.]/g, '') + ' ft' : ''}
                                        </Text>
                                    </View>
                                    <View style={styles.dimLabelTopLine} />
                                    <Image source={infoVehicle.image} style={styles.modalVehicleImgFront} resizeMode="contain" />
                                </View>
                                {/* Side View */}
                                <View style={styles.diagramViewCol}>
                                    <View style={styles.dimLabelTop}>
                                        <Text style={styles.dimValue}>
                                            {infoVehicle.dimensions ? infoVehicle.dimensions.split('x')[0]?.replace(/[^0-9.]/g, '') + ' ft' : ''}
                                        </Text>
                                    </View>
                                    <View style={styles.dimLabelTopLine} />
                                    <View style={styles.sideViewRow}>
                                        <Image source={infoVehicle.image} style={styles.modalVehicleImgSide} resizeMode="contain" />
                                        <View style={styles.dimLabelSide}>
                                            <View style={styles.dimLabelSideLine} />
                                            <Text style={styles.dimValueSide}>
                                                {infoVehicle.dimensions ? infoVehicle.dimensions.split('x')[2]?.replace(/[^0-9.]/g, '') + ' ft' : ''}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            </View>
                        </View>

                        <Text style={styles.modalVehicleName}>{infoVehicle.name}</Text>
                        <Text style={styles.modalVehicleSub}>
                            {infoVehicle.weight} · {infoVehicle.dimensions ? (
                                `${infoVehicle.dimensions.split('x')[0]?.replace(/[^0-9.]/g, '')}ft x ${infoVehicle.dimensions.split('x')[1]?.replace(/[^0-9.]/g, '')}ft x ${infoVehicle.dimensions.split('x')[2]?.replace(/[^0-9.]/g, '')}ft`
                            ) : 'N/A'}
                        </Text>

                        <TouchableOpacity
                            style={styles.modalDoneBtn}
                            onPress={() => infoBottomSheetRef.current?.close()}
                        >
                            <Text style={styles.modalDoneText}>Done</Text>
                        </TouchableOpacity>
                    </BottomSheetScrollView>
                )}
            </BottomSheet>

            <GoodsDetailSheet 
                visible={isGoodsSheetOpen} 
                onClose={() => setIsGoodsSheetOpen(false)} 
                onConfirm={() => router.push('/review-booking')} 
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#E8EAED' },
    mapFrame: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 0,
    },
    sheetBackground: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -6 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 16,
    },
    handleIndicator: {
        backgroundColor: '#D1D5DB',
        width: 40,
    },
    sheetInner: {
        flex: 1,
    },
    header: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 60 : 44,
        left: 16,
        right: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 10,
    },
    backBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1F2937',
        backgroundColor: 'rgba(255,255,255,0.95)',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        overflow: 'hidden',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
    },
    content: {
        paddingHorizontal: 16,
        paddingTop: 4,
        paddingBottom: 120,
    },
    sectionLabel: {
        fontSize: 11,
        fontWeight: '800',
        color: '#1F2937',
        letterSpacing: 1.5,
        marginBottom: 12,
        marginTop: 12,
        textTransform: 'uppercase',
    },
    categoryPillRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
        marginTop: 4,
    },
    categoryPill: {
        backgroundColor: Colors.primary,
        borderRadius: 20,
        paddingHorizontal: 14,
        paddingVertical: 5,
    },
    categoryPillText: {
        fontSize: 12,
        fontWeight: '800',
        color: '#fff',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    vehicleCountText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#9CA3AF',
    },
    infoSheetContent: {
        padding: 24,
        paddingTop: 16,
        paddingBottom: 40,
        alignItems: 'center',
    },

    /* Route Summary Card */
    routeCard: {
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        padding: 16,
        paddingBottom: 8,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    routePoints: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        paddingBottom: 14,
    },
    routeLineBox: {
        alignItems: 'center',
        paddingTop: 4,
        marginRight: 10,
    },
    verticalLine: {
        width: 1.5,
        height: 18,
        backgroundColor: '#E5E7EB',
        marginVertical: 3,
    },
    routeTextCol: {
        flex: 1,
    },
    routePointItem: {
    },
    routeUser: {
        fontSize: 14,
        color: '#111827',
        fontWeight: '700',
    },
    routeAddr: {
        fontSize: 12,
        color: '#6B7280',
        fontWeight: '500',
        marginTop: 2,
        lineHeight: 16,
    },
    swapBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardActions: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 8,
    },
    cardActionBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 8,
    },
    cardActionText: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.primary,
    },
    cardDivider: {
        width: 1,
        height: 20,
        backgroundColor: '#E5E7EB',
    },

    /* Vehicle Item */
    vehicleRowContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    infoIconBtn: {
        padding: 4,
        marginLeft: -4,
    },

    /* Vehicle Row */
    vehicleRow: {
        flexDirection: 'column',
        alignItems: 'stretch',
        paddingVertical: 14,
        paddingHorizontal: 14,
        borderRadius: 16,
        marginTop: 8,
        borderWidth: 2,
        borderColor: '#F3F4F6',
        backgroundColor: '#fff',
    },
    selectedRow: {
        borderColor: Colors.primary,
        backgroundColor: '#F8FAFF',
    },
    vehicleIconWrap: {
        width: 72,
        height: 60,
        borderRadius: 12,
        backgroundColor: '#F9FAFB',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    vehicleIconWrapSelected: {
        backgroundColor: '#EBF3FF',
    },
    vehicleImg: {
        width: 65,
        height: 55,
    },
    vehicleImgSelected: {
        width: 68,
        height: 58,
    },
    modalVehicleImg: {
        width: 120,
        height: 100,
    },
    vehicleInfo: { flex: 1 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    vehicleName: { fontSize: 16, fontWeight: '700', color: '#1F2937' },
    selectedText: { color: Colors.primary, fontWeight: '800' },
    vehicleSub: { fontSize: 13, color: '#6B7280', marginTop: 3, fontWeight: '500' },
    priceCol: { alignItems: 'flex-end' },
    originalPrice: { fontSize: 12, color: '#9CA3AF', textDecorationLine: 'line-through', marginBottom: 2 },
    vehiclePrice: { fontSize: 18, fontWeight: '800', color: '#1F2937' },
    selectedPrice: { color: Colors.primary },
    ecoBadge: {
        marginTop: 4,
        alignSelf: 'flex-end',
    },

    /* Dimension badges on selected vehicle */
    dimensionBadgesRow: {
        flexDirection: 'row',
        gap: 6,
        marginBottom: 8,
        paddingLeft: 4,
    },
    dimensionBadge: {
        backgroundColor: '#EBF3FF',
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 3,
    },
    dimensionBadgeText: {
        fontSize: 11,
        fontWeight: '800',
        color: Colors.primary,
    },

    /* Category Header */
    categorySection: { marginTop: 4 },
    categoryHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },

    /* Modal / Info Sheet Styles */
    diagramBox: {
        width: '100%',
        backgroundColor: '#EFF6FF',
        borderRadius: 20,
        padding: 24,
        paddingTop: 16,
        marginBottom: 24,
    },
    diagramViews: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'flex-end',
        gap: 16,
    },
    diagramViewCol: {
        alignItems: 'center',
        flex: 1,
    },
    dimLabelTop: {
        backgroundColor: '#fff',
        borderRadius: 6,
        paddingHorizontal: 10,
        paddingVertical: 4,
        marginBottom: 4,
        borderWidth: 1,
        borderColor: '#BFDBFE',
    },
    dimValue: {
        fontSize: 14,
        fontWeight: '900',
        color: Colors.primary,
    },
    dimLabelTopLine: {
        width: 1.5,
        height: 8,
        backgroundColor: '#93C5FD',
        marginBottom: 4,
    },
    modalVehicleImgFront: {
        width: 90,
        height: 80,
    },
    modalVehicleImgSide: {
        width: 110,
        height: 80,
    },
    sideViewRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dimLabelSide: {
        alignItems: 'center',
        marginLeft: 4,
    },
    dimLabelSideLine: {
        height: 40,
        width: 1.5,
        backgroundColor: '#93C5FD',
        marginBottom: 4,
    },
    dimValueSide: {
        fontSize: 13,
        fontWeight: '900',
        color: Colors.primary,
    },
    modalVehicleName: {
        fontSize: 28,
        fontWeight: '900',
        color: '#1F2937',
        marginBottom: 4,
    },
    modalVehicleSub: {
        fontSize: 16,
        color: '#6B7280',
        fontWeight: '600',
        marginBottom: 30,
    },
    modalDoneBtn: {
        width: '100%',
        backgroundColor: Colors.primary,
        height: 56,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalDoneText: {
        color: Colors.accent,
        fontSize: 18,
        fontWeight: '800',
    },

    /* Route Info Pills */
    routeInfoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 8,
    },
    routeInfoPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#EBF3FF',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderWidth: 1,
        borderColor: 'rgba(2,94,229,0.12)',
    },
    routeInfoPillText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#025EE5',
    },
    routeInfoLoading: {
        fontSize: 12,
        color: '#9CA3AF',
        fontWeight: '500',
    },

    /* Footer Styles */
    footer: {
        position: 'absolute',
        bottom: 0,
        width: '100%',
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: Platform.OS === 'ios' ? 34 : 16,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        zIndex: 1,
    },
    actionRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
    bookNowCompleteBtn: {
        flex: 1,
        backgroundColor: Colors.primary,
        borderRadius: 16,
        height: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
    },
    btnMainText: { color: Colors.accent, fontSize: 17, fontWeight: '800' },
});
