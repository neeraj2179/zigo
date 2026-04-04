import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Colors } from '../constants/Colors';

const MOCK_ORDERS = [
    {
        id: '1',
        serviceKey: 'twoWheeler',
        statusKey: 'completed',
        date: '21 Mar, 10:30 AM',
        price: '₹145',
        pickup: 'Home, Sector 62',
        drop: 'Office, Cyber City',
    },
    {
        id: '2',
        serviceKey: 'threeWheeler',
        statusKey: 'inProgress',
        date: '21 Mar, 12:45 PM',
        price: '₹280',
        pickup: 'Mall of India',
        drop: 'Sector 18 Metro',
    },
    {
        id: '3',
        serviceKey: 'twoWheeler',
        statusKey: 'cancelled',
        date: '20 Mar, 04:15 PM',
        price: '₹199',
        pickup: 'Koramangala, Bangalore',
        drop: 'HSR Layout, Bangalore',
    }
];

export default function OrdersView() {
    const { t } = useTranslation();

    const renderOrderItem = ({ item }: { item: typeof MOCK_ORDERS[0] }) => (
        <View style={styles.orderCard}>
            <View style={styles.cardHeader}>
                <View style={styles.serviceInfo}>
                    <Text style={styles.serviceName}>{t(item.serviceKey)}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: item.statusKey === 'completed' ? '#DCFCE7' : item.statusKey === 'inProgress' ? '#FEF9C3' : '#FEE2E2' }]}>
                        <Text style={[styles.statusText, { color: item.statusKey === 'completed' ? '#166534' : item.statusKey === 'inProgress' ? '#854D0E' : '#991B1B' }]}>
                            {t(item.statusKey)}
                        </Text>
                    </View>
                </View>
                <Text style={styles.priceText}>{item.price}</Text>
            </View>

            <View style={styles.orderBody}>
                <View style={styles.vehicleRow}>
                    <Text style={styles.vehicleName}>{item.date}</Text>
                </View>

                <View style={styles.routeRow}>
                    <View style={styles.dotsColumn}>
                        <View style={styles.dotFilled} />
                        <View style={styles.dotLine} />
                        <View style={styles.dotOutline} />
                    </View>
                    <View style={styles.addressColumn}>
                        <Text style={styles.addressText} numberOfLines={1}>{item.pickup}</Text>
                        <View style={{ height: 10 }} />
                        <Text style={styles.addressText} numberOfLines={1}>{item.drop}</Text>
                    </View>
                </View>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>{t('myOrders')}</Text>
            </View>
            <FlatList
                data={MOCK_ORDERS}
                keyExtractor={item => item.id}
                renderItem={renderOrderItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FA',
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
    serviceName: {
        fontSize: 16,
        fontWeight: '900',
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
});
