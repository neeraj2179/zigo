import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ActivityIndicator,
    Alert,
    Linking,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '../src/constants/Colors';
import { bookingApi, Booking } from '../src/services/bookingApi';
import { trackingApi, RiderLocation } from '../src/services/trackingApi';
import { useBookingStore } from '../src/store/useBookingStore';
import RoutePreviewMap from '../src/components/RoutePreviewMap';

// Status progression order
const STATUS_FLOW = ['Created', 'SearchingRider', 'Accepted', 'ArrivedAtPickup', 'PickedUp', 'Completed'];
const CANCELLABLE_STATUSES = ['Created', 'SearchingRider', 'Accepted', 'ArrivedAtPickup'];

const STATUS_LABELS: Record<string, string> = {
    Created: 'Booking Created',
    SearchingRider: 'Finding a Rider',
    Accepted: 'Rider Assigned',
    ArrivedAtPickup: 'Rider at Pickup',
    PickedUp: 'In Transit',
    Completed: 'Delivered',
    Cancelled: 'Cancelled',
};

const STATUS_ICONS: Record<string, string> = {
    Created: 'checkmark-circle',
    SearchingRider: 'search',
    Accepted: 'person-circle',
    ArrivedAtPickup: 'location',
    PickedUp: 'car',
    Completed: 'flag',
    Cancelled: 'close-circle',
};

