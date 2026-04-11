import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState, useMemo, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    Dimensions,
    Platform,
    Image,
    Alert,
} from 'react-native';
import BottomSheet, { BottomSheetView, BottomSheetScrollView, BottomSheetBackdrop } from '@gorhom/bottom-sheet';

import { Colors } from '../src/constants/Colors';
import { useBookingStore } from '../src/store/useBookingStore';
import DefaultGoodsSummary from '../src/components/DefaultGoodsSummary';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type SheetType = 'NONE' | 'LOCATIONS' | 'PAYMENT' | 'PICKUP_TIME' | 'COUPON' | 'GST';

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
    } = useBookingStore();

    const [activeSheet, setActiveSheet] = useState<SheetType>('NONE');
    const bottomSheetRef = useRef<BottomSheet>(null);

    // Formatted details
    const pickupTitle = pickups[0]?.details?.house || pickups[0]?.details?.saveAs || pickups[0]?.location?.name || 'Pickup';
    const dropTitle = drops[drops.length - 1]?.details?.house || drops[drops.length - 1]?.details?.saveAs || drops[drops.length - 1]?.location?.name || 'Drop';
    const totalStops = pickups.length + drops.length;

    // Pricing logic (Mock values based on sketch)
    const basePrice = 417;
    const couponDiscount = 50;
    const addOnTotal = selectedAddOns.reduce((acc, id) => acc + (id === 'receiving' ? 15 : 0), 0);
    const grandTotal = basePrice + addOnTotal - couponDiscount;

    const openSheet = (type: SheetType) => {
        setActiveSheet(type);
        bottomSheetRef.current?.expand();
    };

    const handleConfirmBooking = () => {
        Alert.alert(
            t('bookingConfirmed') || 'Booking Confirmed',
            t('bookingSuccessMessage') || 'Your trip is being assigned to a driver!',
            [{ text: 'OK', onPress: () => router.replace('/home') }]
        );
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
                                { id: 'Zigo Wallet', subtitle: '₹0.00 (ADD MONEY)', icon: 'wallet-outline' },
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
            default:
                return <BottomSheetView style={styles.sheetContent}><Text>Coming Soon</Text></BottomSheetView>;
        }
    };

    return (
        <View style={styles.container}>
            {/* 1. Sticky Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Review Booking</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView 
                style={styles.content} 
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* 2. Route Summary Bar */}
                <TouchableOpacity style={styles.routeBar} onPress={() => openSheet('LOCATIONS')}>
                    <View style={styles.routePreview}>
                        <Ionicons name="location" size={14} color={Colors.primary} />
                        <Text style={styles.routeText} numberOfLines={1}>{pickupTitle}</Text>
                        <View style={styles.routeLine} />
                        <Ionicons name="pin" size={14} color="#EF4444" />
                        <Text style={styles.routeText} numberOfLines={1}>{dropTitle}</Text>
                        <Ionicons name="chevron-down" size={16} color="#9CA3AF" />
                    </View>
                </TouchableOpacity>

                {/* 3. Vehicle Card */}
                <View style={styles.vehicleCard}>
                    <View style={styles.vehicleMain}>
                        <View style={styles.vehicleIconBox}>
                            <Ionicons name={selectedVehicle?.icon || 'bicycle'} size={48} color="#374151" />
                        </View>
                        <View style={styles.vehicleInfo}>
                            <View style={styles.vehicleNameRow}>
                                <Text style={styles.vehicleName}>{selectedVehicle?.name || 'ZYPP'}</Text>
                                <View style={[styles.routeTypeBadge, isSharedRoute && styles.sharedBadge]}>
                                    <Text style={[styles.routeTypeText, isSharedRoute && styles.sharedText]}>
                                        {isSharedRoute ? 'Shared' : 'Dedicated'}
                                    </Text>
                                </View>
                                <Ionicons name="information-circle-outline" size={18} color="#9CA3AF" />
                            </View>
                            <Text style={styles.vehicleStats}>20 Kg • 14 mins</Text>
                            <Text style={styles.vehicleDim}>40 x 40 x 40 CM</Text>
                        </View>
                    </View>
                </View>

                {/* 4. Goods Description */}
                <Text style={styles.sectionLabel}>Goods Description</Text>
                <DefaultGoodsSummary vehicleName={selectedVehicle?.name || 'Scooter'} />
                

                {/* 5. Tools & GST */}
                <TouchableOpacity style={styles.toolRow}>
                    <View style={styles.toolLeft}>
                        <Ionicons name="receipt-outline" size={20} color={Colors.primary} />
                        <View>
                            <Text style={styles.toolTitle}>Add GSTIN</Text>
                            <Text style={styles.toolSub}>Claim input tax credit with a GST invoice</Text>
                        </View>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                </TouchableOpacity>

                {/* 6. Add-On Services */}
                <Text style={styles.sectionLabel}>Add-On Services</Text>
                <View style={styles.addOnRow}>
                    <View style={styles.addOnCard}>
                        <View style={styles.addOnIconBox}>
                            <Ionicons name="document-text-outline" size={24} color={Colors.primary} />
                        </View>
                        <View style={styles.addOnBody}>
                            <Text style={styles.addOnTitle}>Receiving Copy</Text>
                            <Text style={styles.addOnSub}>Get signed copy of bill</Text>
                            <Text style={styles.addOnPrice}>₹15</Text>
                        </View>
                        <TouchableOpacity 
                            style={[styles.addBtn, selectedAddOns.includes('receiving') && styles.addedBtn]}
                            onPress={() => toggleAddOn('receiving')}
                        >
                            <Text style={[styles.addBtnText, selectedAddOns.includes('receiving') && styles.addedBtnText]}>
                                {selectedAddOns.includes('receiving') ? 'ADDED' : '+ ADD'}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.addOnCard}>
                        <View style={styles.addOnIconBox}>
                            <Ionicons name="layers-outline" size={24} color={Colors.primary} />
                        </View>
                        <View style={styles.addOnBody}>
                            <Text style={styles.addOnTitle}>Loading & Unloading</Text>
                            <Text style={styles.addOnSub}>Starts @ ₹10 per item</Text>
                        </View>
                        <TouchableOpacity style={styles.addBtn}>
                            <Text style={styles.addBtnText}>+ ADD</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* 7. Offers */}
                <Text style={styles.sectionLabel}>Offers & Discounts</Text>
                <TouchableOpacity style={styles.offerRow}>
                    <View style={styles.offerLeft}>
                        <Ionicons name="pricetag-outline" size={20} color={Colors.primary} />
                        <Text style={styles.offerTitle}>Apply Coupon</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                </TouchableOpacity>

                {/* 8. Payment Breakdown */}
                <Text style={styles.sectionLabel}>Payment Details</Text>
                <View style={styles.breakdownCard}>
                    <View style={styles.priceRow}>
                        <Text style={styles.priceLabel}>Delivery Charges</Text>
                        <Text style={styles.priceValue}>₹{basePrice}</Text>
                    </View>
                    {addOnTotal > 0 && (
                        <View style={styles.priceRow}>
                            <Text style={styles.priceLabel}>Add-On Services</Text>
                            <Text style={styles.priceValue}>₹{addOnTotal}</Text>
                        </View>
                    )}
                    <View style={styles.priceRow}>
                        <Text style={[styles.priceLabel, { color: '#059669' }]}>Coupon - ZIG050</Text>
                        <Text style={[styles.priceValue, { color: '#059669' }]}>- ₹{couponDiscount}</Text>
                    </View>
                    
                    <View style={styles.divider} />
                    
                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Grand Total</Text>
                        <Text style={styles.totalValue}>₹{grandTotal}</Text>
                    </View>

                    <View style={styles.savingBadge}>
                        <Ionicons name="checkmark-circle" size={14} color="#059669" />
                        <Text style={styles.savingText}>Great! You saved ₹50 in this order</Text>
                    </View>
                </View>

                {/* 9. Smart Save Banner */}
                <View style={styles.smartSaveBox}>
                    <Ionicons name="bulb-outline" size={20} color="#F59E0B" />
                    <View style={styles.smartSaveText}>
                        <Text style={styles.smartSaveTitle}>ZIGO Smart Save</Text>
                        <Text style={styles.smartSaveSub}>Great! You saved ₹114 while using Zigo Smart Optimize & Recommendation</Text>
                    </View>
                </View>

                {/* 10. Read Before Booking */}
                <View style={styles.readBeforeSection}>
                    <Text style={styles.readTitle}>Read Before Booking</Text>
                    <View style={styles.bulletRow}>
                        <View style={styles.bullet} />
                        <Text style={styles.bulletText}>Standard delivery times are estimates.</Text>
                    </View>
                    <View style={styles.bulletRow}>
                        <View style={styles.bullet} />
                        <Text style={styles.bulletText}>Waiting charges apply after 10 mins of arrival.</Text>
                    </View>
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* 11. Fixed Bottom Bar */}
            <View style={styles.footer}>
                <View style={styles.footerRow}>
                    <TouchableOpacity style={styles.paymentToggle} onPress={() => openSheet('PAYMENT')}>
                        <Text style={styles.footerPrice}>₹{grandTotal}</Text>
                        <View style={styles.methodRow}>
                            <Text style={styles.methodText}>{paymentMethod}</Text>
                            <Ionicons name="chevron-down" size={14} color="#6B7280" />
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.bookBtn} onPress={handleConfirmBooking}>
                        <Text style={styles.bookBtnText}>Book 2 Wheeler</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* 12. Bottom Sheet */}
            <BottomSheet
                ref={bottomSheetRef}
                index={-1}
                snapPoints={['50%']}
                enablePanDownToClose
                backdropComponent={(props) => (
                    <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />
                )}
            >
                {renderSheetContent()}
            </BottomSheet>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F9FAFB' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingBottom: 16,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '800', color: '#111827' },
    content: { flex: 1 },
    scrollContent: { padding: 16 },
    
    routeBar: {
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
        marginBottom: 16,
    },
    routePreview: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    routeText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#374151',
        flex: 1,
    },
    routeLine: {
        width: 20,
        height: 1,
        backgroundColor: '#D1D5DB',
        borderStyle: 'dashed',
    },

    vehicleCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 16,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
        marginBottom: 16,
    },
    vehicleMain: { flexDirection: 'row', gap: 16, alignItems: 'center' },
    vehicleIconBox: {
        width: 80,
        height: 80,
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    vehicleInfo: { flex: 1 },
    vehicleNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    vehicleName: { fontSize: 20, fontWeight: '900', color: '#111827' },
    routeTypeBadge: { 
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    sharedBadge: { backgroundColor: '#F0FDF4' },
    routeTypeText: { fontSize: 10, fontWeight: '800', color: '#6B7280', textTransform: 'uppercase' },
    sharedText: { color: Colors.primary },
    vehicleStats: { fontSize: 14, color: '#4B5563', marginTop: 4 },
    vehicleDim: { fontSize: 13, color: '#9CA3AF', marginTop: 2 },

    sectionLabel: { fontSize: 12, fontWeight: '800', color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12, marginTop: 8 },
    
    restrictedItemsLink: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: '#FEE2E2',
        marginTop: -10,
        marginBottom: 16,
    },
    restrictedBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    restrictedText: { fontSize: 12, fontWeight: '700', color: '#EF4444' },
    viewLink: { fontSize: 12, fontWeight: '700', color: Colors.primary },

    toolRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
        marginBottom: 16,
    },
    toolLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    toolTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
    toolSub: { fontSize: 11, color: '#6B7280', marginTop: 1 },

    addOnRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
    addOnCard: {
        flex: 1,
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
        justifyContent: 'space-between',
    },
    addOnIconBox: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F0FDF4', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
    addOnBody: { flex: 1 },
    addOnTitle: { fontSize: 13, fontWeight: '800', color: '#111827' },
    addOnSub: { fontSize: 10, color: '#6B7280', marginTop: 2 },
    addOnPrice: { fontSize: 12, fontWeight: '700', color: Colors.primary, marginTop: 4 },
    addBtn: { backgroundColor: '#F3F4F6', paddingVertical: 6, borderRadius: 8, alignItems: 'center', marginTop: 12 },
    addedBtn: { backgroundColor: Colors.primary },
    addBtnText: { fontSize: 11, fontWeight: '800', color: Colors.primary },
    addedBtnText: { color: '#fff' },

    offerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
        marginBottom: 20,
    },
    offerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    offerTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },

    breakdownCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 20,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
    },
    priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
    priceLabel: { fontSize: 14, color: '#4B5563', fontWeight: '500' },
    priceValue: { fontSize: 14, color: '#111827', fontWeight: '700' },
    divider: { height: 1, backgroundColor: '#F3F4F6', marginVertical: 4 },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
    totalLabel: { fontSize: 18, fontWeight: '900', color: '#111827' },
    totalValue: { fontSize: 18, fontWeight: '900', color: '#111827' },
    savingBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F0FDF4', padding: 10, borderRadius: 12, marginTop: 16 },
    savingText: { fontSize: 12, fontWeight: '700', color: '#059669' },

    smartSaveBox: { flexDirection: 'row', gap: 12, backgroundColor: '#FFFBEB', padding: 16, borderRadius: 16, marginTop: 12, borderWidth: 1, borderColor: '#FEF3C7' },
    smartSaveText: { flex: 1 },
    smartSaveTitle: { fontSize: 14, fontWeight: '800', color: '#92400E' },
    smartSaveSub: { fontSize: 11, color: '#92400E', marginTop: 2, lineHeight: 16 },

    readBeforeSection: { marginTop: 24 },
    readTitle: { fontSize: 14, fontWeight: '800', color: '#111827', marginBottom: 12 },
    bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
    bullet: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#9CA3AF', marginTop: 7 },
    bulletText: { fontSize: 12, color: '#6B7280', flex: 1 },

    footer: { position: 'absolute', bottom: 0, width: SCREEN_WIDTH, backgroundColor: '#fff', paddingHorizontal: 20, paddingBottom: Platform.OS === 'ios' ? 34 : 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
    footerRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    paymentToggle: { flex: 0.4 },
    footerPrice: { fontSize: 18, fontWeight: '900', color: '#111827' },
    methodRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    methodText: { fontSize: 12, color: '#6B7280', fontWeight: '600' },
    bookBtn: { flex: 0.6, backgroundColor: '#111827', height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    bookBtnText: { color: '#fff', fontSize: 16, fontWeight: '900' },

    sheetContent: { padding: 20 },
    sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    sheetTitle: { fontSize: 20, fontWeight: '900', color: '#111827' },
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
});
