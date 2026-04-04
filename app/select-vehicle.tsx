import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Colors } from '../src/constants/Colors';
import { useBookingStore } from '../src/store/useBookingStore';

const VEHICLES = [
    { id: '1', name: '2 Wheeler', weight: '20 kg', time: '1 min', price: '₹70', distance: '40 KM', isRecommended: true, icon: 'bicycle' as const },
    { id: '2', name: 'Scooter', weight: '20 Kg', time: '3 mins', price: '₹79', isNew: true, icon: 'bicycle' as const },
    { id: '3', name: 'Mini 3W', weight: '50 Kg', time: '2 mins', price: '₹205', isNew: true, icon: 'car-outline' as const },
    { id: '4', name: 'E Loader', weight: '310 Kg', time: '13 mins', price: '₹348', icon: 'car-outline' as const },
    { id: '5', name: 'Tata Ace', weight: '750 Kg', time: '9 mins', price: '₹672', icon: 'car-outline' as const },
    { id: '6', name: '10ft Truck', weight: '1700 Kg', time: '66 mins', price: '₹1,139', isNew: true, icon: 'car-outline' as const },
    { id: '7', name: '14ft Truck', weight: '3500 Kg', time: '23 mins', price: '₹2,156', icon: 'car-outline' as const },
];

