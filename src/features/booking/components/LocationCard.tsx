import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Spacing } from '../../../constants/Colors';
import { LocationEntry } from '../../../types/booking';

interface LocationCardProps {
    entry: LocationEntry;
    index: number;
    type: 'pickup' | 'drop';
    onPress: () => void;
    showBottomConnector?: boolean;
}

export default function LocationCard({ entry, index, type, onPress, showBottomConnector }: LocationCardProps) {
    const isSet = !!(entry.location && entry.details);
    const color = type === 'pickup' ? Colors.primary : Colors.danger;
    const placeHolder = `Enter ${type} location ${index + 1}`;

    return (
        <View style={styles.wrapper}>
            <TouchableOpacity
                activeOpacity={0.7}
                style={[styles.card, isSet && styles.cardSelected]}
                onPress={onPress}
            >
                <View style={styles.cardInner}>
                    <View style={styles.dotContainer}>
                        <View style={[styles.dot, { backgroundColor: color }]} />
                        {showBottomConnector && <View style={styles.bottomConnector} />}
                    </View>
                    <View style={styles.textContainer}>
                        <Text style={styles.locName} numberOfLines={1}>{entry.location?.name || placeHolder}</Text>
                        {entry.location && <Text style={styles.locAddr} numberOfLines={1}>{entry.location.address}</Text>}
                    </View>
                    <Ionicons
                        name={isSet ? "checkmark-circle" : "chevron-forward"}
                        size={18}
                        color={isSet ? Colors.primary : "#9CA3AF"}
                    />
                </View>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        marginBottom: Spacing.s,
    },
    card: {
        backgroundColor: Colors.background,
        borderRadius: 16,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderWidth: 1,
        borderColor: '#F3F4FB',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
        minHeight: 56,
        justifyContent: 'center',
    },
    cardSelected: {
        borderColor: '#DCFCE7',
        backgroundColor: '#F7FFF9'
    },
    cardInner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12
    },
    dotContainer: {
        alignItems: 'center',
        width: 16,
        justifyContent: 'center',
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        zIndex: 2,
    },
    bottomConnector: {
        position: 'absolute',
        top: 14,
        height: 40,
        width: 1.5,
        backgroundColor: '#E5E7EB',
        zIndex: 1,
    },
    textContainer: {
        flex: 1,
    },
    locName: {
        fontSize: 14,
        fontWeight: '700',
        color: '#374151'
    },
    locAddr: {
        fontSize: 12,
        color: '#6B7280',
        marginTop: 2,
        fontWeight: '500'
    },
});
