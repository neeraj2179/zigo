import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../constants/Colors';

type TabId = 'home' | 'orders' | 'profile';

interface TabBarProps {
    active?: TabId;
    onTabPress?: (id: TabId) => void;
}

const GREEN = Colors.primary;

export default function TabBar({ active = 'home', onTabPress }: TabBarProps) {
    const { t } = useTranslation();

    const tabs: {
        id: TabId;
        label: string;
        icon: keyof typeof Ionicons.glyphMap;
        activeIcon: keyof typeof Ionicons.glyphMap;
    }[] = [
            { id: 'home', label: t('home'), icon: 'home-outline', activeIcon: 'home' },
            { id: 'orders', label: t('orders'), icon: 'receipt-outline', activeIcon: 'receipt' },
            { id: 'profile', label: t('profile'), icon: 'person-outline', activeIcon: 'person' },
        ];

    return (
        <View style={styles.container}>
            {tabs.map((tab) => {
                const isActive = active === tab.id;
                return (
                    <TouchableOpacity
                        key={tab.id}
                        style={styles.tab}
                        activeOpacity={0.75}
                        onPress={() => onTabPress?.(tab.id)}
                    >
                        {/* Active indicator dot at top */}
                        <View style={[styles.dot, isActive && styles.dotVisible]} />

                        <Ionicons
                            name={isActive ? tab.activeIcon : tab.icon}
                            size={24}
                            color={isActive ? GREEN : '#9CA3AF'}
                        />
                        <Text style={[styles.label, isActive && styles.labelActive]}>
                            {tab.label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#F0F0F0',
        paddingBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.07,
        shadowRadius: 8,
        elevation: 12,
    },
    tab: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 6,
        gap: 3,
    },
    dot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'transparent',
        marginBottom: 2,
    },
    dotVisible: {
        backgroundColor: GREEN,
    },
    label: {
        fontSize: 11,
        color: '#9CA3AF',
        fontWeight: '500',
    },
    labelActive: {
        color: GREEN,
        fontWeight: '700',
    },
});
