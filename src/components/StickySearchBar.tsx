import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function StickySearchBar() {
    const { t } = useTranslation();
    const router = useRouter();

    return (
        <View style={styles.container}>
            <TouchableOpacity
                activeOpacity={0.9}
                style={styles.searchBar}
                onPress={() => router.push('/route-planner')}
            >
                <View style={styles.searchLeft}>
                    <View style={styles.locDotWrap}>
                        <View style={styles.locDot} />
                    </View>
                    <Text style={styles.searchPlaceholder}>{t('whereTo')}</Text>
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
        borderRadius: 12,
        height: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 18,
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
    },
    locDotWrap: {
        marginRight: 12,
    },
    locDot: {
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: '#047D24',
    },
    searchPlaceholder: {
        fontSize: 18,
        fontWeight: '600',
        color: '#444',
    },
});
