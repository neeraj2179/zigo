import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../constants/Colors';
import { bookingApi, Booking } from '../services/bookingApi';

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
    Created: { bg: '#DBEAFE', text: '#1D4ED8' },
    SearchingRider: { bg: '#FEF3C7', text: '#92400E' },
    Accepted: { bg: '#D1FAE5', text: '#065F46' },
    ArrivedAtPickup: { bg: '#D1FAE5', text: '#065F46' },
    PickedUp: { bg: '#FEF3C7', text: '#92400E' },
    Completed: { bg: '#B3D4FF', text: '#166534' },
    Cancelled: { bg: '#FEE2E2', text: '#991B1B' },
};

export default function OrdersView() {
    const { t } = useTranslation();
    const router = useRouter();
    const [orders, setOrders] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchOrders = useCallback(async () => {
        try {
            const data = await bookingApi.getMyBookings();
            if (data) {
                setOrders(data);
            }
        } catch (error) {
            console.error('Error fetching orders:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchOrders();
    };

    const handleOrderPress = (order: Booking) => {
        router.push({
            pathname: '/booking-tracking',
            params: { bookingId: order.id, bookingCode: order.bookingCode },
        });
    };

    const renderOrderItem = ({ item }: { item: Booking }) => {
        const statusStyle = STATUS_COLORS[item.status] || STATUS_COLORS.Created;
        const pickupAddress = (item as any).pickupAddressLine || 'Pickup';
        const dropAddress = item.drops?.[0] ? ((item.drops[0] as any).addressLine || 'Drop') : 'Drop';

        return (
            <TouchableOpacity style={styles.orderCard} onPress={() => handleOrderPress(item)}>
                <View style={styles.cardHeader}>
                    <View style={styles.serviceInfo}>
                        <Text style={styles.bookingCode}>#{item.bookingCode}</Text>
                        <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                            <Text style={[styles.statusText, { color: statusStyle.text }]}>
                                {item.status}
                            </Text>
                        </View>
                    </View>
                    <Text style={styles.priceText}>₹{Math.round(item.estimatedFare || 0)}</Text>
                </View>

                <View style={styles.orderBody}>
                    {item.riderName && (
                        <View style={styles.vehicleRow}>
                            <Ionicons name="person" size={14} color="#6B7280" />
                            <Text style={styles.vehicleName}> {item.riderName}</Text>
                        </View>
                    )}

                    <View style={styles.routeRow}>
                        <View style={styles.dotsColumn}>
                            <View style={styles.dotFilled} />
                            <View style={styles.dotLine} />
                            <View style={styles.dotOutline} />
                        </View>
                        <View style={styles.addressColumn}>
                            <Text style={styles.addressText} numberOfLines={1}>{pickupAddress}</Text>
                            <View style={{ height: 10 }} />
                            <Text style={styles.addressText} numberOfLines={1}>{dropAddress}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color="#D1D5DB" />
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.loadingText}>Loading orders...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>{t('myOrders')}</Text>
            </View>
            <FlatList
                data={orders}
                keyExtractor={item => item.id}
                renderItem={renderOrderItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        tintColor={Colors.primary}
                    />
                }
                ListEmptyComponent={() => (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="cube-outline" size={64} color="#D1D5DB" />
                        <Text style={styles.emptyTitle}>No bookings yet</Text>
                        <Text style={styles.emptySub}>Your booking history will appear here</Text>
                    </View>
                )}
            />
        </View>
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
        fontSize: 14,
        color: '#6B7280',
        fontWeight: '500',
    },
    header: {
        paddingTop: 60,
        paddingHorizontal: 20,
        paddingBottom: 20,
        backgroundColor: '#fff',
    },
    title: {
        fontSize: 24,
        fontWeight: '900',
        color: '#111827',
    },
    listContent: {
        padding: 16,
        paddingBottom: 100,
    },
    orderCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        paddingBottom: 12,
    },
    serviceInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    bookingCode: {
        fontSize: 14,
        fontWeight: '800',
        color: '#111827',
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    statusText: {
        fontSize: 10,
        fontWeight: '700',
        textTransform: 'uppercase',
    },
    priceText: {
        fontSize: 18,
        fontWeight: '900',
        color: '#111827',
    },
    orderBody: {
        gap: 12,
    },
    vehicleRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    vehicleName: {
        fontSize: 14,
        color: '#6B7280',
        fontWeight: '500',
    },
    routeRow: {
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center',
    },
    dotsColumn: {
        alignItems: 'center',
        paddingVertical: 4,
    },
    dotFilled: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: Colors.primary,
    },
    dotLine: {
        width: 2,
        flex: 1,
        backgroundColor: '#E5E7EB',
        marginVertical: 4,
    },
    dotOutline: {
        width: 8,
        height: 8,
        borderRadius: 4,
        borderWidth: 2,
        borderColor: '#EF4444',
    },
    addressColumn: {
        flex: 1,
    },
    addressText: {
        fontSize: 14,
        color: '#4B5563',
        fontWeight: '500',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 80,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#6B7280',
        marginTop: 16,
    },
    emptySub: {
        fontSize: 14,
        color: '#9CA3AF',
        marginTop: 4,
    },
});
