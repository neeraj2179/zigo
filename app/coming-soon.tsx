import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import AddOnServices from '../src/components/AddOnsBlock';
import AvailabilityBanner from '../src/components/AvailabilityBanner';
import { Colors, Spacing } from '../src/constants/Colors';
import LocationCard from '../src/features/booking/components/LocationCard';

export default function ComingSoonScreen() {
    const router = useRouter();
    const { t } = useTranslation();

    const handleExit = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/login');
        }
    };

    // Dummy data for visual representation
    const dummyDrops = [
        { id: '1', location: { name: t('pickupPoint'), address: t('tapToSetPickup') }, details: null }
    ];
    const dummyPickups = [
        { id: '2', location: { name: t('dropPoint'), address: t('tapToSetDrop') }, details: null }
    ];

    return (
        <View style={styles.root}>
            {/* Background: Home Screen Lookalike */}
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll} pointerEvents="none">
                <AvailabilityBanner />

                <View style={styles.contentSurface}>
                    <View style={styles.locationSection}>
                        {dummyDrops.map((drop, index) => (
                            <LocationCard
                                key={drop.id}
                                entry={drop}
                                index={index}
                                type="drop"
                                showBottomConnector={false}
                                onPress={() => { }}
                            />
                        ))}

                        <View style={styles.addStopBtn}>
                            <Ionicons name="add" size={16} color={Colors.primary} />
                            <Text style={styles.addStopText}>{t('addAnotherDrop')}</Text>
                        </View>

                        <View style={{ marginTop: Spacing.l }}>
                            {dummyPickups.map((pickup, index) => (
                                <LocationCard
                                    key={pickup.id}
                                    entry={pickup}
                                    index={index}
                                    type="pickup"
                                    showBottomConnector={false}
                                    onPress={() => { }}
                                />
                            ))}

                            <View style={styles.addStopBtn}>
                                <Ionicons name="add" size={16} color={Colors.primary} />
                                <Text style={styles.addStopText}>{t('addAnotherPickup')}</Text>
                            </View>
                        </View>
                    </View>

                    <AddOnServices />
                </View>
            </ScrollView>

            {/* Foreground: Overlay with Message */}
            <View style={styles.overlay}>
                <View style={styles.blurContainer}>
                    <View style={styles.messageCard}>
                        <View style={styles.iconCircle}>
                            <Ionicons name="location-outline" size={40} color={Colors.primary} />
                        </View>

                        <Text style={styles.title}>{t('comingSoon')}</Text>
                        <Text style={styles.subtitle}>
                            {t('notAvailableArea')}
                        </Text>

                        <TouchableOpacity
                            style={styles.exitBtn}
                            activeOpacity={0.8}
                            onPress={handleExit}
                        >
                            <Text style={styles.exitBtnText}>{t('exit')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: Colors.background },
    scroll: { paddingBottom: 100 },
    contentSurface: {
        backgroundColor: Colors.background,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        marginTop: -30,
        paddingTop: 8,
        zIndex: 10,
        minHeight: 500,
    },
    locationSection: {
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 10,
    },
    addStopBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 4,
        marginLeft: 18,
        marginBottom: 20,
        padding: 4,
    },
    addStopText: {
        fontSize: 14,
        fontWeight: '800',
        color: Colors.primary
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.35)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 100,
    },
    blurContainer: {
        width: '85%',
        padding: 30,
        borderRadius: 28,
        backgroundColor: '#F9FAFB',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.15,
        shadowRadius: 15,
        elevation: 12,
    },
    messageCard: {
        width: '100%',
        alignItems: 'center',
    },
    iconCircle: {
        width: 90,
        height: 90,
        borderRadius: 45,
        backgroundColor: '#E7F9ED',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },
    title: {
        fontSize: 26,
        fontWeight: '900',
        color: '#111827',
        marginBottom: 10,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 17,
        color: '#4B5563',
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 35,
        paddingHorizontal: 10,
    },
    exitBtn: {
        backgroundColor: '#025EE5',
        width: '100%',
        paddingVertical: 18,
        borderRadius: 16,
        alignItems: 'center',
        shadowColor: '#025EE5',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    exitBtnText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '900',
    },
});
