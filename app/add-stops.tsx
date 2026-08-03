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
import { customerApi } from '../src/services/customerApi';
import { useBookingStore } from '../src/store/useBookingStore';
import InteractiveMap from '../src/components/InteractiveMap';

export default function AddStopsScreen() {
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
    
    // Track which stop is currently active on the map
    const [activeStopId, setActiveStopId] = useState<string | null>(null);
    const [isResolvingMapMove, setIsResolvingMapMove] = useState(false);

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

    // Keep activeStopId synced if items are removed
    useEffect(() => {
        if (!activeStopId) {
            const lastDrop = drops[drops.length - 1];
            if (lastDrop) setActiveStopId(lastDrop.id);
        } else {
            const exists = pickups.find(p => p.id === activeStopId) || drops.find(d => d.id === activeStopId);
            if (!exists) {
                const lastDrop = drops[drops.length - 1];
                if (lastDrop) setActiveStopId(lastDrop.id);
            }
        }
    }, [drops.length, pickups.length]);

    const handleMapLocationChange = async (lat: number, lng: number) => {
        if (!activeStopId || isResolvingMapMove) return;
        setIsResolvingMapMove(true);
        try {
            const result = await reverseGeocode(lat, lng);
            if (result) {
                const loc = {
                    name: result.name || 'Map Location',
                    address: result.address,
                    lat,
                    lng
                };
                
                // Update the active stop
                if (pickups.find(p => p.id === activeStopId)) {
                    setPickups(pickups.map(p => p.id === activeStopId ? { ...p, location: loc } : p));
                } else {
                    setDrops(drops.map(d => d.id === activeStopId ? { ...d, location: loc } : d));
                }
            }
        } catch (e) {
            console.error(e);
        } finally {
            setIsResolvingMapMove(false);
        }
    };

    const getMapCenter = () => {
        if (!activeStopId) return { lat: 28.6139, lng: 77.2090 };
        const p = pickups.find(x => x.id === activeStopId);
        if (p && p.location) return { lat: p.location.lat, lng: p.location.lng };
        const d = drops.find(x => x.id === activeStopId);
        if (d && d.location) return { lat: d.location.lat, lng: d.location.lng };
        
        // fallback to first available
        if (pickups[0]?.location) return { lat: pickups[0].location.lat, lng: pickups[0].location.lng };
        if (drops[0]?.location) return { lat: drops[0].location.lat, lng: drops[0].location.lng };
        
        return { lat: 28.6139, lng: 77.2090 };
    };

    const getMapMarkers = () => {
        const markers: { lat: number; lng: number; type: 'pickup' | 'drop' }[] = [];
        pickups.forEach(p => {
            if (p.location && p.id !== activeStopId) markers.push({ lat: p.location.lat, lng: p.location.lng, type: 'pickup' });
        });
        drops.forEach(d => {
            if (d.location && d.id !== activeStopId) markers.push({ lat: d.location.lat, lng: d.location.lng, type: 'drop' });
        });
        return markers;
    };

    const renderTimelineRow = (
        iconColor: string,
        item: { id: string, location: any, details?: any },
        onPress: () => void,
        isLast: boolean,
        placeholder: string,
        onRemove?: () => void,
        iconType: 'up' | 'down' | 'number' = 'number',
        number?: number,
        isActive?: boolean
    ) => {
        const hasLocation = !!item.location;
        const address = item.location?.address || item.location?.name || "";

        return (
            <View style={styles.timelineRow}>
                <View style={styles.timelineIconCol}>
                    <View style={[styles.mainPin, { backgroundColor: iconColor }]}>
                        {iconType === 'up' && <Ionicons name="arrow-up" size={14} color="#fff" />}
                        {iconType === 'down' && <Ionicons name="arrow-down" size={14} color="#fff" />}
                        {iconType === 'number' && <Text style={styles.pinNumber}>{number}</Text>}
                    </View>
                    {!isLast && <View style={styles.timelineLine} />}
                </View>

                <TouchableOpacity 
                    style={[styles.timelineInputBox, isActive && styles.timelineInputActive]} 
                    onPress={() => {
                        setActiveStopId(item.id);
                        // Also open standard search picker
                        handleLocationPress(item.id, iconType === 'up' ? 'pickup' : 'drop');
                    }}
                >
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
                        <Ionicons name="reorder-two-outline" size={20} color="#9CA3AF" />
                    </View>
                </TouchableOpacity>

                {onRemove ? (
                    <TouchableOpacity onPress={onRemove} style={styles.removeStopBtn}>
                        <Ionicons name="close-circle" size={24} color="#6B7280" />
                    </TouchableOpacity>
                ) : (
                    <View style={{ width: 28 }} /> // Spacer to align equal width
                )}
            </View>
        );
    };

    const center = getMapCenter();
    const mapMarkers = getMapMarkers();

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.title}>Add Stops</Text>
            </View>

            {/* Top Half: Timeline */}
            <View style={styles.topSection}>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                    <View style={styles.timelineContainer}>
                        {/* 1 Pickup Always */}
                        {pickups.length > 0 && renderTimelineRow(
                            "#10B981", // Green
                            pickups[0],
                            () => {}, // Handled in renderTimelineRow
                            false,
                            "Where is your pickup?",
                            undefined,
                            'up',
                            undefined,
                            activeStopId === pickups[0].id
                        )}

                        {/* Drops */}
                        {drops.map((d, idx) => {
                            const isLastDrop = idx === drops.length - 1;
                            const isMiddle = drops.length > 1 && !isLastDrop;
                            
                            const iconType = isLastDrop ? 'down' : 'number';
                            const iconColor = isLastDrop ? "#EF4444" : "#4F46E5"; // Red for last, Blue for middle
                            const placeholder = `Where is your Stop ${idx + 1}?`;
                            const number = isMiddle ? idx + 1 : undefined;

                            return (
                                <React.Fragment key={d.id}>
                                    {renderTimelineRow(
                                        iconColor,
                                        d,
                                        () => {},
                                        isLastDrop,
                                        placeholder,
                                        drops.length > 1 ? () => removeDrop(d.id) : undefined,
                                        iconType,
                                        number,
                                        activeStopId === d.id
                                    )}
                                </React.Fragment>
                            );
                        })}

                        {/* Add Stop Button */}
                        <TouchableOpacity style={styles.addStopBtn} onPress={() => {
                            addDrop();
                            // Optional: auto scroll or set active
                        }}>
                            <Ionicons name="add-circle" size={18} color={Colors.primary} />
                            <Text style={styles.addStopText}>Add Stop</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </View>

            {/* Bottom Half: Map */}
            <View style={styles.mapSection}>
                <InteractiveMap 
                    lat={center.lat} 
                    lng={center.lng} 
                    onLocationChange={handleMapLocationChange}
                    markers={mapMarkers}
                    sheetCoverage={0}
                />
            </View>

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
    container: { flex: 1, backgroundColor: '#F9FAFB' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 60,
        paddingBottom: 20,
        paddingHorizontal: 20,
        backgroundColor: '#fff',
    },
    backBtn: { marginRight: 15 },
    title: { fontSize: 18, fontWeight: '700', color: '#111' },

    // Layout
    topSection: {
        backgroundColor: '#F9FAFB',
        paddingTop: 10,
    },
    mapSection: {
        flex: 1,
    },
    scroll: { paddingBottom: 20 },

    // Timeline Structure
    timelineContainer: {
        marginHorizontal: 16,
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 20,
        backgroundColor: '#fff',
        borderRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04,
        shadowRadius: 10,
        elevation: 2,
    },
    timelineRow: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 56,
        marginBottom: 8,
    },
    timelineIconCol: {
        alignItems: 'center',
        justifyContent: 'center',
        width: 32,
        marginRight: 10,
    },
    timelineLine: {
        width: 1.5,
        flex: 1,
        borderStyle: 'dashed',
        borderColor: '#D1D5DB',
        borderWidth: 1.5,
        position: 'absolute',
        top: 30,
        bottom: -12,
        zIndex: 0,
    },
    timelineInputBox: {
        flex: 1,
        minHeight: 52,
        backgroundColor: '#fff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#F3F4F6',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        marginRight: 8,
    },
    timelineInputActive: {
        borderColor: '#E5E7EB',
    },
    timelinePlaceholder: {
        fontSize: 15,
        color: '#9CA3AF',
        fontWeight: '500',
    },
    cardContent: {
        flex: 1,
        justifyContent: 'center',
        paddingVertical: 8,
    },
    addressText: {
        fontSize: 13,
        color: '#9CA3AF',
        fontWeight: '500',
    },
    contactText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#111',
        marginBottom: 2,
    },
    mainPin: {
        width: 26,
        height: 26,
        borderRadius: 13,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
    },
    pinNumber: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
    },
    reorderHandle: {
        marginLeft: 4,
    },
    removeStopBtn: {
        width: 28,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addStopBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 12,
        gap: 6,
    },
    addStopText: {
        color: Colors.primary,
        fontSize: 15,
        fontWeight: '700',
    },

    // Footer
    footer: {
        padding: 16,
        paddingBottom: 32,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        backgroundColor: '#fff',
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