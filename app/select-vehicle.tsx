import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBookingStore } from '../src/store/useBookingStore';

const GREEN = '#22C55E';

const VEHICLES = [
    { id: '1', name: 'Tatamagic', category: 'Small Truck', weight: '500 Kg', time: '5 mins', price: '₹150', icon: 'car-outline' },
    { id: '2', name: '8 Ft', category: 'Small Truck', weight: '1000 Kg', time: '8 mins', price: '₹250', icon: 'car-outline' },
    { id: '3', name: '3 Wheeler', category: '3 Wheeler', weight: '500 Kg', time: '3 mins', price: '₹120', icon: 'bicycle' },
    { id: '4', name: '8 Ft', category: 'Pickup', weight: '1500 Kg', time: '12 mins', price: '₹450', icon: 'car-outline' },
    { id: '5', name: 'Tata 407', category: 'Truck', weight: '2500 Kg', time: '15 mins', price: '₹800', icon: 'bus-outline' },
    { id: '6', name: '14 Ft', category: 'Truck', weight: '4000 Kg', time: '20 mins', price: '₹1200', icon: 'bus-outline' },
    { id: '7', name: '22 Ft', category: 'Trailer', weight: '10000 Kg', time: '30 mins', price: '₹3500', icon: 'bus-outline' },
    { id: '8', name: '2 Wheeler', category: '2 Wheeler', weight: '20 Kg', time: '2 mins', price: '₹40', icon: 'bicycle', isRecommended: true },
];