export default function SelectVehicleScreen() {
    const router = useRouter();
    const { t } = useTranslation();
    const { pickups, drops } = useBookingStore();
    const [selectedId, setSelectedId] = useState('1');

    const selectedVehicle = VEHICLES.find(v => v.id === selectedId) || VEHICLES[0];

    const getVehicleNameKey = (id: string) => {
        return id === '1' ? 'twoWheeler' : id === '2' ? 'scooter' : id === '3' ? 'mini3W' : id === '4' ? 'eLoader' : id === '5' ? 'tataAce' : id === '6' ? 'truck10ft' : 'truck14ft';
    };

    const handleProceed = () => {
        Alert.alert(t('bookingInitialized'), `${t('proceedWith', { name: t(getVehicleNameKey(selectedVehicle.id)) })}...`);
        router.replace('/home');
    };

    return (
        <View style={styles.container}>
            {/* Minimal Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <View style={styles.routePreview}>
                    <View style={styles.dotRow}>
                        <View style={[styles.dot, { backgroundColor: Colors.primary }]} />
                        <Text style={styles.routeText} numberOfLines={1}>
                            {pickups.length > 1 ? `${pickups.length} ${t('pickups')}` : `${t('pickupLabel')}: ${pickups[0]?.location?.name || '...'}`}
                        </Text>
                    </View>
                    <View style={styles.dotRow}>
                        <View style={[styles.dot, { backgroundColor: Colors.danger }]} />
                        <Text style={styles.routeText} numberOfLines={1}>
                            {drops.length > 1 ? `${drops.length} ${t('drops')}` : `${t('dropLabel')}: ${drops[0]?.location?.name || '...'}`}
                        </Text>
                    </View>
                </View>
                <TouchableOpacity onPress={() => router.push('/route-planner')} style={styles.editBtn}>
                    <Text style={styles.editBtnText}>{t('editRoute')}</Text>
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Hero Card */}
                <View style={styles.heroCard}>
                    <View style={styles.recommendedBadge}>
                        <Ionicons name="star" size={10} color="#fff" />
                        <Text style={styles.recommendedText}>{selectedVehicle.isRecommended ? t('recommended') : 'SELECTED'}</Text>
                    </View>

                    <View style={styles.heroBody}>
                        <View style={styles.heroIconWrap}>
                            <Ionicons name={selectedVehicle.icon} size={50} color="#111827" />
                        </View>
                        <View style={styles.heroInfo}>
                            <Text style={styles.heroName}>{t(getVehicleNameKey(selectedVehicle.id))}</Text>
                            <Text style={styles.heroSub}>
                                {selectedVehicle.weight} • {selectedVehicle.time}
                            </Text>
                            {selectedVehicle.distance && (
                                <View style={styles.distancePill}>
                                    <Ionicons name="navigate" size={10} color={Colors.primary} />
                                    <Text style={styles.distanceText}>{selectedVehicle.distance}</Text>
                                </View>
                            )}
                        </View>
                        <View style={styles.heroPriceCol}>
                            <Text style={styles.heroPrice}>{selectedVehicle.price}</Text>
                            <Text style={styles.heroCash}>{t('cashUpi')}</Text>
                        </View>
                    </View>
                </View>

                {/* Other Vehicles */}
                <Text style={styles.otherLabel}>{t('otherVehicles')}</Text>
                {VEHICLES.filter(v => v.id !== selectedId).map((item, index) => (
                    <Animated.View key={item.id} entering={FadeInDown.delay(index * 100)}>
                        <TouchableOpacity
                            style={styles.vehicleRow}
                            onPress={() => setSelectedId(item.id)}
                            activeOpacity={0.7}
                        >
                            <View style={styles.vehicleIconCircle}>
                                <Ionicons name={item.icon} size={24} color="#374151" />
                            </View>
                            <View style={styles.vehicleInfo}>
                                <View style={styles.nameRow}>
                                    <Text style={styles.vehicleName}>{t(getVehicleNameKey(item.id))}</Text>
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
                            <Text style={styles.vehiclePrice}>{item.price}</Text>
                        </TouchableOpacity>
                    </Animated.View>
                ))}
            </ScrollView>

            {/* Footer */}
            <View style={styles.footer}>
                <TouchableOpacity style={styles.proceedBtn} onPress={handleProceed}>
                    <Text style={styles.proceedText}>
                        {t('proceedWith', { name: t(getVehicleNameKey(selectedVehicle.id)) })}
                    </Text>
                    <Ionicons name="chevron-forward" size={20} color="#fff" />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F9FAFB' },
    header: {
        backgroundColor: '#fff',
        paddingTop: 60,
        paddingBottom: 20,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    backBtn: { marginRight: 15 },
    routePreview: { flex: 1, gap: 4 },
    dotRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    routeText: { fontSize: 13, color: '#374151', fontWeight: '600' },
    editBtn: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: '#F3F4F6',
        borderRadius: 8,
    },
    editBtnText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
    content: {
        padding: 20,
        paddingBottom: 40,
    },
    
    /* Hero Card */
    heroCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        borderWidth: 2,
        borderColor: Colors.primary,
        padding: 16,
        marginBottom: 24,
        position: 'relative',
        overflow: 'hidden',
    },
    recommendedBadge: {
        position: 'absolute',
        top: 0,
        right: 0,
        backgroundColor: '#064E3B',
        borderBottomLeftRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 5,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        zIndex: 1,
    },
    recommendedText: {
        color: '#fff',
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    heroBody: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
    },
    heroIconWrap: {
        width: 72,
        height: 72,
        borderRadius: 18,
        backgroundColor: '#F0FDF4',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    heroInfo: {
        flex: 1,
    },
    heroName: {
        fontSize: 18,
        fontWeight: '900',
        color: '#111827',
    },
    heroSub: {
        fontSize: 12,
        color: '#6B7280',
        marginTop: 3,
    },
    distancePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#F0FDF4',
        borderRadius: 20,
        paddingHorizontal: 8,
        paddingVertical: 3,
        alignSelf: 'flex-start',
        marginTop: 6,
        borderWidth: 1,
        borderColor: '#BBF7D0',
    },
    distanceText: {
        fontSize: 10,
        color: Colors.primary,
        fontWeight: '700',
    },
    heroPriceCol: {
        alignItems: 'flex-end',
    },
    heroPrice: {
        fontSize: 22,
        fontWeight: '900',
        color: '#111827',
    },
    heroCash: {
        fontSize: 10,
        color: '#9CA3AF',
        fontWeight: '600',
        marginTop: 2,
    },

    /* Other Vehicles */
    otherLabel: {
        fontSize: 11,
        fontWeight: '800',
        color: '#9CA3AF',
        letterSpacing: 1.2,
        marginBottom: 12,
    },
    vehicleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    vehicleIconCircle: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    vehicleInfo: {
        flex: 1,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    vehicleName: {
        fontSize: 15,
        fontWeight: '700',
        color: '#111827',
    },
    vehicleSub: {
        fontSize: 12,
        color: '#9CA3AF',
        marginTop: 2,
    },
    vehiclePrice: {
        fontSize: 16,
        fontWeight: '900',
        color: '#111827',
    },
    newBadge: {
        backgroundColor: Colors.primary,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    newBadgeText: {
        color: '#fff',
        fontSize: 8,
        fontWeight: '900',
    },

    /* Footer */
    footer: {
        padding: 20,
        paddingBottom: 40,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    proceedBtn: {
        backgroundColor: Colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingVertical: 18,
        borderRadius: 18,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    proceedText: { color: '#fff', fontSize: 18, fontWeight: '800' },
});
