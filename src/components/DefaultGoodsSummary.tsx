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
            <View style={styles.content}>
                <View style={styles.headerRow}>
                    <View style={styles.iconAndTitleRow}>
                        <Ionicons name="cube-outline" size={20} color="#4B5563" />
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
            </View>

            <TouchableOpacity style={styles.footer} onPress={onToggleRestricted} activeOpacity={0.8}>
                <View style={styles.restrictedBadge}>
                    <View style={styles.iconBoxWarning}>
                        <Ionicons name="cube" size={16} color="#D97706" />
                        <View style={styles.iconBoxNoEntry}>
                            <Ionicons name="ban" size={12} color="#DC2626" />
                        </View>
                    </View>
                    <Text style={styles.restrictedText}>Do not send restricted items</Text>
                </View>
                <View style={styles.viewBtn}>
                    <Text style={styles.viewBtnText}>View List</Text>
                    <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
                </View>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#fff',
        borderRadius: 12,
        marginVertical: 4,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        overflow: 'hidden',
    },
    content: {
        padding: 16,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    iconAndTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1F2937',
    },
    changeBtn: {
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
    changeBtnText: {
        fontSize: 14,
        fontWeight: '800',
        color: Colors.primary,
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 6,
        marginLeft: 28,
    },
    statText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#6B7280',
    },
    dot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#9CA3AF',
        marginHorizontal: 6,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#FEF3C7',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopStyle: 'dashed',
        borderTopColor: '#FDE68A',
    },
    restrictedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    iconBoxWarning: {
        position: 'relative',
        width: 20,
        height: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconBoxNoEntry: {
        position: 'absolute',
        bottom: -2,
        right: -4,
        backgroundColor: '#FEF3C7',
        borderRadius: 8,
        padding: 1,
    },
    restrictedText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#111827',
    },
    viewBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    viewBtnText: {
        fontSize: 13,
        fontWeight: '800',
        color: Colors.primary,
    },
});
