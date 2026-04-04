import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const GREEN = '#22C55E';

const VEHICLES = [
    { id: '1', name: '2 Wheeler', weight: '20 kg', time: '1 min', price: '₹70', distance: '40 KM', isRecommended: true, icon: 'bicycle' as const },
    { id: '2', name: 'Scooter', weight: '20 Kg', time: '3 mins', price: '₹79', isNew: true, icon: 'bicycle' as const },
    { id: '3', name: 'Mini 3W', weight: '50 Kg', time: '2 mins', price: '₹205', isNew: true, icon: 'car-outline' as const },
    { id: '4', name: 'E Loader', weight: '310 Kg', time: '13 mins', price: '₹348', icon: 'car-outline' as const },
    { id: '5', name: 'Tata Ace', weight: '750 Kg', time: '9 mins', price: '₹672', icon: 'car-outline' as const },
    { id: '6', name: '10ft Truck', weight: '1700 Kg', time: '66 mins', price: '₹1,139', isNew: true, icon: 'car-outline' as const },
    { id: '7', name: '14ft Truck', weight: '3500 Kg', time: '23 mins', price: '₹2,156', icon: 'car-outline' as const },
];

interface Props {
    visible: boolean;
    onBook: (vehicle: typeof VEHICLES[0]) => void;
    onClose: () => void;
}

export default function VehicleSelectSheet({ visible, onBook, onClose }: Props) {
    const bottomSheetRef = useRef<BottomSheet>(null);
    const snapPoints = useMemo(() => ['90%'], []);
    const [selectedId, setSelectedId] = useState('1');

    const { t } = useTranslation();

    useEffect(() => {
        if (visible) {
            bottomSheetRef.current?.expand();
        } else {
            bottomSheetRef.current?.close();
        }
    }, [visible]);

    const handleSheetChange = useCallback((index: number) => {
        if (index === -1) onClose();
    }, [onClose]);

    const selectedVehicle = VEHICLES.find(v => v.id === selectedId) || VEHICLES[0];

    if (!visible) return null;

    return (
        <BottomSheet
            ref={bottomSheetRef}
            index={0}
            snapPoints={snapPoints}
            enablePanDownToClose
            onChange={handleSheetChange}
            backgroundStyle={styles.sheetBackground}
            handleIndicatorStyle={styles.handleIndicator}
        >
            <BottomSheetScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* Header */}
                <View style={styles.headerRow}>
                    <Text style={styles.sheetTitle}>{t('chooseVehicle')}</Text>
                    <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                        <Ionicons name="close" size={22} color="#6B7280" />
                    </TouchableOpacity>
                </View>

                {/* Hero Card */}
                <View style={styles.heroCard}>
                    <View style={styles.recommendedBadge}>
                        <Ionicons name="star" size={10} color="#fff" />
                        <Text style={styles.recommendedText}>{t('recommended')}</Text>
                    </View>

                    <View style={styles.heroBody}>
                        <View style={styles.heroIconWrap}>
                            <Ionicons name={selectedVehicle.icon} size={50} color="#111827" />
                        </View>
                        <View style={styles.heroInfo}>
                            <Text style={styles.heroName}>{t(selectedVehicle.id === '1' ? 'twoWheeler' : selectedVehicle.id === '2' ? 'scooter' : selectedVehicle.id === '3' ? 'mini3W' : selectedVehicle.id === '4' ? 'eLoader' : selectedVehicle.id === '5' ? 'tataAce' : selectedVehicle.id === '6' ? 'truck10ft' : 'truck14ft')}</Text>
                            <Text style={styles.heroSub}>
                                {selectedVehicle.weight} • {selectedVehicle.time}
                            </Text>
                            {selectedVehicle.distance && (
                                <View style={styles.distancePill}>
                                    <Ionicons name="navigate" size={10} color={GREEN} />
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
                {VEHICLES.filter(v => v.id !== selectedId).map((item) => (
                    <TouchableOpacity
                        key={item.id}
                        style={styles.vehicleRow}
                        onPress={() => setSelectedId(item.id)}
                    >
                        <View style={styles.vehicleIconCircle}>
                            <Ionicons name={item.icon} size={24} color="#374151" />
                        </View>
                        <View style={styles.vehicleInfo}>
                            <View style={styles.nameRow}>
                                <Text style={styles.vehicleName}>{t(item.id === '1' ? 'twoWheeler' : item.id === '2' ? 'scooter' : item.id === '3' ? 'mini3W' : item.id === '4' ? 'eLoader' : item.id === '5' ? 'tataAce' : item.id === '6' ? 'truck10ft' : 'truck14ft')}</Text>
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
                ))}
            </BottomSheetScrollView>

            {/* Fixed Book Button */}
            <View style={styles.bookFooter}>
                <TouchableOpacity
                    style={styles.bookBtn}
                    onPress={() => onBook(selectedVehicle)}
                >
                    <Text style={styles.bookText}>{t('bookVehicle', { name: t(selectedVehicle.id === '1' ? 'twoWheeler' : selectedVehicle.id === '2' ? 'scooter' : selectedVehicle.id === '3' ? 'mini3W' : selectedVehicle.id === '4' ? 'eLoader' : selectedVehicle.id === '5' ? 'tataAce' : selectedVehicle.id === '6' ? 'truck10ft' : 'truck14ft') })}</Text>
                    <Ionicons name="arrow-forward" size={20} color="#fff" style={{ marginLeft: 8 }} />
                </TouchableOpacity>
            </View>
        </BottomSheet>
    );
}

const styles = StyleSheet.create({
    sheetBackground: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 25,
    },
    handleIndicator: {
        backgroundColor: '#D1D5DB',
        width: 40,
    },
    content: {
        paddingHorizontal: 20,
        paddingBottom: 100,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        marginTop: 8,
    },
    sheetTitle: {
        fontSize: 20,
        fontWeight: '900',
        color: '#111827',
    },
    closeBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },

    /* Hero Card */
    heroCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        borderWidth: 2,
        borderColor: GREEN,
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
        color: GREEN,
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
        backgroundColor: GREEN,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    newBadgeText: {
        color: '#fff',
        fontSize: 8,
        fontWeight: '900',
    },

    /* Book Button Footer */
    bookFooter: {
        padding: 16,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    bookBtn: {
        backgroundColor: GREEN,
        borderRadius: 16,
        paddingVertical: 18,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    bookText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '800',
    },
});
