import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBookingStore } from '../src/store/useBookingStore';

// ─── Theme ───────────────────────────────────────────────────────────────────
const GREEN = '#22C55E';
const GREEN_LIGHT = '#F0FDF4';
const RED = '#EF4444';
const RED_LIGHT = '#FEF2F2';
const BG = '#F4F6F9';
const WHITE = '#FFFFFF';
const TEXT_DARK = '#111827';
const TEXT_MUTED = '#9CA3AF';
const BORDER = '#E5E7EB';

export default function RoutePlannerScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const { pickups, setPickups, drops, setDrops, addPickup, addDrop } =
        useBookingStore();

    const removePickup = (id: string) =>
        pickups.length > 1 && setPickups(pickups.filter(p => p.id !== id));

    const removeDrop = (id: string) =>
        drops.length > 1 && setDrops(drops.filter(d => d.id !== id));

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor={WHITE} />

            {/* ── Header ── */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={20} color={TEXT_DARK} />
                </TouchableOpacity>
                <View>
                    <Text style={styles.headerTitle}>Plan Your Route</Text>
                    <Text style={styles.headerSub}>Set pickup & delivery points</Text>
                </View>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scroll}
            >
                {/* ── Route Card ── */}
                <View style={styles.card}>

                    {/* PICKUPS */}
                    <View style={styles.sectionHeader}>
                        <View style={styles.sectionBadge}>
                            <View style={[styles.badgeDot, { backgroundColor: GREEN }]} />
                            <Text style={styles.sectionLabel}>PICKUP</Text>
                        </View>
                        <TouchableOpacity style={[styles.addBtn, { backgroundColor: GREEN_LIGHT }]} onPress={addPickup}>
                            <Ionicons name="add" size={14} color={GREEN} />
                            <Text style={[styles.addText, { color: GREEN }]}>Add Stop</Text>
                        </TouchableOpacity>
                    </View>

                    {pickups.map((p, index) => (
                        <View key={p.id} style={styles.stopRow}>
                            {/* Timeline */}
                            <View style={styles.timeline}>
                                <View style={[styles.timelineDot, { backgroundColor: GREEN, borderColor: GREEN + '33' }]} />
                                {(index < pickups.length - 1 || drops.length > 0) && (
                                    <View style={[styles.timelineLine, { backgroundColor: GREEN + '40' }]} />
                                )}
                            </View>

                            <TouchableOpacity
                                style={styles.stopCard}
                                onPress={() => router.push({ pathname: '/drop', params: { id: p.id, type: 'pickup' } })}
                                activeOpacity={0.75}
                            >
                                <View style={styles.stopCardInner}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.stopType}>Pickup {pickups.length > 1 ? index + 1 : ''}</Text>
                                        <Text
                                            style={[styles.stopAddress, !p.location && styles.stopPlaceholder]}
                                            numberOfLines={1}
                                        >
                                            {p.location?.address || 'Tap to set pickup location'}
                                        </Text>
                                    </View>
                                    <View style={styles.stopActions}>
                                        <Ionicons name="chevron-forward" size={16} color={TEXT_MUTED} />
                                        {pickups.length > 1 && (
                                            <TouchableOpacity onPress={() => removePickup(p.id)} style={styles.removeBtn}>
                                                <Ionicons name="close" size={14} color={RED} />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </View>
                            </TouchableOpacity>
                        </View>
                    ))}

                    {/* Divider between sections */}
                    <View style={styles.dividerRow}>
                        <View style={[styles.timelineLine, { backgroundColor: '#D1D5DB', height: 20, marginLeft: 10 }]} />
                        <View style={styles.swapBadge}>
                            <Ionicons name="swap-vertical" size={14} color={TEXT_MUTED} />
                        </View>
                    </View>

                    {/* DROPS */}
                    <View style={styles.sectionHeader}>
                        <View style={styles.sectionBadge}>
                            <View style={[styles.badgeDot, { backgroundColor: RED }]} />
                            <Text style={styles.sectionLabel}>DROP OFF</Text>
                        </View>
                        <TouchableOpacity style={[styles.addBtn, { backgroundColor: RED_LIGHT }]} onPress={addDrop}>
                            <Ionicons name="add" size={14} color={RED} />
                            <Text style={[styles.addText, { color: RED }]}>Add Stop</Text>
                        </TouchableOpacity>
                    </View>

                    {drops.map((d, index) => (
                        <View key={d.id} style={styles.stopRow}>
                            <View style={styles.timeline}>
                                <View style={[styles.timelineDot, { backgroundColor: RED, borderColor: RED + '33' }]} />
                                {index < drops.length - 1 && (
                                    <View style={[styles.timelineLine, { backgroundColor: RED + '40' }]} />
                                )}
                            </View>

                            <TouchableOpacity
                                style={styles.stopCard}
                                onPress={() => router.push({ pathname: '/drop', params: { id: d.id, type: 'drop' } })}
                                activeOpacity={0.75}
                            >
                                <View style={styles.stopCardInner}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.stopType}>Drop Off {drops.length > 1 ? index + 1 : ''}</Text>
                                        <Text
                                            style={[styles.stopAddress, !d.location && styles.stopPlaceholder]}
                                            numberOfLines={1}
                                        >
                                            {d.location?.address || 'Tap to set drop location'}
                                        </Text>
                                    </View>
                                    <View style={styles.stopActions}>
                                        <Ionicons name="chevron-forward" size={16} color={TEXT_MUTED} />
                                        {drops.length > 1 && (
                                            <TouchableOpacity onPress={() => removeDrop(d.id)} style={styles.removeBtn}>
                                                <Ionicons name="close" size={14} color={RED} />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </View>
                            </TouchableOpacity>
                        </View>
                    ))}
                </View>

                {/* ── Quick Actions ── */}
                <Text style={styles.quickTitle}>Quick Select</Text>
                <View style={styles.quickActions}>
                    <TouchableOpacity
                        style={styles.quickBtn}
                        onPress={() => router.push('/address-details')}
                        activeOpacity={0.8}
                    >
                        <View style={[styles.quickIcon, { backgroundColor: GREEN_LIGHT }]}>
                            <Ionicons name="map-outline" size={20} color={GREEN} />
                        </View>
                        <Text style={styles.quickText}>Select on Map</Text>
                        <Ionicons name="chevron-forward" size={14} color={TEXT_MUTED} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.quickBtn}
                        onPress={() => router.push('/saved-addresses')}
                        activeOpacity={0.8}
                    >
                        <View style={[styles.quickIcon, { backgroundColor: '#EEF2FF' }]}>
                            <Ionicons name="bookmark-outline" size={20} color="#6366F1" />
                        </View>
                        <Text style={styles.quickText}>Saved Addresses</Text>
                        <Ionicons name="chevron-forward" size={14} color={TEXT_MUTED} />
                    </TouchableOpacity>
                </View>
            </ScrollView>

            {/* ── Footer ── */}
            <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
                <TouchableOpacity
                    style={styles.confirmBtn}
                    onPress={() => router.back()}
                    activeOpacity={0.85}
                >
                    <Ionicons name="checkmark-circle-outline" size={20} color={WHITE} />
                    <Text style={styles.confirmText}>Confirm Route</Text>
                    <Ionicons name="arrow-forward" size={18} color={WHITE} style={{ marginLeft: 4 }} />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: BG,
    },

    // ── Header ──
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 14,
        backgroundColor: WHITE,
        borderBottomWidth: 1,
        borderBottomColor: BORDER,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: BG,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '800',
        color: TEXT_DARK,
        textAlign: 'center',
    },
    headerSub: {
        fontSize: 11,
        color: TEXT_MUTED,
        textAlign: 'center',
        marginTop: 1,
    },

    // ── Scroll ──
    scroll: {
        padding: 16,
        paddingBottom: 8,
    },

    // ── Route Card ──
    card: {
        backgroundColor: WHITE,
        borderRadius: 20,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 4,
    },

    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    sectionBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    badgeDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    sectionLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: TEXT_MUTED,
        letterSpacing: 1.5,
    },
    addBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    addText: {
        fontSize: 12,
        fontWeight: '700',
    },

    // ── Stop Row ──
    stopRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 4,
    },
    timeline: {
        alignItems: 'center',
        width: 24,
        marginTop: 14,
    },
    timelineDot: {
        width: 14,
        height: 14,
        borderRadius: 7,
        borderWidth: 3,
    },
    timelineLine: {
        width: 2,
        height: 50,
        borderRadius: 2,
        marginTop: 3,
    },
    stopCard: {
        flex: 1,
        backgroundColor: BG,
        borderRadius: 14,
        marginLeft: 10,
        marginBottom: 8,
        overflow: 'hidden',
    },
    stopCardInner: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    stopType: {
        fontSize: 10,
        fontWeight: '700',
        color: TEXT_MUTED,
        letterSpacing: 0.5,
        marginBottom: 2,
        textTransform: 'uppercase',
    },
    stopAddress: {
        fontSize: 14,
        fontWeight: '700',
        color: TEXT_DARK,
    },
    stopPlaceholder: {
        color: TEXT_MUTED,
        fontWeight: '500',
    },
    stopActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginLeft: 8,
    },
    removeBtn: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: RED_LIGHT,
        alignItems: 'center',
        justifyContent: 'center',
    },

    // ── Divider ──
    dividerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 6,
        gap: 8,
    },
    swapBadge: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: BG,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: BORDER,
    },

    // ── Quick Actions ──
    quickTitle: {
        fontSize: 11,
        fontWeight: '800',
        color: TEXT_MUTED,
        letterSpacing: 1.2,
        marginTop: 20,
        marginBottom: 10,
        paddingLeft: 4,
    },
    quickActions: {
        gap: 10,
    },
    quickBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: WHITE,
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 14,
        gap: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
    },
    quickIcon: {
        width: 38,
        height: 38,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    quickText: {
        flex: 1,
        fontSize: 14,
        fontWeight: '700',
        color: TEXT_DARK,
    },

    // ── Footer ──
    footer: {
        backgroundColor: WHITE,
        paddingHorizontal: 16,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: BORDER,
    },
    confirmBtn: {
        backgroundColor: GREEN,
        borderRadius: 16,
        paddingVertical: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
        elevation: 8,
    },
    confirmText: {
        color: WHITE,
        fontSize: 16,
        fontWeight: '800',
        letterSpacing: 0.3,
    },
});