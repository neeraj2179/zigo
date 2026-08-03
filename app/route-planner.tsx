import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import { Colors } from '../src/constants/Colors';
import { reverseGeocode } from '../src/services/olaMapsApi';
import { customerApi, SavedAddress } from '../src/services/customerApi';
import { bookingApi } from '../src/services/bookingApi';
import { useBookingStore } from '../src/store/useBookingStore';

export default function RoutePlannerScreen() {
    const router = useRouter();
    const { t } = useTranslation();
    const {
        pickups,
        drops,
        setAddressSheetType,
        setActiveAddressId,
        addPickup,
        addDrop,
        removePickup,
        removeDrop,
        setPickups,
        setDrops,
        setClusterInfo,
    } = useBookingStore();

    const [isAutoLocating, setIsAutoLocating] = useState(false);
    const [loadingCluster, setLoadingCluster] = useState(false);
    
    const [recentLocations, setRecentLocations] = useState<any[]>([]);
    const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);

    useEffect(() => {
        const fetchInitial = async () => {
            try {
                const [savedRes, recentRes] = await Promise.all([
                    customerApi.getSavedAddresses(),
                    bookingApi.getRecentLocations(5)
                ]);
                if (savedRes) setSavedAddresses(Array.isArray(savedRes) ? savedRes : []);
                if (recentRes) setRecentLocations(Array.isArray(recentRes) ? recentRes : []);
            } catch (err) {
                console.error('Error fetching locations:', err);
            }
        };
        fetchInitial();
    }, []);

    useEffect(() => {
        const fetchCurrentLocationForPickup = async () => {
            if (!isAutoLocating && pickups.length > 0 && pickups[0].id === 'p1' && pickups[0].location === null) {
                setIsAutoLocating(true);
                try {
                    const { status } = await Location.getForegroundPermissionsAsync();
                    let finalStatus = status;
                    if (status !== 'granted') {
                        const { status: reqStatus } = await Location.requestForegroundPermissionsAsync();
                        finalStatus = reqStatus;
                    }

                    if (finalStatus === 'granted') {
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
                } finally {
                    setIsAutoLocating(false);
                }
            }
        };

        fetchCurrentLocationForPickup();
    }, [pickups]);

    const handleLocationPress = (id: string, type: 'pickup' | 'drop') => {
        setAddressSheetType(type);
        setActiveAddressId(id);
        router.push('/drop');
    };

    const handleConfirmRoute = async () => {
        const pickupLoc = pickups[0]?.location;
        const hasPickup = !!pickupLoc;
        const hasDrop = drops.some(d => d.location !== null);

        if (!hasPickup || !hasDrop) {
            alert(t('setBothLocations') || 'Please set both pickup and drop locations');
            return;
        }

        try {
            setLoadingCluster(true);
            const res = await customerApi.getAvailableServices(pickupLoc.lat, pickupLoc.lng);
            if (res && res.clusterId) {
                setClusterInfo({
                    clusterId: res.clusterId,
                    clusterName: res.clusterName || '',
                    zoneName: res.zoneName || '',
                    cityName: res.cityName || '',
                    stateName: res.stateName || '',
                });
                router.push('/select-vehicle');
            } else {
                alert('Service not available in your pickup location.');
            }
        } catch (err: any) {
            alert(err.message || 'Failed to check service availability.');
        } finally {
            setLoadingCluster(false);
        }
    };

    const renderTimelineRow = (
        iconColor: string,
        item: { id: string, location: any, details?: any },
        onPress: () => void,
        isLast: boolean,
        placeholder: string,
        typeLabel: string,
        onAdd?: () => void,
        onRemove?: () => void,
        number?: number
    ) => {
        const hasLocation = !!item.location;
        const address = item.location?.address || item.location?.name || "";

        return (
            <View style={styles.timelineRow}>
                <View style={styles.timelineIconCol}>
                    <View style={styles.pinContainer}>
                        <View style={[styles.mainPin, { backgroundColor: iconColor }]}>
                            {number ? (
                                <Text style={styles.pinNumber}>{number}</Text>
                            ) : (
                                <View style={styles.pickupDot} />
                            )}
                        </View>
                        <View style={[styles.pinPointer, { backgroundColor: iconColor }]} />
                    </View>
                    {!isLast && <View style={styles.timelineLine} />}
                </View>

                <TouchableOpacity style={styles.timelineInputBox} onPress={onPress}>
                    <View style={styles.cardContent}>
                        {hasLocation ? (
                            <View>
                                {(item.details?.name || item.details?.mobile) && (
                                    <Text style={styles.contactText} numberOfLines={1}>
                                        {item.details.name}{item.details.name && item.details.mobile ? ' · ' : ''}{item.details.mobile}
                                    </Text>
                                )}
                                <Text style={styles.addressText} numberOfLines={1}>
                                    {address}
                                </Text>
                            </View>
                        ) : (
                            <Text style={styles.timelinePlaceholder}>
                                {placeholder}
                            </Text>
                        )}
                    </View>

                    <View style={styles.reorderHandle}>
                        <Ionicons name="reorder-two-outline" size={24} color="#D1D5DB" />
                    </View>
                </TouchableOpacity>

                <View style={styles.actionBlock}>
                    {onRemove && (
                        <TouchableOpacity onPress={onRemove} style={styles.plusMinBtn}>
                            <Ionicons name="remove-circle-outline" size={22} color="#EF4444" />
                        </TouchableOpacity>
                    )}
                    {onAdd && (
                        <TouchableOpacity onPress={() => {
                            onAdd();
                            router.push('/add-stops');
                        }} style={styles.plusMinBtn}>
                            <Ionicons name="add-circle-outline" size={22} color={Colors.primary} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.title}>Choose your location(s)</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

                {/* Timeline Box */}
                <View style={styles.timelineContainer}>
                    {/* Pickups */}
                    {pickups.map((p, idx) => {
                        const isLastPickup = idx === pickups.length - 1;
                        const showLine = !isLastPickup || drops.length > 0;

                        const typeLabel = pickups.length > 1 ? `Pickup ${idx + 1}` : "Pickup";
                        const placeholder = `Where is your ${typeLabel.toLowerCase()}?`;

                        return (
                            <React.Fragment key={p.id}>
                                {renderTimelineRow(
                                    "#10B981", // Solid Green
                                    p,
                                    () => handleLocationPress(p.id, 'pickup'),
                                    !showLine,
                                    placeholder,
                                    typeLabel,
                                    undefined, // no multiple pickups allowed
                                    pickups.length > 1 ? () => removePickup(p.id) : undefined,
                                    idx + 1
                                )}
                            </React.Fragment>
                        );
                    })}

                    {/* Drops */}
                    {drops.map((d, idx) => {
                        const isLastDrop = idx === drops.length - 1;

                        const typeLabel = drops.length > 1 ? `Stop ${idx + 1}` : "Drop Off";
                        const placeholder = `Where is your ${typeLabel.toLowerCase()}?`;

                        return (
                            <React.Fragment key={d.id}>
                                {renderTimelineRow(
                                    "#EF4444", // More vibrant red
                                    d,
                                    () => handleLocationPress(d.id, 'drop'),
                                    isLastDrop,
                                    placeholder,
                                    typeLabel,
                                    isLastDrop ? addDrop : undefined,
                                    drops.length > 1 ? () => removeDrop(d.id) : undefined,
                                    idx + 1
                                )}
                            </React.Fragment>
                        );
                    })}
                </View>

                {/* Quick Selection Options Row */}
                <View style={styles.quickSelectRow}>
                    <TouchableOpacity style={styles.quickBtn} onPress={() => router.push({ pathname: '/select-on-map', params: { returnTo: 'address-details' } })}>
                        <Ionicons name="map-outline" size={18} color={Colors.primary} />
                        <Text style={[styles.quickBtnText, { color: Colors.primary }]}>Select on map</Text>
                    </TouchableOpacity>
                    <View style={styles.quickDivider} />
                    <TouchableOpacity style={styles.quickBtn} onPress={() => router.push('/saved-addresses')}>
                        <Ionicons name="heart" size={18} color={Colors.primary} />
                        <Text style={[styles.quickBtnText, { color: Colors.primary }]}>Saved Address</Text>
                    </TouchableOpacity>
                </View>

                {/* Saved Places */}
                {savedAddresses.length > 0 && (
                    <View style={styles.recentsSection}>
                        <Text style={styles.recentsTitle}>{t('savedPlaces', 'Saved Places')}</Text>

                        {savedAddresses.map((item, index) => (
                            <TouchableOpacity key={item.id || index} style={styles.recentItem} onPress={() => {
                                const loc = { name: item.label, address: item.addressLine, lat: item.latitude, lng: item.longitude };
                                
                                setDrops(prev => {
                                    const newDrops = [...prev];
                                    const lastIdx = newDrops.length - 1;
                                    newDrops[lastIdx] = { ...newDrops[lastIdx], location: loc };
                                    return newDrops;
                                });
                            }}>
                                <View style={styles.recentIcon}>
                                    <Ionicons name="heart" size={18} color="#6B7280" />
                                </View>
                                <View style={styles.recentTextCol}>
                                    <Text style={styles.recentName}>{item.label}</Text>
                                    <Text style={styles.recentSub} numberOfLines={1}>{item.addressLine}</Text>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                {/* Recents */}
                {recentLocations.length > 0 && (
                    <View style={[styles.recentsSection, { marginTop: savedAddresses.length > 0 ? 20 : 0 }]}>
                        <Text style={styles.recentsTitle}>Recent Search</Text>

                        {recentLocations.map((item, index) => (
                            <TouchableOpacity key={item.id || index} style={styles.recentItem} onPress={() => {
                                const loc = { name: item.addressLine.split(',')[0] || 'Recent', address: item.addressLine, lat: item.latitude, lng: item.longitude };
                                
                                const lastDrop = drops[drops.length - 1];
                                setAddressSheetType('drop');
                                setActiveAddressId(lastDrop.id);

                                setDrops(prev => {
                                    const newDrops = [...prev];
                                    const lastIdx = newDrops.length - 1;
                                    newDrops[lastIdx] = { ...newDrops[lastIdx], location: loc };
                                    return newDrops;
                                });
                                
                                router.push('/address-details');
                            }}>
                                <View style={styles.recentIcon}>
                                    <Ionicons name="time-outline" size={18} color="#6B7280" />
                                </View>
                                <View style={styles.recentTextCol}>
                                    <Text style={styles.recentName}>{item.addressLine.split(',')[0] || item.kind || 'Recent'}</Text>
                                    <Text style={styles.recentSub} numberOfLines={1}>{item.addressLine}</Text>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.confirmBtn, loadingCluster && { opacity: 0.7 }]}
                    onPress={handleConfirmRoute}
                    disabled={loadingCluster}
                >
                    <Text style={styles.confirmText}>
                        {loadingCluster ? 'Checking availability...' : 'Confirm & Proceed'}
                    </Text>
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
    title: { fontSize: 18, fontWeight: '700', color: '#111' },

    scroll: { paddingBottom: 40 },

    // Timeline Structure
    timelineContainer: {
        marginVertical: 15,
        marginHorizontal: 12,
        paddingHorizontal: 10,
        paddingVertical: 12,
        backgroundColor: '#fff',
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#E5E7EB',
    },
    timelineRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        minHeight: 50,
    },
    timelineIconCol: {
        alignItems: 'center',
        width: 24,
    },
    timelineLine: {
        width: 2,
        flex: 1,
        backgroundColor: '#D1D5DB',
        marginVertical: 4,
        borderStyle: 'dashed',
    },
    timelineInputBox: {
        flex: 1,
        minHeight: 52,
        backgroundColor: '#fff',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#F3F4F6',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        marginHorizontal: 6,
        marginBottom: 10,
    },
    timelinePlaceholder: {
        fontSize: 14,
        color: '#9CA3AF',
        fontWeight: '500',
        flex: 1,
    },
    cardContent: {
        flex: 1,
        justifyContent: 'center',
        paddingVertical: 8,
    },
    typeLabel: {
        fontSize: 10,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 2,
    },
    addressText: {
        fontSize: 13,
        color: '#6B7280',
        fontWeight: '500',
    },
    contactText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#111',
        marginBottom: 1,
    },
    pinContainer: {
        alignItems: 'center',
        width: 24,
        height: 32,
    },
    mainPin: {
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
    },
    pinPointer: {
        width: 14,
        height: 14,
        transform: [{ rotate: '45deg' }],
        marginTop: -10,
        zIndex: 1,
        borderRadius: 2,
    },
    pinNumber: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '900',
    },
    pickupDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#fff',
    },
    reorderHandle: {
        marginLeft: 8,
    },
    actionBlock: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 48,
    },
    plusMinBtn: {
        padding: 2,
    },

    // Quick Actions Row
    quickSelectRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
        marginBottom: 24,
    },
    quickBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        gap: 8,
    },
    quickBtnText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#4B5563',
    },
    quickDivider: {
        width: 1,
        height: 24,
        backgroundColor: '#D1D5DB',
        marginHorizontal: 10,
    },

    // Recents
    recentsSection: {
        paddingHorizontal: 20,
    },
    recentsTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#111',
        marginBottom: 12,
    },
    recentItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    recentIcon: {
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
    },
    recentTextCol: {
        flex: 1,
        paddingHorizontal: 12,
    },
    recentName: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111',
    },
    recentSub: {
        fontSize: 13,
        color: '#6B7280',
        marginTop: 2,
    },
    saveIconBtn: {
        padding: 4,
    },

    // Footer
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
        paddingVertical: 16,
        borderRadius: 16,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    confirmText: { color: Colors.accent, fontSize: 16, fontWeight: '800' },
});