export default function BookingTrackingScreen() {
    const router = useRouter();
    const { t } = useTranslation();
    const params = useLocalSearchParams<{ bookingId: string; bookingCode: string; booking?: string }>();
    const bookingId = params.bookingId;
    const bookingCode = params.bookingCode;
    const { resetBooking } = useBookingStore();

    const initialBooking = params.booking ? JSON.parse(params.booking) as Booking : null;
    const [booking, setBooking] = useState<Booking | null>(initialBooking);
    const [loading, setLoading] = useState(!initialBooking);
    const [riderLocation, setRiderLocation] = useState<RiderLocation | null>(null);
    const [isCancelling, setIsCancelling] = useState(false);
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [cancelReason, setCancelReason] = useState('');
    const [secondsSinceLastUpdate, setSecondsSinceLastUpdate] = useState<number | null>(null);
    
    const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const isTrackingConnected = useRef(false);
    const lastUpdateTimestampRef = useRef<number | null>(null);

    // Stale location timer
    useEffect(() => {
        const interval = setInterval(() => {
            if (lastUpdateTimestampRef.current) {
                const diffSec = Math.floor((Date.now() - lastUpdateTimestampRef.current) / 1000);
                setSecondsSinceLastUpdate(diffSec);
            }
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    // Connect to SignalR for live tracking
    const connectTracking = useCallback(async () => {
        if (!bookingId || isTrackingConnected.current) return;
        isTrackingConnected.current = true;
        console.log('[BookingTracking] 🔌 Connecting tracking for booking:', bookingId);
        try {
            // 1. Try to get last known location first
            const lastLoc = await trackingApi.getLastLocation(bookingId);
            if (lastLoc) {
                console.log('[BookingTracking] 📍 Set initial location from lastLoc:', lastLoc);
                setRiderLocation(lastLoc);
                lastUpdateTimestampRef.current = Date.now();
                setSecondsSinceLastUpdate(0);
            }

            // 2. Subscribe to live SignalR updates
            await trackingApi.subscribe(bookingId, (loc) => {
                console.log('[BookingTracking] 📍 Live location update received:', loc);
                setRiderLocation(loc);
                lastUpdateTimestampRef.current = Date.now();
                setSecondsSinceLastUpdate(0);
            });
        } catch (error) {
            console.error('[BookingTracking] ❌ Tracking connection error:', error);
            isTrackingConnected.current = false;
        }
    }, [bookingId]);

    // Fetch booking details
    const fetchBooking = useCallback(async () => {
        if (!bookingId) return;
        try {
            const data = await bookingApi.getBooking(bookingId);
            setBooking(data);
            setLoading(false);

            // Connect to tracking once rider is accepted
            if (data.status === 'Accepted' || data.status === 'ArrivedAtPickup' || data.status === 'PickedUp') {
                if (!isTrackingConnected.current) {
                    connectTracking();
                }
            }

            // Stop polling on terminal statuses
            if (data.status === 'Completed' || data.status === 'Cancelled') {
                if (pollingRef.current) {
                    clearInterval(pollingRef.current);
                    pollingRef.current = null;
                }
                trackingApi.disconnect();
            }
        } catch (error) {
            console.error('[BookingTracking] Error fetching booking:', error);
            setLoading(false);
        }
    }, [bookingId, connectTracking]);

    // Start polling
    useEffect(() => {
        fetchBooking();
        pollingRef.current = setInterval(fetchBooking, 5000);
        return () => {
            if (pollingRef.current) clearInterval(pollingRef.current);
            trackingApi.disconnect();
        };
    }, [fetchBooking]);

    // Cancel booking
    const handleCancel = async () => {
        if (!bookingId) return;
        setIsCancelling(true);
        try {
            await bookingApi.cancelBooking(bookingId, cancelReason || undefined);
            setShowCancelModal(false);
            fetchBooking();
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to cancel booking');
        } finally {
            setIsCancelling(false);
        }
    };

    // Call rider
    const handleCallRider = () => {
        if (booking?.riderPhone) {
            Linking.openURL(`tel:${booking.riderPhone}`);
        }
    };

    // Go home
    const handleGoHome = () => {
        resetBooking();
        router.replace('/home');
    };

    const currentStatus = booking?.status || 'Created';
    const currentStatusIndex = STATUS_FLOW.indexOf(currentStatus);
    const isCancelled = currentStatus === 'Cancelled';
    const isCompleted = currentStatus === 'Completed';
    const isTerminal = isCancelled || isCompleted;
    const canCancel = CANCELLABLE_STATUSES.includes(currentStatus);

    if (loading) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.loadingText}>Loading booking...</Text>
            </SafeAreaView>
        );
    }

    // Format locations for RoutePreviewMap
    const mapPickups = booking?.pickups
        ? booking.pickups.map(p => ({ id: 'p', location: { lat: p.latitude, lng: p.longitude, name: p.addressLine || 'Pickup' } }))
        : booking?.pickup
            ? [{ id: 'p', location: { lat: booking.pickup.latitude, lng: booking.pickup.longitude, name: booking.pickup.addressLine || 'Pickup' } }]
            : [];
            
    const mapDrops = booking?.drops
        ? booking.drops.map((d, i) => ({ id: `d${i}`, location: { lat: d.latitude, lng: d.longitude, name: d.addressLine || 'Drop' } }))
        : [];

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>
                    {isTerminal ? (isCompleted ? 'Delivered!' : 'Booking Cancelled') : 'Tracking Booking'}
                </Text>
                <Text style={styles.bookingCode}>#{bookingCode || booking?.bookingCode}</Text>
            </View>

            {/* Map Area */}
            <View style={styles.mapArea}>
                <RoutePreviewMap
                    pickups={mapPickups}
                    drops={mapDrops}
                    riderLocation={riderLocation ? { lat: riderLocation.latitude, lng: riderLocation.longitude, headingDegrees: riderLocation.headingDegrees } : null}
                    sheetCoverage={0}
                    tripStatus={booking?.status || 'Accepted'}
                    selectedVehicleCategory={(booking as any)?.vehicleTypeName || (booking as any)?.categoryName || ''}
                />
            </View>

            <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
                {/* Live ETA / Tracking Status Banner */}
                {!isTerminal && (currentStatus === 'Accepted' || currentStatus === 'ArrivedAtPickup' || currentStatus === 'PickedUp') && (
                    <View style={styles.liveBanner}>
                        <View style={styles.liveBannerLeft}>
                            <View style={styles.livePulseDot} />
                            <View>
                                <Text style={styles.liveBannerTitle}>
                                    {currentStatus === 'Accepted' && (riderLocation?.etaMinutes ? `Rider arriving in ~${Math.round(riderLocation.etaMinutes)} mins` : 'Rider is on the way to pickup')}
                                    {currentStatus === 'ArrivedAtPickup' && 'Rider has arrived at pickup'}
                                    {currentStatus === 'PickedUp' && (riderLocation?.etaMinutes ? `Delivering in ~${Math.round(riderLocation.etaMinutes)} mins` : 'Rider is on the way to delivery')}
                                </Text>
                                <Text style={styles.liveBannerSub}>
                                    {secondsSinceLastUpdate !== null
                                        ? (secondsSinceLastUpdate < 10 ? 'Live GPS • Updated just now' : `Live GPS • Updated ${secondsSinceLastUpdate}s ago`)
                                        : 'Connecting to rider GPS...'}
                                </Text>
                            </View>
                        </View>
                    </View>
                )}

                {/* Status Progress */}
                <View style={styles.statusContainer}>
                    <View style={styles.statusTimeline}>
                        {STATUS_FLOW.map((status, index) => {
                            const isReached = index <= currentStatusIndex;
                            const isCurrent = index === currentStatusIndex;
                            const isLast = index === STATUS_FLOW.length - 1;

                            return (
                                <View key={status} style={styles.statusStep}>
                                    <View style={styles.statusDotRow}>
                                        <View style={[
                                            styles.statusDot,
                                            isReached && styles.statusDotReached,
                                            isCurrent && styles.statusDotCurrent,
                                            isCancelled && isCurrent && styles.statusDotCancelled,
                                        ]}>
                                            {isReached && (
                                                <Ionicons
                                                    name={(isCancelled && isCurrent ? 'close' : 'checkmark') as any}
                                                    size={14}
                                                    color="#fff"
                                                />
                                            )}
                                        </View>
                                        {!isLast && (
                                            <View style={[
                                                styles.statusLine,
                                                isReached && index < currentStatusIndex && styles.statusLineReached,
                                            ]} />
                                        )}
                                    </View>
                                    <Text style={[
                                        styles.statusLabel,
                                        isReached && styles.statusLabelReached,
                                        isCurrent && styles.statusLabelCurrent,
                                    ]} numberOfLines={2}>
                                        {STATUS_LABELS[status]}
                                    </Text>
                                </View>
                            );
                        })}
                    </View>

                    {/* Current status description */}
                    <View style={[styles.statusCard, isCancelled && styles.statusCardCancelled]}>
                        <Ionicons
                            name={(STATUS_ICONS[currentStatus] || 'ellipse') as any}
                            size={28}
                            color={isCancelled ? '#EF4444' : Colors.primary}
                        />
                        <View style={styles.statusCardText}>
                            <Text style={[styles.statusCardTitle, isCancelled && { color: '#EF4444' }]}>
                                {STATUS_LABELS[currentStatus] || currentStatus}
                            </Text>
                            {currentStatus === 'SearchingRider' && (
                                <Text style={styles.statusCardSub}>Looking for nearby riders...</Text>
                            )}
                            {currentStatus === 'Accepted' && (
                                <Text style={styles.statusCardSub}>Rider accepted your booking and is heading to pickup</Text>
                            )}
                            {currentStatus === 'ArrivedAtPickup' && (
                                <Text style={styles.statusCardSub}>Rider reached pickup. Loading goods...</Text>
                            )}
                            {currentStatus === 'PickedUp' && (
                                <Text style={styles.statusCardSub}>Goods are in transit to drop-off location</Text>
                            )}
                            {currentStatus === 'Completed' && (
                                <Text style={styles.statusCardSub}>Your delivery has been completed</Text>
                            )}
                            {currentStatus === 'Cancelled' && (
                                <Text style={styles.statusCardSub}>This booking was cancelled</Text>
                            )}
                        </View>
                    </View>
                </View>

                {/* Rider Info Card */}
                {booking?.riderName && !isCancelled && (
                    <View style={styles.riderCard}>
                        <View style={styles.riderAvatar}>
                            <Ionicons name="person" size={24} color="#fff" />
                        </View>
                        <View style={styles.riderInfo}>
                            <Text style={styles.riderName}>{booking.riderName}</Text>
                            <Text style={styles.riderSubtitle}>Assigned Rider</Text>
                        </View>
                        {booking.riderPhone && (
                            <TouchableOpacity style={styles.callBtn} onPress={handleCallRider}>
                                <Ionicons name="call" size={20} color="#fff" />
                            </TouchableOpacity>
                        )}
                    </View>
                )}

                {/* Pickup Detail Card */}
                {booking?.pickup && (
                    <View style={styles.locationDetailCard}>
                        <View style={styles.locationDetailHeader}>
                            <View style={[styles.locationIndicator, { backgroundColor: Colors.primary }]} />
                            <Text style={styles.locationDetailType}>PICKUP</Text>
                        </View>
                        <Text style={styles.locationDetailAddress}>{booking.pickup.addressLine || 'Pickup location'}</Text>
                    </View>
                )}

                {/* Drop Detail Cards */}
                {booking?.drops && booking.drops.length > 0 && (
                    <View style={styles.dropsContainer}>
                        {booking.drops.map((drop, index) => (
                            <View key={index} style={styles.dropDetailCard}>
                                <View style={styles.locationDetailHeader}>
                                    <View style={[styles.locationIndicator, { backgroundColor: '#EF4444' }]} />
                                    <Text style={[styles.locationDetailType, { color: '#EF4444' }]}>
                                        DROP {booking.drops.length > 1 ? index + 1 : ''}
                                    </Text>
                                </View>
                                <Text style={styles.locationDetailAddress}>
                                    {drop.addressLine || `Drop-off ${index + 1}`}
                                </Text>
                                {(drop.receiverName || drop.receiverPhone) && (
                                    <View style={styles.receiverRow}>
                                        <View style={styles.receiverInfo}>
                                            <View style={styles.receiverAvatarSmall}>
                                                <Ionicons name="person" size={14} color={Colors.primary} />
                                            </View>
                                            <View>
                                                <Text style={styles.receiverName}>{drop.receiverName || 'Receiver'}</Text>
                                                {drop.receiverPhone && (
                                                    <Text style={styles.receiverPhone}>{drop.receiverPhone}</Text>
                                                )}
                                            </View>
                                        </View>
                                        {drop.receiverPhone && (
                                            <TouchableOpacity
                                                style={styles.callReceiverBtn}
                                                onPress={() => Linking.openURL(`tel:${drop.receiverPhone}`)}
                                            >
                                                <Ionicons name="call" size={14} color="#fff" />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                )}
                            </View>
                        ))}
                    </View>
                )}

                {/* Fare Summary */}
                {booking && (
                    <View style={styles.fareCard}>
                        <View style={styles.fareRow}>
                            <Text style={styles.fareLabel}>Total Fare</Text>
                            <Text style={styles.fareValue}>₹{Math.round(booking.estimatedFare || 0)}</Text>
                        </View>
                        
                        {booking.fareLines && booking.fareLines.length > 0 && (
                            <View style={styles.receiptContainer}>
                                <View style={styles.receiptDivider} />
                                {booking.fareLines.map((line, i) => (
                                    <View key={i} style={styles.receiptRow}>
                                        <Text style={styles.receiptLabel}>{line.label}</Text>
                                        <Text style={styles.receiptAmount}>₹{Math.round(line.amount)}</Text>
                                    </View>
                                ))}
                                <View style={styles.receiptDivider} />
                            </View>
                        )}
                    </View>
                )}
                
                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Bottom Actions */}
            <View style={styles.bottomActions}>
                {canCancel && !isTerminal && (
                    <TouchableOpacity
                        style={styles.cancelBtn}
                        onPress={() => setShowCancelModal(true)}
                    >
                        <Ionicons name="close-circle" size={20} color="#EF4444" />
                        <Text style={styles.cancelBtnText}>Cancel Booking</Text>
                    </TouchableOpacity>
                )}
                {isTerminal && (
                    <TouchableOpacity style={styles.homeBtn} onPress={handleGoHome}>
                        <Text style={styles.homeBtnText}>Back to Home</Text>
                        <Ionicons name="arrow-forward" size={18} color="#fff" />
                    </TouchableOpacity>
                )}
            </View>

            {/* Cancel Modal */}
            {showCancelModal && (
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Cancel Booking?</Text>
                        <Text style={styles.modalSub}>This action cannot be undone.</Text>
                        <TextInput
                            style={styles.reasonInput}
                            placeholder="Reason (optional)"
                            placeholderTextColor="#9CA3AF"
                            value={cancelReason}
                            onChangeText={setCancelReason}
                        />
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={styles.modalCancelBtn}
                                onPress={() => setShowCancelModal(false)}
                            >
                                <Text style={styles.modalCancelText}>Keep Booking</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalConfirmBtn, isCancelling && { opacity: 0.7 }]}
                                onPress={handleCancel}
                                disabled={isCancelling}
                            >
                                {isCancelling ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Text style={styles.modalConfirmText}>Confirm Cancel</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F9FAFB' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { marginTop: 12, fontSize: 14, color: '#6B7280' },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
    bookingCode: { fontSize: 13, fontWeight: '600', color: Colors.primary },
    mapArea: { height: 280, width: '100%' },
    content: { flex: 1 },
    scrollContent: { padding: 16, gap: 12 },
    liveBanner: {
        backgroundColor: '#EFF6FF',
        borderWidth: 1,
        borderColor: '#BFDBFE',
        borderRadius: 12,
        padding: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    liveBannerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
    livePulseDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#22C55E' },
    liveBannerTitle: { fontSize: 14, fontWeight: '700', color: '#1E40AF' },
    liveBannerSub: { fontSize: 12, color: '#60A5FA', marginTop: 2 },
    statusContainer: { backgroundColor: '#fff', borderRadius: 16, padding: 16, gap: 16, borderWidth: 1, borderColor: '#E5E7EB' },
    statusTimeline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    statusStep: { alignItems: 'center', flex: 1 },
    statusDotRow: { flexDirection: 'row', alignItems: 'center', width: '100%', justifyContent: 'center' },
    statusDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#E5E7EB', justifyContent: 'center', alignItems: 'center' },
    statusDotReached: { backgroundColor: Colors.primary },
    statusDotCurrent: { backgroundColor: Colors.primary, borderWidth: 3, borderColor: '#DBEAFE' },
    statusDotCancelled: { backgroundColor: '#EF4444', borderColor: '#FEE2E2' },
    statusLine: { flex: 1, height: 2, backgroundColor: '#E5E7EB', position: 'absolute', right: '-50%', left: '50%', top: 10 },
    statusLineReached: { backgroundColor: Colors.primary },
    statusLabel: { fontSize: 9, color: '#9CA3AF', textAlign: 'center', marginTop: 4, fontWeight: '500' },
    statusLabelReached: { color: '#374151' },
    statusLabelCurrent: { color: Colors.primary, fontWeight: '700' },
    statusCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#F3F4F6', borderRadius: 12, padding: 12 },
    statusCardCancelled: { backgroundColor: '#FEF2F2' },
    statusCardText: { flex: 1 },
    statusCardTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
    statusCardSub: { fontSize: 13, color: '#6B7280', marginTop: 2 },
    riderCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E5E7EB' },
    riderAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
    riderInfo: { flex: 1 },
    riderName: { fontSize: 16, fontWeight: '700', color: '#111827' },
    riderSubtitle: { fontSize: 13, color: '#6B7280', marginTop: 2 },
    callBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#22C55E', justifyContent: 'center', alignItems: 'center' },
    locationDetailCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#E5E7EB' },
    dropsContainer: { gap: 10 },
    dropDetailCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#E5E7EB' },
    locationDetailHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
    locationIndicator: { width: 8, height: 8, borderRadius: 4 },
    locationDetailType: { fontSize: 11, fontWeight: '700', color: Colors.primary },
    locationDetailAddress: { fontSize: 14, color: '#374151', lineHeight: 20 },
    receiverRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
    receiverInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    receiverAvatarSmall: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center' },
    receiverName: { fontSize: 13, fontWeight: '600', color: '#1F2937' },
    receiverPhone: { fontSize: 12, color: '#6B7280' },
    callReceiverBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#22C55E', justifyContent: 'center', alignItems: 'center' },
    fareCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E5E7EB' },
    fareRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    fareLabel: { fontSize: 15, fontWeight: '700', color: '#111827' },
    fareValue: { fontSize: 18, fontWeight: '800', color: Colors.primary },
    receiptContainer: { marginTop: 10 },
    receiptDivider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 8 },
    receiptRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
    receiptLabel: { fontSize: 13, color: '#6B7280' },
    receiptAmount: { fontSize: 13, fontWeight: '600', color: '#374151' },
    bottomActions: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E5E7EB' },
    cancelBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 12, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FEE2E2' },
    cancelBtnText: { fontSize: 14, fontWeight: '700', color: '#EF4444' },
    homeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14, borderRadius: 12, backgroundColor: Colors.primary },
    homeBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
    modalOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    modalContent: { backgroundColor: '#fff', borderRadius: 20, padding: 24, width: '100%', maxWidth: 360, gap: 12 },
    modalTitle: { fontSize: 18, fontWeight: '800', color: '#111827' },
    modalSub: { fontSize: 13, color: '#6B7280' },
    reasonInput: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, padding: 10, fontSize: 14, color: '#111827' },
    modalButtons: { flexDirection: 'row', gap: 10, marginTop: 8 },
    modalCancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#F3F4F6', alignItems: 'center' },
    modalCancelText: { fontSize: 14, fontWeight: '600', color: '#4B5563' },
    modalConfirmBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#EF4444', alignItems: 'center' },
    modalConfirmText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
