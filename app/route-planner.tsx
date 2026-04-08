import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState, useEffect } from 'react';
import * as Location from 'expo-location';
import { useTranslation } from 'react-i18next';
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import { Colors } from '../src/constants/Colors';
import LocationCard from '../src/features/booking/components/LocationCard';
import { useBookingStore } from '../src/store/useBookingStore';
import { reverseGeocode } from '../src/services/olaMapsApi';

export default function RoutePlannerScreen() {
    const router = useRouter();
    const { t } = useTranslation();
    const { 
        pickups, 
        drops, 
        setAddressSheetType, 
        setActiveAddressId, 
        activeAddressId,
        addPickup, 
        addDrop,
        setPickups,
    } = useBookingStore();

    useEffect(() => {
        const fetchCurrentLocationForPickup = async () => {
            if (pickups.length > 0 && pickups[0].location === null) {
                try {
                    const { status } = await Location.requestForegroundPermissionsAsync();
                    if (status === 'granted') {
                        const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
                        const result = await reverseGeocode(location.coords.latitude, location.coords.longitude);
                        if (result) {
                            const newPickups = [...pickups];
                            newPickups[0] = {
                                ...newPickups[0],
                                location: {
                                    name: result.name || 'Current Location',
                                    address: result.address,
                                    lat: location.coords.latitude,
                                    lng: location.coords.longitude,
                                }
                            };
                            setPickups(newPickups);
                        }
                    }
                } catch (e) {
                    console.log('Error auto-fetching location:', e);
                }
            }
        };

        fetchCurrentLocationForPickup();
    }, []);

    const handleLocationPress = (id: string, type: 'pickup' | 'drop') => {
        setAddressSheetType(type);
        setActiveAddressId(id);
        router.push('/drop');
    };

    const handleConfirmRoute = () => {
        // Validate if at least one pickup and one drop are set
        const hasPickup = pickups.some(p => p.location !== null);
        const hasDrop = drops.some(d => d.location !== null);

        if (!hasPickup || !hasDrop) {
            alert(t('setBothLocations'));
            return;
        }

        router.push('/select-vehicle');
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={24} color="#111" />
                </TouchableOpacity>
                <View>
                    <Text style={styles.title}>{t('planYourRoute')}</Text>
                    <Text style={styles.subtitle}>{t('routeSub')}</Text>
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                {/* Pickup Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>{t('pickupPoint')}</Text>
                    {pickups.map((p, idx) => (
                        <LocationCard
                            key={p.id}
                            entry={p}
                            index={idx}
                            type="pickup"
                            onPress={() => handleLocationPress(p.id, 'pickup')}
                            showBottomConnector={idx < pickups.length - 1 || drops.length > 0}
                        />
                    ))}
                    <TouchableOpacity style={styles.addBtn} onPress={addPickup}>
                        <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
                        <Text style={styles.addBtnText}>{t('addStop')}</Text>
                    </TouchableOpacity>
                </View>

                {/* Drop Section */}
                <View style={[styles.section, { marginTop: 20 }]}>
                    <Text style={styles.sectionLabel}>{t('dropPoint')}</Text>
                    {drops.map((d, idx) => (
                        <LocationCard
                            key={d.id}
                            entry={d}
                            index={idx}
                            type="drop"
                            onPress={() => handleLocationPress(d.id, 'drop')}
                            showBottomConnector={idx < drops.length - 1}
                        />
                    ))}
                    <TouchableOpacity style={styles.addBtn} onPress={addDrop}>
                        <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
                        <Text style={styles.addBtnText}>{t('addStop')}</Text>
                    </TouchableOpacity>
                </View>
                {/* Quick Select Grid */}
                <View style={styles.quickSelectSection}>
                    <Text style={styles.quickSelectTitle}>{t('quickSelect')}</Text>
                    <View style={styles.grid}>
                        <TouchableOpacity 
                            style={styles.gridItem}
                            onPress={() => {
                                // Default to first pickup if nothing else is active
                                if (!activeAddressId) {
                                    setAddressSheetType('pickup');
                                    setActiveAddressId(pickups[0].id);
                                }
                                router.push({ pathname: '/select-on-map', params: { returnTo: 'address-details' } });
                            }}
                        >
                            <Ionicons name="map-outline" size={24} color={Colors.primary} />
                            <Text style={styles.gridText}>{t('selectOnMap')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.gridItem}>
                            <Ionicons name="bookmark-outline" size={24} color={Colors.primary} />
                            <Text style={styles.gridText}>{t('savedAddresses')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>

            {/* Footer Action */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.confirmBtn}
                    onPress={handleConfirmRoute}
                >
                    <Text style={styles.confirmText}>{t('confirmRoute')}</Text>
                    <Ionicons name="checkmark-circle" size={20} color="#fff" />
                </TouchableOpacity>
            </View>

        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 60,
        paddingBottom: 20,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    backBtn: { marginRight: 15 },
    title: { fontSize: 22, fontWeight: '800', color: '#111' },
    subtitle: { fontSize: 14, color: '#6B7280', marginTop: 2 },
    scroll: { padding: 20 },
    section: { marginBottom: 10 },
    sectionLabel: { fontSize: 12, fontWeight: '800', color: '#9CA3AF', letterSpacing: 1, marginBottom: 15 },
    addBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 12,
        paddingHorizontal: 15,
        backgroundColor: '#F0FDF4',
        borderRadius: 12,
        marginTop: 10,
        alignSelf: 'flex-start',
    },
    addBtnText: { color: Colors.primary, fontWeight: '700', fontSize: 14 },
    quickSelectSection: { marginTop: 30 },
    quickSelectTitle: { fontSize: 16, fontWeight: '700', color: '#111', marginBottom: 15 },
    grid: { flexDirection: 'row', gap: 15 },
    gridItem: {
        flex: 1,
        backgroundColor: '#F9FAFB',
        padding: 20,
        borderRadius: 20,
        alignItems: 'center',
        gap: 10,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    gridText: { fontSize: 14, fontWeight: '600', color: '#374151' },
    footer: {
        padding: 20,
        paddingBottom: 40,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    confirmBtn: {
        backgroundColor: Colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingVertical: 18,
        borderRadius: 18,
    },
    confirmText: { color: '#fff', fontSize: 18, fontWeight: '800' },
});