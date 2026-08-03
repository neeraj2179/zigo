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
    Switch,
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
    const [bookingMode, setBookingMode] = useState<'NOW' | 'LATER' | 'POOL'>('NOW');
    const [isInfoSheetOpen, setIsInfoSheetOpen] = useState(false);
    const [isGoodsSheetOpen, setIsGoodsSheetOpen] = useState(false);

    const [distance, setDistance] = useState<number | null>(null);
    const [duration, setDuration] = useState<number | null>(null);

    const bottomSheetRef = useRef<BottomSheet>(null);
    const infoBottomSheetRef = useRef<BottomSheet>(null);
    const scrollViewRef = useRef<any>(null); // Ref for scrolling to top
    const snapPoints = useMemo(() => {
        return [SCREEN_HEIGHT * 0.8, SCREEN_HEIGHT];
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
                initial[key] = idx === 0; // Expand only the first
            });
            setExpandedCategories(initial);
        }
    }, [categoryKeys.join(',')]);

    // Snapshot the selectedCategoryId at the time this screen mounts.
    // Using a ref prevents the quote useEffect from re-firing if the store
    // value changes during the screen's lifecycle (which caused the 4-vehicle bug).
    const categoryIdAtMount = useRef(selectedCategoryId).current;

    // Filter vehicles: booking mode + the category selected on home screen
    const displayedVehicles = useMemo(() => {
        let vList = vehiclesData;

        // Filter to the chosen category (client-side guarantee, even if API ignores categoryId)
        if (categoryIdAtMount) {
            vList = vList.filter(v => v.categoryId === categoryIdAtMount);
        }

        if (bookingMode === 'POOL') {
            vList = vList.filter(v => v.category !== 'Trucks');
        } else if (bookingMode === 'LATER') {
            vList = vList.map(v => ({ ...v, time: 'Scheduled', price: `₹${parseInt(v.price.replace('₹', '')) + 50}` }));
        }
        return vList;
    }, [bookingMode, vehiclesData, categoryIdAtMount]);

    const selectedVehicle = vehiclesData.find(v => v.id === selectedId) || vehiclesData[0] || null;

    // Categories are already filtered via selectedCategoryId passed to the quote API
    // (set in the booking store when user taps a category card on the home screen)

    // Fetch quote once on mount (with the snapshotted categoryId)
    useEffect(() => {
        const fetchQuote = async () => {
            const pickupLoc = pickups[0]?.location;
            const dropLocs = drops.map(d => d.location).filter(Boolean);
            // Use the category chosen on the home screen (from store)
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
                        // Store distance + duration from OLA maps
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
                            // Use real road duration from OLA maps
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
    }, [clusterId, pickups, drops]); // NOT depending on selectedCategoryId — use the mount-time snapshot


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
        // Store the selected vehicle in the booking store
        setSelectedVehicle(selectedVehicle);
        // Navigate to Review Booking
        router.push('/review-booking');
    };

    const handleSheetChange = useCallback((index: number) => {
        setSheetIndex(index);
        if (index === 0) setCurrentCoverage(0.80);
        if (index === 1) setCurrentCoverage(1.0);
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
                    <View style={styles.vehicleRowContent}>
                        <View style={styles.vehicleIconWrap}>
                            <Image source={item.image} style={styles.vehicleImg} resizeMode="contain" />
                        </View>
                        <View style={styles.vehicleInfo}>
                            <View style={styles.nameRow}>
                                <Text style={[styles.vehicleName, isSelected && styles.selectedText]}>{item.name}</Text>
                                <TouchableOpacity onPress={() => showVehicleInfo(item)} style={styles.infoIconBtn}>
                                    <Ionicons name="information-circle-outline" size={18} color="#9CA3AF" />
                                </TouchableOpacity>
                            </View>
                            <Text style={styles.vehicleSub}>
                                {item.weight} • {item.time}
                            </Text>
                        </View>
                        <View style={styles.priceCol}>
                            {item.originalPrice && (
                                <Text style={styles.originalPrice}>{item.originalPrice}</Text>
                            )}
                            <Text style={[styles.vehiclePrice, isSelected && styles.selectedPrice]}>{item.price}</Text>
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
                {sheetIndex < 2 && (
                    <TouchableOpacity
                        onPress={() => router.back()}
                        style={styles.backBtn}
                    >
                        <Ionicons name="arrow-back" size={24} color="#111" />
                    </TouchableOpacity>
                )}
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
                        style={{ flex: 1, minHeight: SCREEN_HEIGHT * 0.8 }}
                    >
                        <Animated.View
                            key="vehicle-step"
                            entering={SlideInLeft.duration(300)}
                            exiting={SlideOutLeft.duration(200)}
                        >
                            {sheetIndex === 2 && (
                                <View style={styles.sheetTopHeader}>
                                    <TouchableOpacity onPress={() => router.back()} style={styles.sheetBackBtn}>
                                        <Ionicons name="arrow-back" size={24} color="#111" />
                                    </TouchableOpacity>
                                    <Text style={styles.sheetHeaderText}>Select Vehicle</Text>
                                </View>
                            )}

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

                            {/* 
                              * When a specific category is pre-selected (user tapped e.g. "2 Wheeler"
                              * on home screen), show all vehicles in a flat list with a category header.
                              * When no category is selected, show grouped collapsible sections.
                              */}
                            {displayedVehicles.length > 0 && (
                                categoryIdAtMount ? (
                                    // ── SINGLE CATEGORY: flat list ────────────────────────────
                                    <>
                                        {/* Category pill header */}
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
                                    // ── ALL CATEGORIES: grouped collapsible sections ──────────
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


            {/* Fixed Footer */}
            <View style={styles.footer}>
                {/* Booking Mode Tabs */}
                <View style={styles.tabsRow}>
                    <TouchableOpacity
                        style={[styles.tabBtn, bookingMode === 'NOW' && styles.tabBtnActive]}
                        onPress={() => setBookingMode('NOW')}
                    >
                        <Ionicons name="time" size={16} color={bookingMode === 'NOW' ? '#fff' : '#6B7280'} />
                        <Text style={[styles.tabText, bookingMode === 'NOW' && styles.tabTextActive]}>Book Now</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.tabBtn, bookingMode === 'LATER' && styles.tabBtnActive]}
                        onPress={() => setBookingMode('LATER')}
                    >
                        <Ionicons name="calendar" size={16} color={bookingMode === 'LATER' ? '#fff' : '#6B7280'} />
                        <Text style={[styles.tabText, bookingMode === 'LATER' && styles.tabTextActive]}>Book Later</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.tabBtn, bookingMode === 'POOL' && styles.tabBtnActive]}
                        onPress={() => setBookingMode('POOL')}
                    >
                        <Ionicons name="people" size={16} color={bookingMode === 'POOL' ? '#fff' : '#6B7280'} />
                        <Text style={[styles.tabText, bookingMode === 'POOL' && styles.tabTextActive]}>Pooling</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.actionRow}>
                    {selectedVehicle && (
                        <Animated.View
                            entering={FadeIn.duration(300)}
                            exiting={FadeOut.duration(200)}
                            style={{ flex: 1 }}
                        >
                            <TouchableOpacity style={styles.bookNowCompleteBtn} onPress={handleProceedToGoods}>
                                <Text style={styles.btnMainText}>Proceed With {selectedVehicle.name}</Text>
                                <Ionicons name="arrow-forward" size={18} color="#fff" />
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
                        {/* Vehicle Diagram */}
                        <View style={styles.modalHeader}>
                            <View style={styles.diagramHeaderContainer}>
                                <Text style={styles.diagramLabel}>{infoVehicle.dimensions || 'N/A'}</Text>
                                <View style={styles.diagramLine} />
                            </View>
                        </View>

                        <View style={styles.diagramBox}>
                            <View style={styles.diagramMain}>
                                <View style={styles.diagramSide}>
                                    <View style={styles.diaTopLabel}><Text style={styles.diaText}>{infoVehicle.capacity || 'N/A'}</Text></View>
                                    <View style={styles.diaVehicleBox}>
                                        <Image source={infoVehicle.image} style={styles.modalVehicleImg} resizeMode="contain" />
                                    </View>
                                </View>
                                <View style={styles.diagramRight}>
                                    <Text style={styles.diaText}>{infoVehicle.weight || 'N/A'}</Text>
                                </View>
                            </View>
                        </View>

                        <Text style={styles.modalVehicleName}>{infoVehicle.name}</Text>
                        <Text style={styles.modalVehicleSub}>{infoVehicle.capacity} • {infoVehicle.dimensions}</Text>

                        {/* ── Fare Breakdown ─────────────────── */}
                        {(infoVehicle as any).lines && (infoVehicle as any).lines.length > 0 && (
                            <View style={styles.fareBreakdownCard}>
                                <Text style={styles.fareBreakdownTitle}>Fare Breakdown</Text>
                                {((infoVehicle as any).lines as Array<{ type: string; label: string; amount: number }>).map((line, idx) => (
                                    <View key={`${line.type}-${idx}`} style={styles.fareRow}>
                                        <View style={styles.fareRowLeft}>
                                            <View style={[
                                                styles.fareTypeDot,
                                                { backgroundColor: getFareLineColor(line.type) }
                                            ]} />
                                            <Text style={styles.fareLineLabel}>{line.label}</Text>
                                        </View>
                                        <Text style={[
                                            styles.fareLineAmount,
                                            line.amount < 0 && styles.fareLineNegative
                                        ]}>
                                            {line.amount < 0 ? `-₹${Math.abs(line.amount)}` : `₹${line.amount}`}
                                        </Text>
                                    </View>
                                ))}
                                <View style={styles.fareDivider} />
                                {/* Tax */}
                                {(infoVehicle as any).taxAmount > 0 && (
                                    <View style={styles.fareRow}>
                                        <View style={styles.fareRowLeft}>
                                            <View style={[styles.fareTypeDot, { backgroundColor: '#9CA3AF' }]} />
                                            <Text style={styles.fareLineLabel}>
                                                Tax {(infoVehicle as any).taxMode ? `(${(infoVehicle as any).taxMode})` : ''}
                                            </Text>
                                        </View>
                                        <Text style={styles.fareLineAmount}>₹{Math.round((infoVehicle as any).taxAmount)}</Text>
                                    </View>
                                )}
                                {/* Grand Total */}
                                <View style={[styles.fareRow, styles.fareTotalRow]}>
                                    <Text style={styles.fareTotalLabel}>Total Estimate</Text>
                                    <Text style={styles.fareTotalAmount}>{infoVehicle.price}</Text>
                                </View>
                            </View>
                        )}

                        <TouchableOpacity
                            style={styles.modalDoneBtn}
                            onPress={() => infoBottomSheetRef.current?.close()}
                        >
                            <Text style={styles.modalDoneText}>Select This Vehicle</Text>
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
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 20,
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
        top: Platform.OS === 'ios' ? 60 : 48,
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
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1F2937',
        backgroundColor: 'rgba(255,255,255,0.95)',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        overflow: 'hidden',
        elevation: 2,
    },
    sheetTopHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        backgroundColor: '#fff',
    },
    sheetBackBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    sheetHeaderText: {
        fontSize: 20,
        fontWeight: '800',
        color: '#111',
    },
    content: {
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 120, // Add padding to clear the absolute footer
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
    // Shown when a specific category was pre-selected on the home screen
    categoryPillRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
        marginTop: 8,
    },
    categoryPill: {
        backgroundColor: '#025EE5',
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
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 16,
        paddingBottom: 8,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    routePoints: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        paddingBottom: 16,
    },
    routeLineBox: {
        alignItems: 'center',
        paddingTop: 6,
        marginRight: 10,
    },
    verticalLine: {
        width: 1.5,
        height: 20,
        backgroundColor: '#E5E7EB',
        marginVertical: 4,
    },
    routeTextCol: {
        flex: 1,
    },
    routePointItem: {
    },
    routeUser: {
        fontSize: 13,
        color: '#9CA3AF',
        fontWeight: '500',
    },
    routeAddr: {
        fontSize: 15,
        color: '#1F2937',
        fontWeight: '600',
        marginTop: 2,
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

    /* Vehicle List Header */
    vehicleListHeader: {
        alignItems: 'center',
        paddingVertical: 10,
        marginBottom: 4,
    },
    listHandle: {
        width: 40,
        height: 4,
        backgroundColor: '#E5E7EB',
        borderRadius: 2,
    },

    /* Vehicle Item Updates */
    vehicleRowContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    infoIconBtn: {
        padding: 4,
        marginLeft: -4,
    },
    selectedExpansion: {
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: 'rgba(59, 130, 246, 0.1)',
        alignItems: 'center',
    },
    miniDiagramBox: {
        alignItems: 'center',
    },
    miniDiagramHeader: {
        flexDirection: 'row',
        gap: 20,
        marginBottom: 4,
    },
    miniDiagramMain: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    miniDiagramImgBox: {
        backgroundColor: '#fff',
        padding: 10,
        borderRadius: 12,
        elevation: 1,
    },
    diagramLabelSmall: {
        fontSize: 10,
        fontWeight: '800',
        color: Colors.primary,
    },
    diagramLabelSmallRotated: {
        fontSize: 10,
        fontWeight: '800',
        color: Colors.primary,
        transform: [{ rotate: '-90deg' }],
    },

    /* Modal Styles */
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        width: '100%',
        backgroundColor: '#fff',
        borderRadius: 32,
        padding: 24,
        paddingTop: 16,
        alignItems: 'center',
    },
    modalHeader: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    diagramHeaderContainer: {
        flex: 1,
        alignItems: 'center',
    },
    diagramLabel: {
        fontSize: 16,
        fontWeight: '900',
        color: '#1F2937',
        marginBottom: 4,
    },
    diagramLine: {
        width: '40%',
        height: 3,
        backgroundColor: Colors.primary,
        borderRadius: 2,
    },
    modalClose: {
        position: 'absolute',
        right: 0,
        top: 0,
    },
    diagramBox: {
        width: '100%',
        backgroundColor: '#EFF6FF',
        borderRadius: 20,
        padding: 30,
        marginBottom: 24,
    },
    diagramMain: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
    },
    diagramSide: {
        alignItems: 'center',
    },
    diaTopLabel: {
        marginBottom: 8,
    },
    diagramRight: {
        height: 80,
        justifyContent: 'center',
        borderLeftWidth: 1.5,
        borderLeftColor: '#BFDBFE',
        paddingLeft: 10,
    },
    diaText: {
        fontSize: 14,
        fontWeight: '900',
        color: '#1F2937',
    },
    diaVehicleBox: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 12,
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
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalDoneText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '900',
    },


    /* Step 1: Vehicle Row */
    vehicleRow: {
        flexDirection: 'column',
        alignItems: 'stretch',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 14,
        marginTop: 6,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
        backgroundColor: '#fff',
    },
    selectedRow: {
        borderColor: Colors.primary,
        backgroundColor: '#f6f9ff',
    },
    vehicleIconWrap: {
        width: 70,
        height: 60,
        borderRadius: 12,
        backgroundColor: '#F9FAFB',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    vehicleImg: {
        width: 65,
        height: 55,
    },
    modalVehicleImg: {
        width: 120,
        height: 100,
    },
    vehicleInfo: { flex: 1 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    vehicleName: { fontSize: 15, fontWeight: '700', color: '#1F2937' },
    selectedText: { color: Colors.primary },
    vehicleSub: { fontSize: 12, color: '#6B7280', marginTop: 2 },
    priceCol: { alignItems: 'flex-end' },
    originalPrice: { fontSize: 11, color: '#9CA3AF', textDecorationLine: 'line-through', marginBottom: 2 },
    priceWithIcon: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    vehiclePrice: { fontSize: 17, fontWeight: '800', color: '#1F2937' },
    selectedPrice: { color: Colors.primary },
    newBadge: { backgroundColor: Colors.primary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    newBadgeText: { color: '#fff', fontSize: 8, fontWeight: '900' },

    /* Featured Recommended */
    featuredCard: {
        backgroundColor: '#F9FAFB',
        borderRadius: 20,
        padding: 18,
        marginBottom: 8,
        borderWidth: 2,
        borderColor: '#F3F4F6',
    },
    selectedFeatured: {
        borderColor: Colors.primary,
        backgroundColor: '#EBF3FF',
    },
    featuredBody: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    featuredInfo: { flex: 1 },
    featuredName: { fontSize: 20, fontWeight: '900', color: '#1F2937' },
    featuredSub: { fontSize: 13, color: '#6B7280', marginTop: 4 },
    featuredVisual: { alignItems: 'center', gap: 8 },
    featuredIconBox: {
        width: 72,
        height: 56,
        backgroundColor: '#fff',
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 2,
    },
    featuredPrice: { fontSize: 18, fontWeight: '900', color: '#1F2937' },

    /* Step 2: Review View */
    reviewHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    reviewVehicleInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    vehiclePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#EBF3FF',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#BBF7D0',
    },
    vehiclePillText: {
        fontSize: 13,
        fontWeight: '700',
        color: Colors.primary,
    },
    reviewPriceText: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1F2937',
    },
    changeVehicleBtn: {
        paddingVertical: 4,
    },
    changeVehicleText: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.primary,
        textDecorationLine: 'underline',
    },
    reviewMainTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: '#111827',
        marginBottom: 4,
    },
    reviewSubtitle: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 20,
        lineHeight: 20,
    },
    fullCustomizeBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 14,
        borderRadius: 16,
        marginTop: 10,
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    fullCustomizeText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#4B5563',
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

    /* Share Space */
    shareSpaceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        marginBottom: 12,
    },
    shareInfo: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    shareIconWrap: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#EBF3FF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    shareTextWrap: { flex: 1 },
    shareTitle: { fontSize: 14, fontWeight: '700', color: '#1F2937' },
    shareSub: { fontSize: 11, color: '#6B7280', marginTop: 1 },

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
        zIndex: 1, // Lower zIndex to allow info sheet overlay
    },
    tabsRow: {
        flexDirection: 'row',
        backgroundColor: '#F3F4F6',
        borderRadius: 12,
        padding: 4,
        marginBottom: 12,
    },
    tabBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        gap: 6,
        borderRadius: 10,
    },
    tabBtnActive: {
        backgroundColor: Colors.primary,
    },
    tabText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#6B7280',
    },
    tabTextActive: {
        color: '#fff',
    },
    actionRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
    unselectedFooterInfo: { flex: 1 },
    unselectedTitle: { fontSize: 14, fontWeight: '700', color: '#1F2937' },
    unselectedSub: { fontSize: 11, color: '#6B7280', marginTop: 1 },
    primaryActionBtn: {
        backgroundColor: Colors.primary,
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    primaryActionText: { color: Colors.accent, fontSize: 14, fontWeight: '700' },
    bookNowCompleteBtn: {
        flex: 1,
        backgroundColor: Colors.primary,
        borderRadius: 18,
        height: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
    },
    btnPriceBox: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
    },
    btnPriceText: { color: Colors.accent, fontSize: 15, fontWeight: '800' },
    btnMainText: { color: Colors.accent, fontSize: 17, fontWeight: '900' },

    /* Fare Breakdown Card */
    fareBreakdownCard: {
        width: '100%',
        backgroundColor: '#F9FAFB',
        borderRadius: 20,
        padding: 18,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    fareBreakdownTitle: {
        fontSize: 13,
        fontWeight: '900',
        color: '#374151',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        marginBottom: 14,
    },
    fareRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 6,
    },
    fareRowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flex: 1,
    },
    fareTypeDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    fareLineLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#4B5563',
        flex: 1,
    },
    fareLineAmount: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1F2937',
    },
    fareLineNegative: {
        color: '#10B981',
    },
    fareDivider: {
        height: 1,
        backgroundColor: '#E5E7EB',
        marginVertical: 8,
    },
    fareTotalRow: {
        marginTop: 4,
        paddingTop: 8,
        borderTopWidth: 1.5,
        borderTopColor: '#E5E7EB',
    },
    fareTotalLabel: {
        fontSize: 14,
        fontWeight: '800',
        color: '#111827',
    },
    fareTotalAmount: {
        fontSize: 18,
        fontWeight: '900',
        color: '#025EE5',
    },

    /* Route Info Pills */
    routeInfoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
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
});
