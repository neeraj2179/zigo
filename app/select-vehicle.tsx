import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Alert,
    Dimensions,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
    FadeInDown,
    Layout,
    runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { Colors } from '../src/constants/Colors';
import { useBookingStore } from '../src/store/useBookingStore';
import RoutePreviewMap, { RoutePreviewMapRef } from '../src/components/RoutePreviewMap';
import GoodsDetailSheet from '../src/components/GoodsDetailSheet';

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

export default function SelectVehicleScreen() {
    const router = useRouter();
    const { t } = useTranslation();
    const { pickups, drops, setGoods } = useBookingStore();
    const [selectedId, setSelectedId] = useState('5');
    const [isGoodsSheetVisible, setGoodsSheetVisible] = useState(false);
    const [isSharingEnabled, setSharingEnabled] = useState(false);
    const mapRef = useRef<RoutePreviewMapRef>(null);

    // Collapsible category state - 2 Wheeler open by default
    const [expandedCategories, setExpandedCategories] = useState<Record<CategoryKey, boolean>>({
        '2 Wheeler': true,
        '3 Wheeler': false,
        'Trucks': false,
    });

    const selectedVehicle = VEHICLES.find(v => v.id === selectedId) || VEHICLES[0];

    const getVehicleNameKey = (id: string) => {
        return id === '1' ? 'twoWheeler' : id === '2' ? 'scooter' : id === '3' ? 'mini3W' : id === '4' ? 'eLoader' : id === '5' ? 'tataAce' : id === '6' ? 'truck10ft' : 'truck14ft';
    };

    const toggleCategory = useCallback((category: CategoryKey) => {
        setExpandedCategories(prev => ({
            ...prev,
            [category]: !prev[category],
        }));
    }, []);

    const handleBookNow = () => {
        setGoodsSheetVisible(true);
    };

    const handleGoodsConfirm = (data: any) => {
        setGoods(data);
        setGoodsSheetVisible(false);
        Alert.alert(t('bookingProcessed'), t('bookingSuccessMessage'));
        router.replace('/home');
    };

    const renderFeaturedVehicle = (item: typeof VEHICLES[0]) => {
        const isSelected = selectedId === item.id;
        return (
            <TouchableOpacity
                key={item.id}
                style={[styles.featuredCard, isSelected && styles.selectedFeatured]}
                onPress={() => setSelectedId(item.id)}
                activeOpacity={0.9}
            >
                <View style={styles.featuredBody}>
                    <View style={styles.featuredInfo}>
                        <View style={styles.nameRow}>
                            <Text style={styles.featuredName}>{item.name}</Text>
                            <Ionicons name="information-circle-outline" size={18} color="#9CA3AF" />
                        </View>
                        <Text style={styles.featuredSub}>
                            {item.weight} • {item.time}
                        </Text>
                    </View>
                    <View style={styles.featuredVisual}>
                        <View style={styles.featuredIconBox}>
                            <Ionicons name={item.icon} size={40} color={Colors.primary} />
                        </View>
                        <Text style={styles.featuredPrice}>{item.price}</Text>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    const renderVehicleItem = (item: typeof VEHICLES[0]) => {
        const isSelected = selectedId === item.id;
        return (
            <Animated.View
                key={item.id}
                entering={FadeInDown.duration(200)}
                layout={Layout.springify()}
            >
                <TouchableOpacity
                    style={[styles.vehicleRow, isSelected && styles.selectedRow]}
                    onPress={() => setSelectedId(item.id)}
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
                            <Ionicons name={isSelected ? "chevron-up" : "chevron-down"} size={16} color="#9CA3AF" />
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

    // -- Bottom Sheet Animation --
    // The sheet slides between two positions:
    //   COLLAPSED_TOP = 55% from top (map gets top 55%)
    //   EXPANDED_TOP  = 8% from top  (sheet covers most of screen)
    const COLLAPSED_TOP = SCREEN_HEIGHT * 0.55;
    const EXPANDED_TOP = SCREEN_HEIGHT * 0.08;

    const sheetTop = useSharedValue(COLLAPSED_TOP);
    const savedSheetTop = useSharedValue(COLLAPSED_TOP);

    const sheetAnimatedStyle = useAnimatedStyle(() => ({
        top: sheetTop.value,
    }));

    const panGesture = Gesture.Pan()
        .onStart(() => {
            savedSheetTop.value = sheetTop.value;
        })
        .onUpdate((e) => {
            'worklet';
            let next = savedSheetTop.value + e.translationY;
            // Clamp between expanded and collapsed
            if (next < EXPANDED_TOP) next = EXPANDED_TOP;
            if (next > COLLAPSED_TOP) next = COLLAPSED_TOP;
            sheetTop.value = next;
        })
        .onEnd((e) => {
            'worklet';
            const mid = (EXPANDED_TOP + COLLAPSED_TOP) / 2;
            if (e.velocityY > 500 || sheetTop.value > mid) {
                sheetTop.value = withSpring(COLLAPSED_TOP, { damping: 20, stiffness: 150 });
            } else {
                sheetTop.value = withSpring(EXPANDED_TOP, { damping: 20, stiffness: 150 });
            }
        });

    return (
        <View style={styles.container}>
            {/* 1. Map Layer */}
            <View style={styles.mapFrame} pointerEvents="auto">
                <RoutePreviewMap
                    ref={mapRef}
                    pickups={pickups}
                    drops={drops}
                    sheetCoverage={0.45}
                />
            </View>

            {/* 2. Floating Header */}
            <View style={styles.header} pointerEvents="box-none">
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{t('selectVehicle')}</Text>
                <View style={{ width: 44 }} />
            </View>

            {/* Fit Route button — sits just above the sheet, always visible */}
            <TouchableOpacity
                style={styles.fitRouteBtn}
                onPress={() => mapRef.current?.fitRoute()}
                activeOpacity={0.85}
            >
                <Ionicons name="locate" size={15} color="#fff" />
                <Text style={styles.fitRouteBtnText}>View Route</Text>
            </TouchableOpacity>

            {/* 3. Bottom Sheet - positioned directly, no full-screen overlay */}
            <Animated.View style={[styles.customSheet, sheetAnimatedStyle]}>
                {/* Drag Handle */}
                <GestureDetector gesture={panGesture}>
                    <Animated.View style={styles.handleContainer}>
                        <View style={styles.handleIndicator} />
                    </Animated.View>
                </GestureDetector>

                <ScrollView
                    style={styles.sheetInner}
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                    nestedScrollEnabled={true}
                >
                    <Text style={styles.sectionLabel}>{t('recommended')}</Text>
                    {renderFeaturedVehicle(VEHICLES.find(v => v.isRecommended)!)}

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
                            value={isSharingEnabled}
                            onValueChange={setSharingEnabled}
                            trackColor={{ false: '#E5E7EB', true: Colors.primary }}
                            thumbColor="#fff"
                        />
                    </View>
                </ScrollView>

                <View style={styles.footer}>
                    <View style={styles.actionRow}>
                        <TouchableOpacity style={styles.bookNowBtn} onPress={handleBookNow}>
                            <View style={styles.btnPriceBox}>
                                <Ionicons name="flash" size={14} color="#fff" />
                                <Text style={styles.btnPriceText}>{selectedVehicle.price}</Text>
                            </View>
                            <Text style={styles.btnMainText}>Book Now</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.outlineHeaderBtn}>
                            <Ionicons name="calendar-outline" size={18} color="#1F2937" />
                            <Text style={styles.outlineBtnText}>Book Later</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.outlineHeaderBtn}>
                            <Ionicons name="swap-horizontal" size={18} color="#1F2937" />
                            <Text style={styles.outlineBtnText}>Pooling</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Animated.View>


            <GoodsDetailSheet
                visible={isGoodsSheetVisible}
                pickups={pickups.filter(p => p.location !== null)}
                drops={drops.filter(d => d.location !== null)}
                onConfirm={handleGoodsConfirm}
                onClose={() => setGoodsSheetVisible(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#E8EAED' },
    mapFrame: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#E8EAED',
        zIndex: 0,
    },
    fitRouteBtn: {
        position: 'absolute',
        // sit just above the collapsed sheet top edge
        bottom: SCREEN_HEIGHT * 0.45 + 16,
        right: 16,
        backgroundColor: Colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        zIndex: 15,
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    fitRouteBtnText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
    },
    customSheet: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: '#fff',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        zIndex: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 24,
    },
    handleContainer: {
        width: '100%',
        height: 30,
        justifyContent: 'center',
        alignItems: 'center',
    },
    handleIndicator: {
        backgroundColor: '#D1D5DB',
        width: 40,
        height: 4,
        borderRadius: 2,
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
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#1F2937',
        backgroundColor: 'rgba(255,255,255,0.9)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        overflow: 'hidden',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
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

    /* Featured Card */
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
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
    },
    featuredPrice: { fontSize: 18, fontWeight: '900', color: '#1F2937' },

    /* Collapsible Category */
    categorySection: {
        marginTop: 4,
    },
    categoryHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },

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

    /* Footer */
    footer: {
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: Platform.OS === 'ios' ? 34 : 16,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    actionRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
    bookNowBtn: {
        flex: 1.5,
        backgroundColor: '#1F2937',
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    btnPriceBox: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    btnPriceText: { color: '#fff', fontSize: 13, fontWeight: '800' },
    btnMainText: { color: '#fff', fontSize: 15, fontWeight: '800' },
    outlineHeaderBtn: {
        flex: 1,
        height: 54,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#E5E7EB',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
    },
    outlineBtnText: { fontSize: 11, fontWeight: '700', color: '#1F2937' },
});
