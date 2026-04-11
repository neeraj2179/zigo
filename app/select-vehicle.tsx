import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Alert,
    Dimensions,
    Platform,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
    BackHandler,
} from 'react-native';
import Animated, {
    FadeOut,
    Layout,
    SlideInRight,
    SlideInLeft,
    SlideOutRight,
    SlideOutLeft,
} from 'react-native-reanimated';
import BottomSheet, { BottomSheetView, BottomSheetScrollView } from '@gorhom/bottom-sheet';

import { Colors } from '../src/constants/Colors';
import { useBookingStore } from '../src/store/useBookingStore';
import RoutePreviewMap from '../src/components/RoutePreviewMap';
import DefaultGoodsSummary from '../src/components/DefaultGoodsSummary';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const VEHICLES = [
    { id: '5', category: 'Recommended', name: 'Tata Ace', weight: '750 Kg', time: '9 mins', price: '₹165', icon: 'car-outline' as const, isRecommended: true },
    { id: '2', category: '2 Wheeler', name: 'Scooter', weight: '20 Kg', time: '14 mins', price: '₹417', originalPrice: '₹443', isNew: true, icon: 'bicycle' as const },
    { id: '8', category: '2 Wheeler', name: 'ZYPP', weight: '20 kg', time: '14 mins', price: '₹417', originalPrice: '₹443', icon: 'bicycle' as const },
    { id: '1', category: '2 Wheeler', name: 'Bike', weight: '20 kg', time: '10 mins', price: '₹520', icon: 'bicycle' as const },
    { id: '3', category: '3 Wheeler', name: 'Mini 3W', weight: '90 Kg', time: '17 mins', price: '₹645', icon: 'car' as const },
    { id: '4', category: '3 Wheeler', name: 'E Loader', weight: '310 Kg', time: '15 mins', price: '₹1086', icon: 'car-outline' as const },
    { id: '9', category: '3 Wheeler', name: 'Auto 3W', weight: '500 Kg', time: '10 mins', price: '₹1415', icon: 'car' as const },
    { id: '6', category: 'Trucks', name: '10ft Truck', weight: '1700 Kg', time: '66 mins', price: '₹1139', icon: 'car-outline' as const },
];

type CategoryKey = '2 Wheeler' | '3 Wheeler' | 'Trucks';
type FlowStep = 'VEHICLE' | 'GOODS_REVIEW';

