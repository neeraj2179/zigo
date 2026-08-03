import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useBookingStore } from '../store/useBookingStore';

export default function TopHeaderRow() {
    const { cityName, zoneName, pickups } = useBookingStore();

    const pickupLoc = pickups[0]?.location;
    const fallbackLocation = pickupLoc ? (pickupLoc.name || pickupLoc.address) : '';
    const locationLabel = cityName || zoneName || fallbackLocation || 'Pick your service location';

    return (
        <View style={styles.topRow}>
            {/* Left Side: Location */}
            <TouchableOpacity style={styles.locationLeftContainer}>
                <View style={styles.locationIconCircle}>
                    <Ionicons name="location" size={20} color="#025EE5" />
                </View>
                <View style={styles.locationTextContainer}>
                    <View style={styles.locationTitleRow}>
                        <Text style={styles.locationTitleMain}>Home</Text>
                        <Ionicons name="chevron-down" size={16} color="#000" style={{ marginLeft: 4 }} />
                    </View>
                    <Text style={styles.locationSubText} numberOfLines={1}>
                        {locationLabel}
                    </Text>
                </View>
            </TouchableOpacity>

            {/* Right Side: Profile */}
            <TouchableOpacity style={styles.profileBtn}>
                <Ionicons name="person-outline" size={20} color="#000" />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 10,
    },
    locationLeftContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        paddingRight: 16,
    },
    locationIconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#EBF3FF',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    locationTextContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    locationTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    locationTitleMain: {
        fontSize: 18,
        fontWeight: '800',
        color: '#111',
    },
    locationSubText: {
        fontSize: 13,
        color: '#777',
        marginTop: 2,
    },
    profileBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fff',
    },
});

