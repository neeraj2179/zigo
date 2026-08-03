import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocationStatus } from '../hooks/useLocationStatus';
import { Colors } from '../constants/Colors';

export default function StickySearchBar() {
    const { t } = useTranslation();
    const router = useRouter();
    const isLocationEnabled = useLocationStatus();

    return (
        <View style={styles.container}>
            <TouchableOpacity
                activeOpacity={0.9}
                style={styles.searchBar}
                onPress={() => router.push('/route-planner')}
            >
                <View style={styles.searchLeft}>
                    <Ionicons 
                        name="location" 
                        size={24} 
                        color={isLocationEnabled ? Colors.danger : Colors.primary} 
                    />
                    <Text style={styles.searchPlaceholder}>
                        {isLocationEnabled ? t('whereTo') : t('whereToPickup')}
                    </Text>
                </View>
                <Ionicons name="search" size={24} color="#000" />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        paddingHorizontal: 15,
        backgroundColor: 'transparent',
    },
    searchBar: {
        backgroundColor: '#fff',
        borderRadius: 10,
        height: 50,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.12,
        shadowRadius: 15,
        elevation: 8,
        borderWidth: 1,
        borderColor: '#eee',
    },
    searchLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    locDot: {
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: '#025EE5',
    },
    searchPlaceholder: {
        fontSize: 17,
        fontWeight: '400',
        color: Colors.textSecondary,
    },
});