export default function SelectVehicleScreen() {
    const router = useRouter();
    const { t } = useTranslation();
    const { pickups, drops, setSelectedVehicle, setGoods, isSharedRoute, setIsSharedRoute } = useBookingStore();
    
    // Step state
    const [currentStep, setCurrentStep] = useState<FlowStep>('VEHICLE');
    const [selectedId, setSelectedId] = useState('5');
    const [currentCoverage, setCurrentCoverage] = useState(0.45);

    const bottomSheetRef = useRef<BottomSheet>(null);
    const scrollViewRef = useRef<any>(null); // Ref for scrolling to top
    const snapPoints = useMemo(() => ['55%', '90%'], []);

    // Collapsible category state
    const [expandedCategories, setExpandedCategories] = useState<Record<CategoryKey, boolean>>({
        '2 Wheeler': true,
        '3 Wheeler': false,
        'Trucks': false,
    });

    const selectedVehicle = VEHICLES.find(v => v.id === selectedId) || VEHICLES[0];

    // Handle Hardware Back Button
    useEffect(() => {
        const backAction = () => {
            if (currentStep === 'GOODS_REVIEW') {
                handleBackToVehicles();
                return true;
            }
            return false;
        };

        const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
        return () => backHandler.remove();
    }, [currentStep]);

    const toggleCategory = useCallback((category: CategoryKey) => {
        setExpandedCategories(prev => ({
            ...prev,
            [category]: !prev[category],
        }));
    }, []);

    const handleBackToVehicles = () => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: false });
        setCurrentStep('VEHICLE');
    };

    const handleSelectVehicle = (id: string) => {
        setSelectedId(id);
        // Instant scroll to top to avoid seeing the jump during animation
        scrollViewRef.current?.scrollTo({ y: 0, animated: false });
        setCurrentStep('GOODS_REVIEW');
        // Expand sheet to show the details clearly
        bottomSheetRef.current?.snapToIndex(1);
    };

    const handleFinalBooking = () => {
        // 1. Set values in store
        setSelectedVehicle(selectedVehicle);
        const defaultGoods = [{
            categoryId: '1',
            packageType: 'Box/Carton',
            quantity: '1',
            value: '< ₹5000',
            weight: selectedVehicle.weight || '20 kg'
        }];
        setGoods(defaultGoods);

        // 2. Go to Review
        router.push('/review-booking');
    };

    const handleSheetChange = useCallback((index: number) => {
        if (index === 0) setCurrentCoverage(0.45);
        if (index === 1) setCurrentCoverage(0.1);
    }, []);

    const renderVehicleItem = (item: typeof VEHICLES[0]) => {
        const isSelected = selectedId === item.id;
        return (
            <Animated.View
                key={item.id}
                layout={Layout.springify().damping(20).stiffness(150)}
            >
                <TouchableOpacity
                    style={[styles.vehicleRow, isSelected && styles.selectedRow]}
                    onPress={() => handleSelectVehicle(item.id)}
                    activeOpacity={0.7}
                >
                    <View style={styles.vehicleIconWrap}>
                        <Ionicons name={item.icon} size={24} color={isSelected ? Colors.primary : "#374151"} />
                    </View>
                    <View style={styles.vehicleInfo}>
                        <View style={styles.nameRow}>
                            <Text style={[styles.vehicleName, isSelected && styles.selectedText]}>{item.name}</Text>
                            {item.isNew && (
                                <View style={styles.newBadge}>
                                    <Text style={styles.newBadgeText}>NEW</Text>
                                </View>
                            )}
                        </View>
                        <Text style={styles.vehicleSub}>
                            {item.weight} • {item.time}
                        </Text>
                    </View>
                    <View style={styles.priceCol}>
                        {item.originalPrice && (
                            <Text style={styles.originalPrice}>{item.originalPrice}</Text>
                        )}
                        <View style={styles.priceWithIcon}>
                            <Text style={[styles.vehiclePrice, isSelected && styles.selectedPrice]}>{item.price}</Text>
                            <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
                        </View>
                    </View>
                </TouchableOpacity>
            </Animated.View>
        );
    };

    const renderCategorySection = (category: CategoryKey) => {
        const isExpanded = expandedCategories[category];
        const vehicles = VEHICLES.filter(v => v.category === category);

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
                />
            </View>

            {/* 2. Floating Header */}
            <View style={styles.header} pointerEvents="box-none">
                <TouchableOpacity 
                    onPress={() => currentStep === 'GOODS_REVIEW' ? handleBackToVehicles() : router.back()} 
                    style={styles.backBtn}
                >
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>
                    {currentStep === 'VEHICLE' ? t('selectVehicle') : 'Confirm Goods'}
                </Text>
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
                        style={{ flex: 1 }}
                    >
                        {currentStep === 'VEHICLE' ? (
                            <Animated.View 
                                key="vehicle-step" 
                                entering={SlideInLeft.duration(300)} 
                                exiting={SlideOutLeft.duration(200)}
                            >
                                <Text style={[styles.sectionLabel, { marginTop: 0 }]}>{t('recommended')}</Text>
                                
                                <TouchableOpacity
                                    style={[styles.featuredCard, selectedId === '5' && styles.selectedFeatured]}
                                    onPress={() => handleSelectVehicle('5')}
                                    activeOpacity={0.9}
                                >
                                    <View style={styles.featuredBody}>
                                        <View style={styles.featuredInfo}>
                                            <View style={styles.nameRow}>
                                                <Text style={styles.featuredName}>Tata Ace</Text>
                                                <Ionicons name="information-circle-outline" size={18} color="#9CA3AF" />
                                            </View>
                                            <Text style={styles.featuredSub}>750 Kg • 9 mins</Text>
                                        </View>
                                        <View style={styles.featuredVisual}>
                                            <View style={styles.featuredIconBox}>
                                                <Ionicons name="car-outline" size={40} color={selectedId === '5' ? Colors.primary : "#374151"} />
                                            </View>
                                            <Text style={styles.featuredPrice}>₹165</Text>
                                        </View>
                                    </View>
                                </TouchableOpacity>

                                {renderCategorySection('2 Wheeler')}
                                {renderCategorySection('3 Wheeler')}
                                {renderCategorySection('Trucks')}

                                <View style={styles.shareSpaceRow}>
                                    <View style={styles.shareInfo}>
                                        <View style={styles.shareIconWrap}>
                                            <Ionicons name="people" size={22} color={Colors.primary} />
                                        </View>
                                        <View style={styles.shareTextWrap}>
                                            <Text style={styles.shareTitle}>Share Space & Save</Text>
                                            <Text style={styles.shareSub}>Share your remaining vehicle space...</Text>
                                        </View>
                                    </View>
                                    <Switch
                                        value={isSharedRoute}
                                        onValueChange={setIsSharedRoute}
                                        trackColor={{ false: '#E5E7EB', true: Colors.primary }}
                                        thumbColor="#fff"
                                    />
                                </View>
                            </Animated.View>
                        ) : (
                            <Animated.View 
                                key="goods-step" 
                                entering={SlideInRight.duration(300)} 
                                exiting={SlideOutRight.duration(200)}
                            >
                                <View style={styles.reviewHeader}>
                                    <View style={styles.reviewVehicleInfo}>
                                        <View style={styles.vehiclePill}>
                                            <Ionicons name={selectedVehicle.icon} size={14} color={Colors.primary} />
                                            <Text style={styles.vehiclePillText}>{selectedVehicle.name}</Text>
                                        </View>
                                        <Text style={styles.reviewPriceText}>{selectedVehicle.price}</Text>
                                    </View>
                                    <TouchableOpacity onPress={handleBackToVehicles} style={styles.changeVehicleBtn}>
                                        <Text style={styles.changeVehicleText}>Change Vehicle</Text>
                                    </TouchableOpacity>
                                </View>

                                <Text style={styles.reviewMainTitle}>Review Goods Details</Text>
                                <Text style={styles.reviewSubtitle}>
                                    We've pre-filled the default goods for your selected {selectedVehicle.name}.
                                </Text>

                                <DefaultGoodsSummary 
                                    vehicleName={selectedVehicle.name} 
                                    onToggleRestricted={() => {}} 
                                />

                                <TouchableOpacity 
                                    style={styles.directContinueBtn}
                                    onPress={handleFinalBooking}
                                >
                                    <Text style={styles.directContinueText}>Confirm & Continue with Defaults</Text>
                                    <Ionicons name="arrow-forward" size={18} color="#fff" />
                                </TouchableOpacity>

                                <TouchableOpacity 
                                    style={styles.fullCustomizeBtn}
                                    onPress={() => router.push('/goods')}
                                >
                                    <Ionicons name="options-outline" size={18} color="#6B7280" />
                                    <Text style={styles.fullCustomizeText}>Customize Categories, Quantities & More</Text>
                                </TouchableOpacity>
                            </Animated.View>
                        )}
                    </Animated.View>
                </BottomSheetScrollView>

                {/* Fixed Footer */}
                <View style={styles.footer}>
                    <View style={styles.actionRow}>
                        {currentStep === 'VEHICLE' ? (
                            <Animated.View 
                                entering={SlideInRight} 
                                exiting={FadeOut} 
                                style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
                            >
                                <View style={styles.unselectedFooterInfo}>
                                    <Text style={styles.unselectedTitle}>{selectedVehicle.name} Selected</Text>
                                    <Text style={styles.unselectedSub}>Tap to confirm & review goods</Text>
                                </View>
                                <TouchableOpacity style={styles.primaryActionBtn} onPress={() => handleSelectVehicle(selectedId)}>
                                    <Text style={styles.primaryActionText}>Continue</Text>
                                    <Ionicons name="arrow-forward" size={18} color="#fff" />
                                </TouchableOpacity>
                            </Animated.View>
                        ) : (
                            <Animated.View 
                                entering={SlideInRight} 
                                exiting={FadeOut} 
                                style={{ flex: 1 }}
                            >
                                <TouchableOpacity style={styles.bookNowCompleteBtn} onPress={handleFinalBooking}>
                                    <View style={styles.btnPriceBox}>
                                        <Text style={styles.btnPriceText}>{selectedVehicle.price}</Text>
                                    </View>
                                    <Text style={styles.btnMainText}>Continue</Text>
                                    <Ionicons name="arrow-forward" size={18} color="#fff" />
                                </TouchableOpacity>
                            </Animated.View>
                        )}
                    </View>
                </View>
            </BottomSheet>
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
        fontSize: 17,
        fontWeight: '700',
        color: '#1F2937',
        backgroundColor: 'rgba(255,255,255,0.95)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        overflow: 'hidden',
        elevation: 2,
    },
    content: {
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 20,
    },
    sectionLabel: {
        fontSize: 11,
        fontWeight: '800',
        color: '#9CA3AF',
        letterSpacing: 1.5,
        marginBottom: 12,
        marginTop: 12,
        textTransform: 'uppercase',
    },

    /* Step 1: Vehicle Row */
    vehicleRow: {
        flexDirection: 'row',
        alignItems: 'center',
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
        backgroundColor: '#F0FDF4',
    },
    vehicleIconWrap: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#F9FAFB',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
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
        backgroundColor: '#F0FDF4',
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
        backgroundColor: '#F0FDF4',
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
    directContinueBtn: {
        backgroundColor: Colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingVertical: 16,
        borderRadius: 16,
        marginTop: 10,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    directContinueText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '800',
    },
    fullCustomizeBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 14,
        borderRadius: 16,
        marginTop: 12,
        marginBottom: 80, // Space for footer
    },
    fullCustomizeText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#6B7280',
        textDecorationLine: 'underline',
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
        padding: 16,
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        marginTop: 16,
        marginBottom: 20,
    },
    shareInfo: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    shareIconWrap: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#F0FDF4',
        alignItems: 'center',
        justifyContent: 'center',
    },
    shareTextWrap: { flex: 1 },
    shareTitle: { fontSize: 14, fontWeight: '700', color: '#1F2937' },
    shareSub: { fontSize: 11, color: '#6B7280', marginTop: 1 },

    /* Footer Styles */
    footer: {
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: Platform.OS === 'ios' ? 34 : 16,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    actionRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
    unselectedFooterInfo: { flex: 1 },
    unselectedTitle: { fontSize: 14, fontWeight: '700', color: '#1F2937' },
    unselectedSub: { fontSize: 11, color: '#6B7280', marginTop: 1 },
    primaryActionBtn: {
        backgroundColor: '#111827',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    primaryActionText: { color: '#fff', fontSize: 14, fontWeight: '700' },
    bookNowCompleteBtn: {
        flex: 1,
        backgroundColor: '#111827',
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
    btnPriceText: { color: '#fff', fontSize: 15, fontWeight: '800' },
    btnMainText: { color: '#fff', fontSize: 17, fontWeight: '900' },
});
