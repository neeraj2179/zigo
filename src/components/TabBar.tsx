import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type TabId = 'home' | 'orders' | 'profile';

const TABS: {
    id: TabId;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    iconActive: keyof typeof Ionicons.glyphMap;
}[] = [
        { id: 'home', label: 'Home', icon: 'home-outline', iconActive: 'home' },
        { id: 'orders', label: 'Orders', icon: 'reader-outline', iconActive: 'reader' },
        { id: 'profile', label: 'Profile', icon: 'person-outline', iconActive: 'person' },
    ];

interface TabBarProps {
    active?: TabId;
    onTabPress?: (id: TabId) => void;
}

const GREEN = '#22C55E';

export default function TabBar({ active = 'home', onTabPress }: TabBarProps) {
    return (
        <View style={styles.container}>
            {TABS.map((tab) => {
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
                            name={isActive ? tab.iconActive : tab.icon}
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
