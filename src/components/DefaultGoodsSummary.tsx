import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../constants/Colors';
import { useRouter } from 'expo-router';

import { useBookingStore } from '../store/useBookingStore';

interface DefaultGoodsSummaryProps {
    vehicleName: string;
    onToggleRestricted?: () => void;
    onChange?: () => void;
}

export default function DefaultGoodsSummary({ vehicleName, onToggleRestricted, onChange }: DefaultGoodsSummaryProps) {
    const { selectedGoodsTypeName, goodsWeight, goodsPackages, goodsWorth } = useBookingStore();

    // Logic to get defaults based on vehicle type (simplified for now)
    const getDefaultDetails = (name: string) => {
        const safeName = name || 'Scooter';
        if (safeName.toLowerCase().includes('truck')) {
            return { weight: '1,700 kg', packages: '01 Package', value: '₹5,000' };
        }
        if (name.toLowerCase().includes('3w') || name.toLowerCase().includes('loader')) {
            return { weight: '500 kg', packages: '01 Package', value: '₹2,500' };
        }
        // Default (2-Wheeler)
        return { weight: '20 kg', packages: '01 Package', value: '₹500' };
    };

    const details = getDefaultDetails(vehicleName);

    return (
        <View style={styles.container}>
            <View style={styles.headerRow}>
                <View>
                    <Text style={styles.label}>Goods Description</Text>
                    <Text style={styles.title}>{selectedGoodsTypeName || 'General Goods'}</Text>
                </View>
                <TouchableOpacity 
                    style={styles.changeBtn}
                    onPress={onChange}
                >
                    <Text style={styles.changeBtnText}>Change</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.statsRow}>
                <Text style={styles.statText}>{goodsWeight ? `${goodsWeight} Kg` : details.weight}</Text>
                <View style={styles.dot} />
                <Text style={styles.statText}>{goodsPackages ? `${goodsPackages.padStart(2, '0')} Package` : details.packages}</Text>
                <View style={styles.dot} />
                <Text style={styles.statText}>{goodsWorth ? `₹${goodsWorth}` : details.value}</Text>
            </View>

            <View style={styles.footer}>
                <View style={styles.restrictedBadge}>
                    <Ionicons name="warning-outline" size={12} color="#EF4444" />
                    <Text style={styles.restrictedText}>Restricted Items</Text>
                </View>
                <TouchableOpacity style={styles.viewBtn} onPress={onToggleRestricted}>
                    <Text style={styles.viewBtnText}>View</Text>
                    <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 12,
        paddingBottom: 8,
        marginVertical: 4,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    label: {
        fontSize: 10,
        fontWeight: '800',
        color: '#9CA3AF',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1F2937',
        marginTop: 2,
    },
    changeBtn: {
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
    },
    changeBtnText: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.primary,
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    statText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#4B5563',
    },
    dot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#D1D5DB',
        marginHorizontal: 8,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 6,
    },
    restrictedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    restrictedText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#EF4444',
    },
    viewBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    viewBtnText: {
        fontSize: 11,
        fontWeight: '700',
        color: Colors.primary,
    },
});
