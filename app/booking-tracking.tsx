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
    const params = useLocalSearchParams<{ bookingId: string; bookingCode: string }>();
    const bookingId = params.bookingId;
    const bookingCode = params.bookingCode;
    const { resetBooking } = useBookingStore();

    const [booking, setBooking] = useState<Booking | null>(null);
    const [loading, setLoading] = useState(true);
    const [riderLocation, setRiderLocation] = useState<RiderLocation | null>(null);
    const [isCancelling, setIsCancelling] = useState(false);
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [cancelReason, setCancelReason] = useState('');
    const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const isTrackingConnected = useRef(false);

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
    }, [bookingId]);

    // Start polling
    useEffect(() => {
        fetchBooking();
        pollingRef.current = setInterval(fetchBooking, 5000);
        return () => {
            if (pollingRef.current) clearInterval(pollingRef.current);
            trackingApi.disconnect();
        };
    }, [fetchBooking]);

    // Connect to SignalR for live tracking
    const connectTracking = async () => {
        if (!bookingId || isTrackingConnected.current) return;
        isTrackingConnected.current = true;
        try {
            // Try to get last known location first
            try {
                const lastLoc = await trackingApi.getLastLocation(bookingId);
                if (lastLoc) setRiderLocation(lastLoc);
            } catch { /* No last location available */ }

            // Subscribe to live updates
            await trackingApi.subscribe(bookingId, (loc) => {
                setRiderLocation(loc);
            });
        } catch (error) {
            console.error('[BookingTracking] Tracking error:', error);
            isTrackingConnected.current = false;
        }
    };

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
                    {isTerminal ? (isCompleted ? '🎉 Delivered!' : 'Booking Cancelled') : 'Tracking Booking'}
                </Text>
                <Text style={styles.bookingCode}>#{bookingCode || booking?.bookingCode}</Text>
            </View>

            {/* Map Area */}
            <View style={styles.mapArea}>
                <RoutePreviewMap
                    pickups={mapPickups}
                    drops={mapDrops}
                    riderLocation={riderLocation ? { lat: riderLocation.latitude, lng: riderLocation.longitude } : null}
                    sheetCoverage={0.5}
                />
            </View>

            <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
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
                        {riderLocation?.etaMinutes && !isTerminal && (
                            <Text style={styles.statusCardSub}>
                                ETA: {Math.round(riderLocation.etaMinutes)} mins
                            </Text>
                        )}
                        {booking?.cancellationReason && (
                            <Text style={styles.statusCardSub}>Reason: {booking.cancellationReason}</Text>
                        )}
                    </View>
                </View>
            </View>

            {/* Rider Info Card */}
            {booking?.riderName && (
                <View style={styles.riderCard}>
                    <View style={styles.riderAvatar}>
                        <Ionicons name="person" size={24} color="#fff" />
                    </View>
                    <View style={styles.riderInfo}>
                        <Text style={styles.riderName}>{booking.riderName}</Text>
                        <Text style={styles.riderPhone}>{booking.riderPhone || 'No phone'}</Text>
                    </View>
                    {booking.riderPhone && (
                        <TouchableOpacity style={styles.callBtn} onPress={handleCallRider}>
                            <Ionicons name="call" size={20} color="#fff" />
                        </TouchableOpacity>
                    )}
                </View>
            )}

            {/* Live Location Info */}
            {riderLocation && !isTerminal && (
                <View style={styles.locationCard}>
                    <Ionicons name="navigate" size={20} color={Colors.primary} />
                    <View style={styles.locationInfo}>
                        <Text style={styles.locationTitle}>Rider's Live Location</Text>
                        <Text style={styles.locationCoords}>
                            {riderLocation.latitude.toFixed(4)}, {riderLocation.longitude.toFixed(4)}
                            {riderLocation.etaMinutes ? ` • ETA ${Math.round(riderLocation.etaMinutes)} min` : ''}
                        </Text>
                    </View>
                </View>
            )}

            {/* Fare Summary */}
            {booking && (
                <View style={styles.fareCard}>
                    <View style={styles.fareRow}>
                        <Text style={styles.fareLabel}>Estimated Fare</Text>
                        <Text style={styles.fareValue}>₹{Math.round(booking.estimatedFare || 0)}</Text>
                    </View>
                    {booking.acceptedAt && (
                        <View style={styles.fareRow}>
                            <Text style={styles.fareLabel}>Accepted at</Text>
                            <Text style={styles.fareTimestamp}>{new Date(booking.acceptedAt).toLocaleTimeString()}</Text>
                        </View>
                    )}
                    {booking.completedAt && (
                        <View style={styles.fareRow}>
                            <Text style={styles.fareLabel}>Completed at</Text>
                            <Text style={styles.fareTimestamp}>{new Date(booking.completedAt).toLocaleTimeString()}</Text>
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
                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={styles.modalKeepBtn}
                                onPress={() => setShowCancelModal(false)}
                            >
                                <Text style={styles.modalKeepText}>Keep Booking</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalCancelBtn, isCancelling && { opacity: 0.6 }]}
                                onPress={handleCancel}
                                disabled={isCancelling}
                            >
                                <Text style={styles.modalCancelText}>
                                    {isCancelling ? 'Cancelling...' : 'Yes, Cancel'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FA',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F8F9FA',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: '#6B7280',
        fontWeight: '600',
    },
    
    mapArea: {
        height: '35%',
        width: '100%',
        backgroundColor: '#E5E7EB',
    },
    content: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 20,
    },

    // Header
    header: {
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 16,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: '#111827',
    },
    bookingCode: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.primary,
        marginTop: 4,
    },

    // Status Timeline
    statusContainer: {
        paddingHorizontal: 20,
        paddingVertical: 20,
    },
    statusTimeline: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    statusStep: {
        alignItems: 'center',
        flex: 1,
    },
    statusDotRow: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        justifyContent: 'center',
    },
    statusDot: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#E5E7EB',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1,
    },
    statusDotReached: {
        backgroundColor: Colors.primary,
    },
    statusDotCurrent: {
        borderWidth: 3,
        borderColor: '#93C5FD',
    },
    statusDotCancelled: {
        backgroundColor: '#EF4444',
        borderColor: '#FCA5A5',
    },
    statusLine: {
        position: 'absolute',
        height: 3,
        backgroundColor: '#E5E7EB',
        left: '50%',
        right: '-50%',
        top: 12.5,
        zIndex: 0,
    },
    statusLineReached: {
        backgroundColor: Colors.primary,
    },
    statusLabel: {
        fontSize: 9,
        fontWeight: '600',
        color: '#9CA3AF',
        textAlign: 'center',
        marginTop: 6,
        width: 60,
    },
    statusLabelReached: {
        color: '#6B7280',
    },
    statusLabelCurrent: {
        color: Colors.primary,
        fontWeight: '800',
    },

    // Status Card
    statusCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        gap: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
    },
    statusCardCancelled: {
        backgroundColor: '#FEF2F2',
        borderWidth: 1,
        borderColor: '#FECACA',
    },
    statusCardText: {
        flex: 1,
    },
    statusCardTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#111827',
    },
    statusCardSub: {
        fontSize: 13,
        fontWeight: '500',
        color: '#6B7280',
        marginTop: 4,
    },

    // Rider Card
    riderCard: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 20,
        marginBottom: 12,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
    },
    riderAvatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    riderInfo: {
        flex: 1,
        marginLeft: 12,
    },
    riderName: {
        fontSize: 16,
        fontWeight: '800',
        color: '#111827',
    },
    riderPhone: {
        fontSize: 13,
        color: '#6B7280',
        marginTop: 2,
    },
    callBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#10B981',
        alignItems: 'center',
        justifyContent: 'center',
    },

    // Location Card
    locationCard: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 20,
        marginBottom: 12,
        backgroundColor: '#EBF3FF',
        borderRadius: 16,
        padding: 16,
        gap: 12,
    },
    locationInfo: {
        flex: 1,
    },
    locationTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#111827',
    },
    locationCoords: {
        fontSize: 12,
        color: '#6B7280',
        marginTop: 2,
    },

    // Fare Card
    fareCard: {
        marginHorizontal: 20,
        marginBottom: 12,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
    },
    fareRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 6,
    },
    fareLabel: {
        fontSize: 14,
        color: '#6B7280',
        fontWeight: '500',
    },
    fareValue: {
        fontSize: 20,
        fontWeight: '900',
        color: '#111827',
    },
    fareTimestamp: {
        fontSize: 13,
        fontWeight: '600',
        color: '#6B7280',
    },

    // Bottom Actions
    bottomActions: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 20,
        paddingBottom: Platform.OS === 'ios' ? 34 : 20,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    cancelBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: '#FECACA',
        backgroundColor: '#FEF2F2',
        gap: 8,
    },
    cancelBtnText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#EF4444',
    },
    homeBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 16,
        backgroundColor: Colors.primary,
        gap: 8,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    homeBtnText: {
        fontSize: 16,
        fontWeight: '800',
        color: Colors.accent,
    },

    // Cancel Modal
    modalOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        zIndex: 100,
    },
    modalContent: {
        width: '100%',
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 24,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '900',
        color: '#111827',
        marginBottom: 4,
    },
    modalSub: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 16,
    },
    reasonInput: {
        backgroundColor: '#F3F4F6',
        borderRadius: 12,
        padding: 14,
        fontSize: 15,
        color: '#111',
        marginBottom: 20,
    },
    modalActions: {
        flexDirection: 'row',
        gap: 12,
    },
    modalKeepBtn: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: '#E5E7EB',
        alignItems: 'center',
    },
    modalKeepText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#6B7280',
    },
    modalCancelBtn: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: '#EF4444',
        alignItems: 'center',
    },
    modalCancelText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#fff',
    },
});
