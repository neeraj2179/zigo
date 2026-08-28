import { Ionicons } from '@expo/vector-icons';
import BottomSheet, { BottomSheetBackdrop, BottomSheetScrollView, BottomSheetView } from '@gorhom/bottom-sheet';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Alert,
    Dimensions,
    Image,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import DefaultGoodsSummary from '../src/components/DefaultGoodsSummary';
import GoodsDetailSheet from '../src/components/GoodsDetailSheet';
import { Colors } from '../src/constants/Colors';
import { bookingApi } from '../src/services/bookingApi';
import { useBookingStore } from '../src/store/useBookingStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type SheetType = 'NONE' | 'LOCATIONS' | 'PAYMENT' | 'PICKUP_TIME' | 'COUPON' | 'GST' | 'TERMS' | 'RESTRICTED_ITEMS';

export default function ReviewBookingScreen() {
    const router = useRouter();
    const { t } = useTranslation();
    const {
        pickups,
        drops,
        selectedVehicle,
        goods,
        paymentMethod,
        setPaymentMethod,
        selectedAddOns,
        toggleAddOn,
        isSharedRoute,
        clusterId,
        selectedGoodsTypeId,
        selectedGoodsTypeName,
        distanceKm,
        setLastBooking,
    } = useBookingStore();

    const [activeSheet, setActiveSheet] = useState<SheetType>('NONE');
    const [isBooking, setIsBooking] = useState(false);
    const [isGoodsSheetOpen, setIsGoodsSheetOpen] = useState(false);
    const bottomSheetRef = useRef<BottomSheet>(null);

    const [restrictedItems, setRestrictedItems] = useState<any[]>([]);

    // Fetch restricted items on mount
    React.useEffect(() => {
        bookingApi.getRestrictedItems()
            .then(res => setRestrictedItems(res || []))
            .catch(err => console.warn('Failed to load restricted items', err));
    }, []);

    // Dynamic snap points based on content type
    const snapPoints = useMemo(() => {
        if (activeSheet === 'COUPON' || activeSheet === 'LOCATIONS' || activeSheet === 'RESTRICTED_ITEMS') {
            return ['60%', '95%'];
        }
        if (activeSheet === 'PAYMENT' || activeSheet === 'GST' || activeSheet === 'TERMS') {
            return ['50%'];
        }
        return ['50%'];
    }, [activeSheet]);

    // Formatted details
    const pickupTitle = pickups[0]?.details?.house || pickups[0]?.details?.saveAs || pickups[0]?.location?.name || 'Pickup';
    const dropTitle = drops[drops.length - 1]?.details?.house || drops[drops.length - 1]?.details?.saveAs || drops[drops.length - 1]?.location?.name || 'Drop';
    const totalStops = pickups.length + drops.length;

    // Pricing from real quote data
    const basePrice = selectedVehicle?.estimatedFare ? Math.round(selectedVehicle.estimatedFare) : 0;
    const couponDiscount = 0; // No coupon system built yet
    const addOnTotal = selectedAddOns.reduce((acc, id) => acc + (id === 'receiving' ? 15 : 0), 0);
    const grandTotal = basePrice + addOnTotal - couponDiscount;

    // ETA text from vehicle data
    const etaText = selectedVehicle?.time || '19 mins';

    const openSheet = (type: SheetType) => {
        setActiveSheet(type);
        bottomSheetRef.current?.expand();
    };

    const handleConfirmBooking = async () => {
        if (!clusterId || !selectedVehicle) {
            Alert.alert('Error', 'Missing booking details');
            return;
        }

        setIsBooking(true);
        try {
            // Build all pickups array with full name + phone details from global store
            const allPickups = pickups
                .filter((p: any) => p.location?.lat)
                .map((p: any) => ({
                    latitude: p.location?.lat,
                    longitude: p.location?.lng,
                    addressLine: p.location?.address,
                    senderName: p.details?.name || undefined,
                    senderPhone: p.details?.mobile || undefined,
                    houseDetails: p.details?.house || undefined,
                    saveAs: p.details?.saveAs || undefined,
                }));

            // Build all drops with full receiver name + phone from global store
            const allDrops = drops
                .filter((d: any) => d.location?.lat)
                .map((d: any) => ({
                    latitude: d.location?.lat,
                    longitude: d.location?.lng,
                    addressLine: d.location?.address,
                    receiverName: d.details?.name || undefined,
                    receiverPhone: d.details?.mobile || undefined,
                    houseDetails: d.details?.house || undefined,
                    saveAs: d.details?.saveAs || undefined,
                }));

            // Build goods payload from global store (set by goods.tsx)
            const goodsMap: Record<string, any[]> = {};
            goods.forEach((item: any) => {
                const catId = item.productCategoryId || item.categoryId || 'unknown';
                if (!goodsMap[catId]) goodsMap[catId] = [];
                goodsMap[catId].push({
                    packageType: item.typeLabel || item.packageType || '',
                    quantity: item.quantity ?? 1,
                    weight: item.weight || undefined,
                    value: item.value || undefined,
                    handlingNote: item.handlingNote || undefined,
                    deliveryNote: item.deliveryNote || undefined,
                    pickupLocId: item.pickupId || item.pickupLocId || (pickups[0]?.id ?? undefined),
                    dropLocId: item.dropId || item.dropLocId || (drops[0]?.id ?? undefined),
                    otherDescription: item.otherDescription || item.otherPackageName || undefined,
                });
            });
            const goodsPayload = Object.entries(goodsMap).map(([catId, pkgs]) => ({
                categoryId: catId,
                packages: pkgs,
            }));

            const payload = {
                clusterId,
                vehicleTypeId: selectedVehicle.id,
                goodsTypeId: selectedGoodsTypeId || undefined,
                goodsTypeName: selectedGoodsTypeName || undefined,
                // Primary pickup (first pickup — required by API)
                pickup: allPickups[0] ?? {
                    latitude: pickups[0]?.location?.lat,
                    longitude: pickups[0]?.location?.lng,
                    addressLine: pickups[0]?.location?.address,
                    receiverName: pickups[0]?.details?.name || undefined,
                    receiverPhone: pickups[0]?.details?.mobile || undefined,
                },
                // All pickups (for multi-pickup orders)
                pickups: allPickups,
                drops: allDrops,
                paymentMethod: paymentMethod === 'Cash' ? 1 : paymentMethod === 'Zigo Wallet' ? 2 : 3,
                // Full goods details from GoodsDetailSheet / goods screen
                goods: goodsPayload.length > 0 ? goodsPayload : undefined,
            };

            const result = await bookingApi.createBooking(payload);
            console.log('result', result);

            // Store booking info and navigate to tracking
            setLastBooking(result.id, result.bookingCode);
            router.replace({
                pathname: '/booking-tracking',
                params: { bookingId: result.id, bookingCode: result.bookingCode },
            });
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to create booking');
        } finally {
            setIsBooking(false);
        }
    };

    const renderSheetContent = () => {
        switch (activeSheet) {
            case 'LOCATIONS':
                return (
                    <BottomSheetView style={styles.sheetContent}>
                        <View style={styles.sheetHeader}>
                            <Text style={styles.sheetTitle}>Booking Detail</Text>
                            <TouchableOpacity style={styles.changeBtn}>
                                <Text style={styles.changeBtnText}>Change</Text>
                            </TouchableOpacity>
                        </View>
                        <View style={styles.locationList}>
                            {[...pickups, ...drops].map((stop, index) => (
                                <View key={stop.id} style={styles.sheetLocationRow}>
                                    <Ionicons
                                        name={index < pickups.length ? "location" : "pin"}
                                        size={20}
                                        color={index < pickups.length ? Colors.primary : "#EF4444"}
                                    />
                                    <View style={styles.sheetLocationText}>
                                        <Text style={styles.sheetLocationName} numberOfLines={1}>
                                            {stop.details?.house || stop.details?.saveAs || stop.location?.name || 'Address'}
                                        </Text>
                                        <Text style={styles.sheetLocationSub} numberOfLines={1}>
                                            {stop.location?.address || 'No address details'}
                                        </Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </BottomSheetView>
                );
            case 'PAYMENT':
                return (
                    <BottomSheetView style={styles.sheetContent}>
                        <Text style={styles.sheetTitle}>Select Payment Method</Text>
                        <View style={styles.paymentList}>
                            {[
                                { id: 'Move Wallet', subtitle: '₹0.00 (ADD MONEY)', icon: 'wallet-outline' },
                                { id: 'Cash', subtitle: '', icon: 'cash-outline' },
                                { id: 'Business Account', subtitle: 'Enterprise Name (₹0.00)', icon: 'business-outline' },
                            ].map((method) => (
                                <TouchableOpacity
                                    key={method.id}
                                    style={styles.paymentRow}
                                    onPress={() => {
                                        setPaymentMethod(method.id as any);
                                        bottomSheetRef.current?.close();
                                    }}
                                >
                                    <View style={styles.paymentRowLeft}>
                                        <Ionicons name={method.icon as any} size={24} color="#374151" />
                                        <View>
                                            <Text style={styles.paymentRowTitle}>{method.id}</Text>
                                            {method.subtitle ? <Text style={styles.paymentRowSub}>{method.subtitle}</Text> : null}
                                        </View>
                                    </View>
                                    <View style={[styles.radio, paymentMethod === method.id && styles.radioActive]}>
                                        {paymentMethod === method.id && <View style={styles.radioInner} />}
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </BottomSheetView>
                );
            case 'COUPON':
                return (
                    <BottomSheetView style={styles.sheetContent}>
                        <View style={styles.sheetHeader}>
                            <Text style={styles.sheetTitle}>Coupons & Offers</Text>
                        </View>
                        <View style={styles.couponInputRow}>
                            <View style={styles.couponInputBox}>
                                <Text style={styles.couponInputText}>Enter coupon code</Text>
                            </View>
                            <TouchableOpacity style={styles.couponApplyBtn}>
                                <Text style={styles.couponApplyText}>APPLY</Text>
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.sheetSubLabel}>More Offers</Text>

                        <BottomSheetScrollView showsVerticalScrollIndicator={false}>
                            <View style={styles.offerItem}>
                                <View style={styles.offerMainRow}>
                                    <View style={styles.offerCodeBadge}>
                                        <Text style={styles.offerCodeText}>2W20OFF</Text>
                                    </View>
                                    <TouchableOpacity style={styles.offerApplyBtn}>
                                        <Text style={styles.offerApplyBtnText}>APPLY</Text>
                                    </TouchableOpacity>
                                </View>
                                <Text style={styles.offerTitle}>Flat Rs.20 Off!</Text>
                                <Text style={styles.offerDesc}>Get flat Rs.20 off on 1st 2-Wheeler order!</Text>
                                <Text style={styles.offerValid}>valid till: September 30 2026</Text>
                            </View>

                            <View style={styles.offerItem}>
                                <View style={styles.offerMainRow}>
                                    <View style={styles.offerCodeBadge}>
                                        <Text style={styles.offerCodeText}>ZIGO50</Text>
                                    </View>
                                    <TouchableOpacity style={styles.offerApplyBtn}>
                                        <Text style={styles.offerApplyBtnText}>APPLY</Text>
                                    </TouchableOpacity>
                                </View>
                                <Text style={styles.offerTitle}>50% Off on First Long-Haul</Text>
                                <Text style={styles.offerDesc}>Max discount ₹200 on trips above 20km</Text>
                                <Text style={styles.offerValid}>valid till: October 15 2026</Text>
                            </View>

                            <View style={styles.offerItem}>
                                <View style={styles.offerMainRow}>
                                    <View style={styles.offerCodeBadge}>
                                        <Text style={styles.offerCodeText}>WELCOM50</Text>
                                    </View>
                                    <TouchableOpacity style={styles.offerApplyBtn}>
                                        <Text style={styles.offerApplyBtnText}>APPLY</Text>
                                    </TouchableOpacity>
                                </View>
                                <Text style={styles.offerTitle}>Welcome Bonus!</Text>
                                <Text style={styles.offerDesc}>Get 50% extra coins on your first 3 bookings.</Text>
                                <Text style={styles.offerValid}>valid till: Dec 31 2026</Text>
                            </View>

                            <View style={styles.offerItem}>
                                <View style={styles.offerMainRow}>
                                    <View style={styles.offerCodeBadge}>
                                        <Text style={styles.offerCodeText}>FREEDEL</Text>
                                    </View>
                                    <TouchableOpacity style={styles.offerApplyBtn}>
                                        <Text style={styles.offerApplyBtnText}>APPLY</Text>
                                    </TouchableOpacity>
                                </View>
                                <Text style={styles.offerTitle}>Free Standard Delivery</Text>
                                <Text style={styles.offerDesc}>No delivery charges for orders above ₹500.</Text>
                                <Text style={styles.offerValid}>valid till: Nov 20 2026</Text>
                            </View>
                        </BottomSheetScrollView>
                    </BottomSheetView>
                );
            case 'GST':
                return (
                    <BottomSheetView style={styles.sheetContent}>
                        <View style={styles.gstCenterContent}>
                            <View style={styles.gstIllustration}>
                                <Ionicons name="document-text" size={60} color="#BBF7D0" />
                                <View style={styles.gstIconOverlay}>
                                    <Ionicons name="pencil" size={20} color={Colors.primary} />
                                </View>
                            </View>
                            <Text style={styles.gstSheetTitle}>Add GSTIN</Text>
                            <Text style={styles.gstSub}>Get invoices with GSTIN for your future orders and claim Input Tax Credit</Text>

                            <View style={styles.gstInputOverlay}>
                                <Text style={styles.gstLabel}>GSTIN</Text>
                                <View style={styles.gstInputBox}>
                                    <Text style={styles.gstPlaceholder}>GSTIN</Text>
                                </View>
                            </View>

                            <TouchableOpacity style={styles.gstConfirmBtn} onPress={() => bottomSheetRef.current?.close()}>
                                <Text style={styles.gstConfirmBtnText}>Confirm</Text>
                            </TouchableOpacity>
                        </View>
                    </BottomSheetView>
                );
            case 'TERMS':
                return (
                    <BottomSheetView style={styles.sheetContent}>
                        <Text style={styles.sheetTitle}>Read Before Booking</Text>
                        <View style={styles.termsList}>
                            {[
                                "Fare doesn't include labour charges for loading & unloading",
                                "Fare includes 40 mins free loading/unloading time.",
                                "₹ 2.5/min for additional loading/unloading time.",
                                "Fare may change if route or location changes.",
                                "Parking charges to be paid by customer.",
                                "Fare includes toll and permit charges, if any.",
                                "We don't allow overloading."
                            ].map((bullet, idx) => (
                                <View key={idx} style={styles.bulletRow}>
                                    <View style={styles.bullet} />
                                    <Text style={styles.bulletText}>{bullet}</Text>
                                </View>
                            ))}
                        </View>
                        <TouchableOpacity style={styles.gstConfirmBtn} onPress={() => bottomSheetRef.current?.close()}>
                            <Text style={styles.gstConfirmBtnText}>I Understand</Text>
                        </TouchableOpacity>
                    </BottomSheetView>
                );
            case 'RESTRICTED_ITEMS':
                return (
                    <View style={[styles.sheetContent, { flex: 1, paddingBottom: 0 }]}>
                        <Text style={styles.sheetTitle}>Restricted Items</Text>
                        <Text style={styles.sheetSubLabel} style={{marginTop: 8, marginBottom: 16, color: '#6B7280'}}>Please do not send these items via Zigo</Text>
                        <BottomSheetScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                            <View style={styles.restrictedList}>
                                {restrictedItems.length > 0 ? restrictedItems.map((item) => (
                                    <View key={item.id} style={styles.restrictedItemRow}>
                                        <View style={styles.restrictedItemIconBox}>
                                            <Ionicons name="warning-outline" size={20} color="#EF4444" />
                                        </View>
                                        <View style={styles.restrictedItemTextCol}>
                                            <Text style={styles.restrictedItemTitle}>{item.name}</Text>
                                            <Text style={styles.restrictedItemDesc}>{item.description}</Text>
                                        </View>
                                    </View>
                                )) : (
                                    <Text style={{color: '#9CA3AF'}}>No restricted items loaded.</Text>
                                )}
                            </View>
                        </BottomSheetScrollView>
                    </View>
                );
        }
    };

    return (
        <View style={styles.container}>
            {/* 1. Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Review Booking</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                
                {/* 2. Vehicle Card */}
                <View style={styles.vehicleCard}>
                    <View style={styles.vehicleMain}>
                        <Image source={selectedVehicle?.image} style={styles.vehicleImg} resizeMode="contain" />
                        <View style={styles.vehicleInfo}>
                            <Text style={styles.vehicleName}>{selectedVehicle?.name || 'E Loader'}</Text>
                            <TouchableOpacity onPress={() => openSheet('LOCATIONS')}>
                                <Text style={styles.vehicleLinkText}>View Address Details</Text>
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.etaText}>{etaText} away</Text>
                    </View>
                    <View style={styles.vehicleTimeInfoBox}>
                        <Ionicons name="time-outline" size={14} color="#4B5563" />
                        <Text style={styles.vehicleTimeText}>Free 40 mins of loading-unloading time included.</Text>
                        <TouchableOpacity onPress={() => openSheet('TERMS')}>
                            <Ionicons name="information-circle-outline" size={16} color={Colors.primary} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* 2b. Default Goods Summary — pre-selected */}
                <DefaultGoodsSummary
                    vehicleName={selectedVehicle?.name || 'Scooter'}
                    onChange={() => setIsGoodsSheetOpen(true)}
                    onToggleRestricted={() => openSheet('RESTRICTED_ITEMS')}
                />

                {/* 3. GST Details */}
                <Text style={styles.sectionLabel}>GST Details</Text>
                <View style={styles.gstCard}>
                    <View style={styles.gstTop}>
                        <View style={styles.gstIconBox}>
                            <Ionicons name="document-text" size={20} color={Colors.primary} />
                            <Text style={styles.gstBillText}>BILL</Text>
                        </View>
                        <View style={styles.gstTextCol}>
                            <Text style={styles.gstTitle}>Have a GST Number?</Text>
                            <Text style={styles.gstSubTitle}>Update in easy steps</Text>
                        </View>
                        <TouchableOpacity style={styles.addGstinBtn} onPress={() => openSheet('GST')}>
                            <Text style={styles.addGstinText}>Add GSTIN</Text>
                        </TouchableOpacity>
                    </View>
                    <LinearGradient colors={['#E0F7FA', '#B2EBF2']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={styles.gstGradientBox}>
                        <Text style={styles.gstGradientText}>Get <Text style={{fontWeight: '800', color: '#006064'}}>invoices with GSTIN</Text> to claim <Text style={{fontWeight: '800', color: '#006064'}}>Input Tax Credit</Text></Text>
                    </LinearGradient>
                </View>

                {/* 4. Offers & Discounts */}
                <Text style={styles.sectionLabel}>Offers and Discounts</Text>
                <TouchableOpacity style={styles.couponRow} onPress={() => openSheet('COUPON')}>
                    <View style={styles.couponLeft}>
                        <Ionicons name="pricetag" size={20} color={Colors.success} />
                        <Text style={styles.couponText}>Apply Coupon</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#111" />
                </TouchableOpacity>

                <View style={styles.coinsCard}>
                    <View style={styles.coinsMainRow}>
                        <View style={styles.coinsInfo}>
                            <Image source={{ uri: 'https://cdn-icons-png.flaticon.com/512/2933/2933116.png' }} style={styles.coinImg} />
                            <Text style={styles.coinsText}>Minimum 25 coins required</Text>
                        </View>
                        <Text style={styles.useCoinsText}>Use Coins</Text>
                    </View>
                    <View style={styles.coinsBanner}>
                        <Text style={styles.coinsBannerText}>You'll get 6 coins on this order ✨</Text>
                    </View>
                </View>

                {/* 5. Fare Summary */}
                <Text style={styles.sectionLabel}>Fare Summary</Text>
                <View style={styles.fareCard}>
                    <View style={styles.fareRow}>
                        <Text style={styles.fareLabel}>Trip Fare <Text style={styles.fareLabelLight}>(incl. Toll)</Text></Text>
                        <Text style={styles.fareValue}>₹{basePrice + addOnTotal}</Text>
                    </View>
                </View>

                {/* 6. Payment Method + View Breakup */}
                <View style={styles.paymentSummaryRow}>
                    <TouchableOpacity style={styles.paymentMethodBox} onPress={() => openSheet('PAYMENT')}>
                        <Ionicons name="cash-outline" size={20} color="#4B5563" />
                        <View style={styles.paymentMethodTextCol}>
                            <Text style={styles.paymentMethodLabel}>Choose Payment Method</Text>
                            <View style={styles.paymentMethodValueRow}>
                                <Text style={styles.paymentMethodValue}>{paymentMethod}</Text>
                                <Ionicons name="chevron-down" size={14} color="#6B7280" />
                            </View>
                        </View>
                    </TouchableOpacity>
                    <View style={styles.paymentTotalCol}>
                        <Text style={styles.paymentTotalAmount}>₹{grandTotal}</Text>
                        <TouchableOpacity onPress={() => openSheet('TERMS')}>
                            <Text style={styles.viewBreakupText}>View Breakup</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* 7. Fixed Bottom Bar — Book Button */}
            <View style={styles.footer}>
                <TouchableOpacity 
                    style={[styles.bookBtn, isBooking && styles.bookBtnDisabled]} 
                    onPress={handleConfirmBooking}
                    disabled={isBooking}
                >
                    <Text style={styles.bookBtnText}>
                        {isBooking ? 'Booking...' : `Book ${selectedVehicle?.name || 'Vehicle'}`}
                    </Text>
                </TouchableOpacity>
            </View>

            <GoodsDetailSheet
                visible={isGoodsSheetOpen}
                onClose={() => setIsGoodsSheetOpen(false)}
                onConfirm={() => {
                    setIsGoodsSheetOpen(false);
                }}
            />

            <BottomSheet
                ref={bottomSheetRef}
                index={-1}
                snapPoints={snapPoints}
                enablePanDownToClose
                backdropComponent={(props) => <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />}
            >
                {renderSheetContent()}
            </BottomSheet>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F0F4F8' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: Platform.OS === 'ios' ? 60 : 40, paddingBottom: 16, backgroundColor: '#fff' },
    backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
    content: { flex: 1 },
    scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },

    sectionLabel: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 12, marginTop: 16 },

    vehicleCard: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', overflow: 'hidden' },
    vehicleMain: { flexDirection: 'row', padding: 16, alignItems: 'center' },
    vehicleImg: { width: 60, height: 60, marginRight: 16 },
    vehicleInfo: { flex: 1 },
    vehicleName: { fontSize: 18, fontWeight: '800', color: '#111827' },
    vehicleLinkText: { fontSize: 13, fontWeight: '700', color: Colors.primary, marginTop: 4 },
    etaText: { fontSize: 13, fontWeight: '800', color: Colors.success, alignSelf: 'flex-start', marginTop: 4 },
    vehicleTimeInfoBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3F4F6', padding: 12, marginHorizontal: 12, marginBottom: 12, borderRadius: 8, gap: 8 },
    vehicleTimeText: { fontSize: 12, color: '#4B5563', flex: 1 },

    gstCard: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', overflow: 'hidden' },
    gstTop: { flexDirection: 'row', padding: 16, alignItems: 'center' },
    gstIconBox: { alignItems: 'center', justifyContent: 'center', marginRight: 12, opacity: 0.8 },
    gstBillText: { fontSize: 9, fontWeight: '900', color: Colors.primary, marginTop: -2 },
    gstTextCol: { flex: 1 },
    gstTitle: { fontSize: 16, fontWeight: '800', color: '#111827' },
    gstSubTitle: { fontSize: 13, color: '#6B7280', marginTop: 2 },
    addGstinBtn: { borderWidth: 1, borderColor: Colors.primary, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 6 },
    addGstinText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
    gstGradientBox: { paddingVertical: 10, paddingHorizontal: 16 },
    gstGradientText: { fontSize: 13, color: '#00838F', textAlign: 'center' },

    couponRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', marginBottom: 16 },
    couponLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    couponText: { fontSize: 15, fontWeight: '700', color: '#111827' },

    coinsCard: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', overflow: 'hidden' },
    coinsMainRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
    coinsInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    coinImg: { width: 22, height: 22 },
    coinsText: { fontSize: 14, fontWeight: '500', color: '#9CA3AF' },
    useCoinsText: { fontSize: 14, fontWeight: '700', color: '#9CA3AF' },
    coinsBanner: { backgroundColor: Colors.purpleDark, paddingVertical: 12, alignItems: 'center' },
    coinsBannerText: { color: '#fff', fontSize: 13, fontWeight: '700' },

    fareCard: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', padding: 16 },
    fareRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
    fareLabel: { fontSize: 15, color: '#4B5563', fontWeight: '500' },
    fareLabelLight: { color: '#9CA3AF' },
    fareValue: { fontSize: 15, color: '#111827', fontWeight: '700' },

    /* Payment Summary Row */
    paymentSummaryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        padding: 16,
        marginTop: 12,
    },
    paymentMethodBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flex: 1,
    },
    paymentMethodTextCol: {
        flex: 1,
    },
    paymentMethodLabel: {
        fontSize: 12,
        color: '#6B7280',
        fontWeight: '500',
    },
    paymentMethodValueRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 2,
    },
    paymentMethodValue: {
        fontSize: 15,
        fontWeight: '700',
        color: '#111827',
    },
    paymentTotalCol: {
        alignItems: 'flex-end',
    },
    paymentTotalAmount: {
        fontSize: 18,
        fontWeight: '800',
        color: '#111827',
    },
    viewBreakupText: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.primary,
        marginTop: 2,
    },

    /* Footer */
    footer: { position: 'absolute', bottom: 0, width: SCREEN_WIDTH, backgroundColor: '#F0F4F8', paddingHorizontal: 16, paddingBottom: Platform.OS === 'ios' ? 34 : 16, paddingTop: 16 },
    bookBtn: { backgroundColor: Colors.primary, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    bookBtnDisabled: { backgroundColor: '#93C5FD' },
    bookBtnText: { color: Colors.accent, fontSize: 17, fontWeight: '800' },
    
    // Bottom sheet stuff
    sheetContent: { padding: 20, paddingBottom: 40 },
    sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    sheetTitle: { fontSize: 22, fontWeight: '800', color: '#111827' },
    sheetSubLabel: { fontSize: 14, fontWeight: '700', color: '#9CA3AF', marginTop: 24, marginBottom: 16 },
    couponInputRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
    couponInputBox: { flex: 1, height: 48, backgroundColor: '#F9FAFB', borderRadius: 8, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1, borderColor: '#F3F4F6' },
    couponInputText: { color: '#9CA3AF', fontSize: 14 },
    couponApplyBtn: { height: 48, paddingHorizontal: 20, borderRadius: 8, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' },
    couponApplyText: { color: '#9CA3AF', fontWeight: '800', fontSize: 13 },
    offerItem: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
    offerMainRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    offerCodeBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4, borderWidth: 1, borderColor: '#D1D5DB', borderStyle: 'dashed', backgroundColor: '#F9FAFB' },
    offerCodeText: { fontSize: 12, fontWeight: '700', color: '#4B5563', letterSpacing: 0.5 },
    offerApplyBtn: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 6, backgroundColor: Colors.primary },
    offerApplyBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
    offerTitle: { fontSize: 16, fontWeight: '800', color: '#111827' },
    offerDesc: { fontSize: 13, color: '#6B7280', marginTop: 4 },
    offerValid: { fontSize: 11, color: '#9CA3AF', marginTop: 6 },
    gstCenterContent: { alignItems: 'center' },
    gstIllustration: { width: 100, height: 100, borderRadius: 50, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
    gstIconOverlay: { position: 'absolute', bottom: 0, right: 0, width: 32, height: 32, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 3 },
    gstSheetTitle: { fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 8 },
    gstSub: { fontSize: 14, color: '#6B7280', textAlign: 'center', lineHeight: 20, paddingHorizontal: 20, marginBottom: 32 },
    gstInputOverlay: { width: '100%', marginBottom: 32 },
    gstLabel: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 8 },
    gstInputBox: { height: 52, width: '100%', backgroundColor: '#F9FAFB', borderRadius: 10, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1, borderColor: '#F3F4F6' },
    gstPlaceholder: { color: '#D1D5DB', fontSize: 15 },
    gstConfirmBtn: { height: 52, width: '100%', backgroundColor: Colors.primary, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    gstConfirmBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
    termsList: { gap: 12, marginVertical: 24 },
    bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    bullet: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#9CA3AF', marginTop: 8 },
    bulletText: { fontSize: 13, color: '#6B7280', flex: 1, lineHeight: 18 },
    changeBtn: { backgroundColor: '#F3F4F6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
    changeBtnText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
    locationList: { gap: 16 },
    sheetLocationRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    sheetLocationText: { flex: 1 },
    sheetLocationName: { fontSize: 15, fontWeight: '700', color: '#111827' },
    sheetLocationSub: { fontSize: 12, color: '#6B7280', marginTop: 2 },
    paymentList: { gap: 12, marginTop: 16 },
    paymentRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#F9FAFB', borderRadius: 16 },
    paymentRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    paymentRowTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
    paymentRowSub: { fontSize: 11, color: '#6B7280', marginTop: 2 },
    radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#D1D5DB', alignItems: 'center', justifyContent: 'center' },
    radioActive: { borderColor: Colors.primary },
    radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary },
    restrictedList: { paddingBottom: 24, gap: 16, marginTop: 8 },
    restrictedItemRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF2F2', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#FEE2E2' },
    restrictedItemIconBox: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    restrictedItemTextCol: { flex: 1 },
    restrictedItemTitle: { fontSize: 15, fontWeight: '700', color: '#991B1B', marginBottom: 2 },
    restrictedItemDesc: { fontSize: 12, color: '#B91C1C', lineHeight: 18 },
});
