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
import { RECENT_SEARCHES } from '../src/constants/locations';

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
    } = useBookingStore();

    const [isAutoLocating, setIsAutoLocating] = useState(false);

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

    const handleConfirmRoute = () => {
        const hasPickup = pickups.some(p => p.location !== null);
        const hasDrop = drops.some(d => d.location !== null);

        if (!hasPickup || !hasDrop) {
            alert(t('setBothLocations') || 'Please set both pickup and drop locations');
            return;
        }

        router.push('/select-vehicle');
    };

    const renderTimelineRow = (
        iconColor: string,
        item: { id: string, location: any, details?: any },
        onPress: () => void,
        isLast: boolean,
        onAdd?: () => void,
        onRemove?: () => void
    ) => {
        const hasLocation = !!item.location;
        const address = item.location?.address || item.location?.name || "";
        const placeholder = item.id.startsWith('p') ? "Where is your pickup?" : "Where is your drop?";

        return (
            <View style={styles.timelineRow}>
                <View style={styles.timelineIconCol}>
                    <Ionicons name="location-sharp" size={20} color={iconColor} />
                    {!isLast && <View style={styles.timelineLine} />}
                </View>

                <TouchableOpacity style={styles.timelineInputBox} onPress={onPress}>
                    {hasLocation ? (
                        <View style={styles.cardContent}>
                            <Text style={styles.addressText} numberOfLines={2}>
                                {address}
                            </Text>
                        </View>
                    ) : (
                        <Text style={styles.timelinePlaceholder}>
                            {placeholder}
                        </Text>
                    )}
                    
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
                        <TouchableOpacity onPress={onAdd} style={styles.plusMinBtn}>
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
                        // Always show line if there are drops following, or if it's not the last pickup
                        const showLine = !isLastPickup || drops.length > 0;
                        
                        return (
                            <React.Fragment key={p.id}>
                                {renderTimelineRow(
                                    '#111',
                                    p,
                                    () => handleLocationPress(p.id, 'pickup'),
                                    !showLine,
                                    isLastPickup ? addPickup : undefined,
                                    pickups.length > 1 ? () => removePickup(p.id) : undefined
                                )}
                            </React.Fragment>
                        );
                    })}

                    {/* Drops */}
                    {drops.map((d, idx) => {
                        const isLastDrop = idx === drops.length - 1;
                        
                        return (
                            <React.Fragment key={d.id}>
                                {renderTimelineRow(
                                    isLastDrop && d.location ? '#EF4444' : '#111',
                                    d,
                                    () => handleLocationPress(d.id, 'drop'),
                                    isLastDrop,
                                    isLastDrop ? addDrop : undefined,
                                    drops.length > 1 ? () => removeDrop(d.id) : undefined
                                )}
                            </React.Fragment>
                        );
                    })}
                </View>

                {/* Quick Selection Options Row */}
                <View style={styles.quickSelectRow}>
                    <TouchableOpacity style={styles.quickBtn} onPress={() => router.push({ pathname: '/select-on-map', params: { returnTo: 'address-details' }})}>
                        <Ionicons name="map-outline" size={18} color={Colors.primary} />
                        <Text style={[styles.quickBtnText, {color: Colors.primary}]}>Select on map</Text>
                    </TouchableOpacity>
                    <View style={styles.quickDivider} />
                    <TouchableOpacity style={styles.quickBtn} onPress={() => router.push('/saved-addresses')}>
                        <Ionicons name="heart" size={18} color={Colors.primary} />
                        <Text style={[styles.quickBtnText, {color: Colors.primary}]}>Saved Address</Text>
                    </TouchableOpacity>
                </View>

                {/* Recents */}
                <View style={styles.recentsSection}>
                    <Text style={styles.recentsTitle}>Recent Search</Text>
                    
                    {RECENT_SEARCHES.map((item) => (
                        <TouchableOpacity key={item.id} style={styles.recentItem} onPress={() => {
                            const loc = { name: item.name, address: item.address, lat: item.lat, lng: item.lng };
                            setDrops(prev => {
                                const newDrops = [...prev];
                                const lastIdx = newDrops.length - 1;
                                newDrops[lastIdx] = { ...newDrops[lastIdx], location: loc };
                                return newDrops;
                            });
                        }}>
                            <View style={styles.recentIcon}>
                                <Ionicons name="time-outline" size={18} color="#6B7280" />
                            </View>
                            <View style={styles.recentTextCol}>
                                <Text style={styles.recentName}>{item.name}</Text>
                                <Text style={styles.recentSub} numberOfLines={1}>{item.address}</Text>
                            </View>
                            <TouchableOpacity style={styles.saveIconBtn}>
                                <Ionicons name="heart-outline" size={20} color="#6B7280" />
                            </TouchableOpacity>
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>

            {/* Footer Action */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.confirmBtn}
                    onPress={handleConfirmRoute}
                >
                    <Text style={styles.confirmText}>Confirm & Proceed</Text>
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
        margin: 20,
        padding: 16,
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
        width: 30,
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
        minHeight: 56,
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        marginHorizontal: 8,
        marginBottom: 16,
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
    addressText: {
        fontSize: 14,
        color: '#111',
        fontWeight: '600',
        lineHeight: 20,
    },
    reorderHandle: {
        marginLeft: 8,
    },
    actionBlock: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 56, // Match inputBox minHeight
    },
    plusMinBtn: {
        padding: 4,
        marginLeft: 4,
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
    confirmText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});