export default function SelectVehicleScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { pickups, drops, selectedVehicle: storeSelectedVehicle, setSelectedVehicle } = useBookingStore();
    const [selectedId, setSelectedId] = useState(storeSelectedVehicle?.id || '1');

    const selectedVehicle = VEHICLES.find(v => v.id === selectedId) || VEHICLES[0];

    const handleSelect = (id: string) => {
        setSelectedId(id);
        const vehicle = VEHICLES.find(v => v.id === id);
        if (vehicle) setSelectedVehicle(vehicle);
    };

    const renderVehicleItem = (item: typeof VEHICLES[0]) => {
        if (item.isRecommended && item.id === selectedId) return null;

        return (
            <TouchableOpacity
                key={item.id}
                style={[styles.vehicleRow, selectedId === item.id && styles.selectedRow]}
                onPress={() => handleSelect(item.id)}
            >
                <View style={styles.vehicleIconPlaceholder}>
                    <Ionicons name={item.icon as any} size={24} color="#000" />
                </View>
                <View style={styles.vehicleInfo}>
                    <View style={styles.nameRow}>
                        <Text style={styles.vehicleName}>{item.name}</Text>
                        <Text style={styles.categoryBadge}>{item.category}</Text>
                    </View>
                    <Text style={styles.vehicleSub}>{item.weight} • {item.time}</Text>
                </View>
                <Text style={styles.vehiclePrice}>{item.price}</Text>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtnCircle}>
                    <Ionicons name="chevron-back" size={24} color="#000" />
                </TouchableOpacity>
                <View style={styles.routeSummary}>
                    <View style={styles.routeHeader}>
                        <View style={[styles.dot, { backgroundColor: '#22C55E' }]} />
                        <Text style={styles.routeLabel}>PickUp</Text>
                    </View>
                    <Text style={styles.routeAddr} numberOfLines={1}>{pickups[0]?.location?.address || 'Not set'}</Text>
                </View>
                <View style={styles.routeSummary}>
                    <View style={styles.routeHeader}>
                        <View style={[styles.dot, { backgroundColor: '#EF4444' }]} />
                        <Text style={styles.routeLabel}>Drop</Text>
                    </View>
                    <Text style={styles.routeAddr} numberOfLines={1}>{drops[drops.length - 1]?.location?.address || 'Not set'}</Text>
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Location Card with Multiple Pickups and Drops */}
                <View style={styles.locationCard}>
                    {/* Render Pickups */}
                    {pickups.map((p, index) => (
                        <View key={p.id}>
                            <View style={styles.locRow}>
                                <View style={[styles.dot, { backgroundColor: '#22C55E' }]} />
                                <View style={styles.locTextCol}>
                                    <Text style={styles.locName}>{index === 0 ? 'PickUp Location' : `Pickup ${index + 1}`}</Text>
                                    <Text style={styles.locAddr}>{p.location?.address || 'Not set'}</Text>
                                </View>
                            </View>
                            <View style={styles.connector} />
                        </View>
                    ))}

                    {/* Render Drops */}
                    {drops.map((d, index) => (
                        <View key={d.id}>
                            <View style={styles.locRow}>
                                <View style={[styles.dot, { backgroundColor: '#EF4444' }]} />
                                <View style={styles.locTextCol}>
                                    <Text style={styles.locName}>{index === 0 ? 'Drop Location' : `Stop ${index + 1}`}</Text>
                                    <Text style={styles.locAddr}>{d.location?.address || 'Not set'}</Text>
                                </View>
                            </View>
                            {index < drops.length - 1 && <View style={styles.connector} />}
                        </View>
                    ))}

                    <View style={styles.actionRow}>
                        <TouchableOpacity style={styles.textBtn} onPress={() => router.push('/route-planner')}>
                            <Ionicons name="add-circle-outline" size={16} color="#22C55E" />
                            <Text style={styles.textBtnTitle}>Add Stop</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.textBtn} onPress={() => router.push('/route-planner')}>
                            <Ionicons name="create-outline" size={16} color="#22C55E" />
                            <Text style={styles.textBtnTitle}>Edit Route</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Hero Selected Vehicle Section */}
                <View style={styles.heroCard}>
                    <View style={styles.discountBadge}>
                        <Ionicons name="pricetag" size={12} color="#fff" />
                        <Text style={styles.discountText}>BEST VALUE</Text>
                    </View>

                    <View style={styles.heroImageArea}>
                        <Ionicons name={selectedVehicle.icon as any} size={100} color={GREEN} style={styles.heroImage} />
                    </View>

                    <View style={styles.heroFooter}>
                        <View style={styles.heroInfo}>
                            <View style={styles.nameRow}>
                                <Text style={styles.heroName}>{selectedVehicle.name}</Text>
                                <View style={styles.ecoBadge}>
                                    <Text style={styles.ecoText}>ECO</Text>
                                </View>
                            </View>
                            <Text style={styles.heroSub}>{selectedVehicle.weight} • {selectedVehicle.time}</Text>
                        </View>
                        <View style={styles.heroPriceCol}>
                            <Text style={styles.heroPrice}>{selectedVehicle.price}</Text>
                            <Text style={styles.taxText}>Inc. Taxes</Text>
                        </View>
                    </View>
                </View>

                {/* Other Vehicles List */}
                <View style={styles.otherVehicles}>
                    {VEHICLES.filter(v => v.id !== selectedId).map(item => renderVehicleItem(item))}
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.proceedBtn}
                    onPress={() => alert('Booking Initialized!')}
                >
                    <Text style={styles.proceedText}>Proceed With {selectedVehicle.name}</Text>
                    <Ionicons name="arrow-forward" size={20} color="#fff" style={{ marginLeft: 10 }} />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingBottom: 20,
        backgroundColor: '#fff',
        gap: 12,
    },
    backBtnCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    routeSummary: {
        flex: 1,
    },
    routeHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    routeLabel: {
        fontSize: 10,
        fontWeight: '700',
        color: '#9CA3AF',
        textTransform: 'uppercase',
    },
    routeAddr: {
        fontSize: 11,
        fontWeight: '600',
        color: '#111827',
        marginTop: 2,
    },
    locationCard: {
        backgroundColor: '#fff',
        margin: 16,
        borderRadius: 16,
        padding: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
    },
    locRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    locTextCol: {
        flex: 1,
        marginLeft: 12,
    },
    locName: {
        fontSize: 12,
        color: '#9CA3AF',
    },
    locAddr: {
        fontSize: 13,
        fontWeight: '600',
        color: '#111827',
        marginTop: 2,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    connector: {
        width: 1,
        height: 20,
        backgroundColor: '#E5E7EB',
        marginLeft: 3.5,
        marginVertical: 4,
    },
    actionRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginTop: 16,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    textBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    textBtnTitle: {
        fontSize: 12,
        fontWeight: '700',
        color: '#22C55E',
    },
    heroCard: {
        backgroundColor: '#fff',
        marginHorizontal: 16,
        borderRadius: 24,
        borderWidth: 2,
        borderColor: GREEN,
        padding: 20,
        position: 'relative',
        overflow: 'hidden',
        elevation: 8,
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
    },
    discountBadge: {
        position: 'absolute',
        top: 0,
        right: 0,
        backgroundColor: GREEN,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderBottomLeftRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        zIndex: 1,
    },
    discountText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '700',
    },
    heroImageArea: {
        alignItems: 'center',
        paddingVertical: 10,
    },
    distanceTag: {
        position: 'absolute',
        top: 20,
        backgroundColor: '#F0FDF4',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#22C55E',
    },
    distanceText: {
        fontSize: 10,
        color: '#22C55E',
        fontWeight: '700',
    },
    heroImage: {
        marginTop: 10,
    },
    heroFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        marginTop: 10,
    },
    heroInfo: {
        flex: 1,
    },
    heroName: {
        fontSize: 20,
        fontWeight: '900',
        color: '#111827',
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    heroSub: {
        fontSize: 12,
        color: '#6B7280',
        marginTop: 2,
    },
    heroPrice: {
        fontSize: 24,
        fontWeight: '900',
        color: '#111827',
    },
    heroPriceCol: {
        alignItems: 'flex-end',
    },
    cashText: {
        fontSize: 8,
        color: '#6B7280',
        fontWeight: '700',
    },
    otherVehicles: {
        marginHorizontal: 16,
        marginTop: 20,
        marginBottom: 100,
    },
    vehicleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    selectedRow: {
        backgroundColor: '#F0FDF4',
        borderRadius: 12,
        paddingHorizontal: 10,
        borderBottomWidth: 0,
    },
    vehicleIconPlaceholder: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    vehicleInfo: {
        flex: 1,
        marginLeft: 12,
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
    categoryBadge: {
        fontSize: 10,
        color: '#6B7280',
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        marginLeft: 8,
        textTransform: 'uppercase',
        fontWeight: '700',
    },
    newBadge: {
        backgroundColor: '#22C55E',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        marginLeft: 8,
    },
    newBadgeText: {
        color: '#fff',
        fontSize: 8,
        fontWeight: '900',
    },
    ecoBadge: {
        backgroundColor: '#F0FDF4',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    ecoText: {
        fontSize: 8,
        color: GREEN,
        fontWeight: '900',
    },
    taxText: {
        fontSize: 9,
        color: '#9CA3AF',
        fontWeight: '700',
        marginTop: 2,
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 16,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
    },
    proceedBtn: {
        backgroundColor: GREEN,
        borderRadius: 18,
        paddingVertical: 20,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        elevation: 6,
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    proceedText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    }
});
