import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter as useExpoRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../src/constants/Colors';
import { useBookingStore } from '../src/store/useBookingStore';
import { apiRequest } from '../src/services/apiService';

export default function CheckoutScreen() {
    const router = useExpoRouter();
    const params = useLocalSearchParams<{ bookingId: string; bookingCode: string; booking?: string; paymentSecondsRemaining?: string }>();
    const { resetBooking } = useBookingStore();
    
    const [timeLeft, setTimeLeft] = useState<number>(parseInt(params.paymentSecondsRemaining || '0', 10));
    const [isProcessing, setIsProcessing] = useState(false);

    const booking = params.booking ? JSON.parse(params.booking) : null;
    const bookingId = params.bookingId;

    useEffect(() => {
        if (timeLeft <= 0) return;

        const timer = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    handleTimeout();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [timeLeft]);

    const handleTimeout = () => {
        Alert.alert('Payment Expired', 'Your booking was cancelled because the payment window expired. Please book again.', [
            {
                text: 'OK',
                onPress: () => {
                    resetBooking();
                    router.replace('/home');
                }
            }
        ]);
    };

    const handlePayment = async () => {
        if (!bookingId) return;
        setIsProcessing(true);
        try {
            // Call POST /api/payment/create-order with { bookingId }
            const orderData = await apiRequest<any>('/payment/create-order', {
                method: 'POST',
                body: { bookingId }
            });
            
            // Mock opening Razorpay sheet
            Alert.alert('Payment Simulated', 'Mock Razorpay sheet completed successfully.', [
                {
                    text: 'OK',
                    onPress: () => {
                        // Normally we would wait for a webhook or signal, but for this mock we just route to tracking
                        router.replace({
                            pathname: '/booking-tracking',
                            params: { bookingId, bookingCode: params.bookingCode }
                        });
                    }
                }
            ]);
        } catch (error: any) {
            Alert.alert('Payment Error', error.message || 'Failed to initiate payment.');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleCancel = () => {
        resetBooking();
        router.replace('/home');
    };

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Complete Payment</Text>
            </View>

            <View style={styles.content}>
                <Ionicons name="time-outline" size={64} color={Colors.primary} style={styles.icon} />
                <Text style={styles.title}>Payment Pending</Text>
                <Text style={styles.subtitle}>
                    You have an unfinished payment for booking #{params.bookingCode}.
                </Text>
                
                <View style={styles.timerBox}>
                    <Text style={styles.timerText}>{formatTime(timeLeft)}</Text>
                    <Text style={styles.timerLabel}>remaining</Text>
                </View>

                {booking && booking.estimatedFare && (
                    <View style={styles.fareBox}>
                        <Text style={styles.fareLabel}>Total Fare</Text>
                        <Text style={styles.fareAmount}>₹{Math.round(booking.estimatedFare)}</Text>
                    </View>
                )}
            </View>

            <View style={styles.footer}>
                <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel} disabled={isProcessing}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.payBtn, isProcessing && styles.payBtnDisabled]} onPress={handlePayment} disabled={isProcessing}>
                    {isProcessing ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.payBtnText}>Pay Now</Text>
                    )}
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        padding: 20,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#111827',
    },
    content: {
        flex: 1,
        padding: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    icon: {
        marginBottom: 16,
    },
    title: {
        fontSize: 24,
        fontWeight: '900',
        color: '#111827',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 15,
        color: '#6B7280',
        textAlign: 'center',
        marginBottom: 32,
        lineHeight: 22,
    },
    timerBox: {
        backgroundColor: '#FEF2F2',
        borderWidth: 2,
        borderColor: '#FECACA',
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
        width: '100%',
        marginBottom: 24,
    },
    timerText: {
        fontSize: 36,
        fontWeight: '900',
        color: '#EF4444',
    },
    timerLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#991B1B',
        marginTop: 4,
        textTransform: 'uppercase',
    },
    fareBox: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#fff',
        width: '100%',
        padding: 20,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    fareLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#4B5563',
    },
    fareAmount: {
        fontSize: 24,
        fontWeight: '900',
        color: '#111827',
    },
    footer: {
        flexDirection: 'row',
        padding: 20,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        gap: 12,
    },
    cancelBtn: {
        flex: 1,
        height: 56,
        borderRadius: 16,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelBtnText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#4B5563',
    },
    payBtn: {
        flex: 2,
        height: 56,
        borderRadius: 16,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    payBtnDisabled: {
        backgroundColor: '#93C5FD',
    },
    payBtnText: {
        fontSize: 16,
        fontWeight: '800',
        color: '#fff',
    },
});
