import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const GREEN = '#025EE5';
const GREEN_LIGHT = '#E0ECFF';
const GREEN_DARK = '#0047C8';

// ─── Quick Book Section ──────────────────────────────────────────────────────

export function QuickBook() {
    const { t } = useTranslation();
    return (
        <View style={styles.quickSection}>
            <Text style={styles.sectionTitle}>{t('quickBook')}</Text>
            <View style={styles.quickRow}>

                {/* Send Package */}
                <TouchableOpacity style={styles.quickCard} activeOpacity={0.85}>
                    <View style={[styles.quickIconCircle, { backgroundColor: GREEN_LIGHT }]}>
                        <Ionicons name="cube-outline" size={28} color={GREEN} />
                    </View>
                    <Text style={styles.quickCardTitle}>{t('sendPackage')}</Text>
                    <Text style={styles.quickCardSub}>{t('doorToDoor')}</Text>
                </TouchableOpacity>

                {/* Schedule Pickup */}
                <TouchableOpacity style={styles.quickCard} activeOpacity={0.85}>
                    <View style={[styles.quickIconCircle, { backgroundColor: '#FFF7E6' }]}>
                        <Ionicons name="time-outline" size={28} color="#F59E0B" />
                    </View>
                    <Text style={styles.quickCardTitle}>{t('schedulePickup')}</Text>
                    <Text style={styles.quickCardSub}>{t('pickTimeSlot')}</Text>
                </TouchableOpacity>

            </View>
        </View>
    );
}

// ─── Price Drop Alert Card ────────────────────────────────────────────────────

export function PriceDropAlert() {
    const { t } = useTranslation();
    return (
        <View style={styles.alertCard}>
            {/* Left text */}
            <View style={styles.alertLeft}>
                <View style={styles.alertBadge}>
                    <Text style={styles.alertBadgeText}>{t('limitedTimeFire')}</Text>
                </View>
                <Text style={styles.alertTitle}>{t('priceDropAlert')}</Text>
                <Text style={styles.alertSub}>
                    {t('promoSub')}
                </Text>
                <TouchableOpacity style={styles.alertBtn} activeOpacity={0.85}>
                    <Text style={styles.alertBtnText}>{t('bookNow')}</Text>
                    <Ionicons name="arrow-forward" size={14} color={GREEN} />
                </TouchableOpacity>
            </View>

            {/* Right icon block */}
            <View style={styles.alertIconBlock}>
                <View style={styles.alertIconCircle}>
                    <Text style={styles.alertIconEmoji}>📦</Text>
                </View>
                <Text style={styles.alertIconLabel}>Save up to</Text>
                <Text style={styles.alertSaveAmt}>₹200</Text>
            </View>
        </View>
    );
}

// ─── ZIGO Stories ─────────────────────────────────────────────────────────────

const STORIES = [
    { id: '1', label: 'Trucking', emoji: '🚛', key: 'trucking' },
    { id: '2', label: '2 Wheeler', emoji: '🛵', key: 'twoWheeler' },
    { id: '3', label: 'Mini 3W', emoji: '🛺', key: 'mini3W' },
    { id: '4', label: 'Savings', emoji: '💰', key: 'savings' },
    { id: '5', label: 'Offers', emoji: '🎁', key: 'offers' },
];

export function ZigoStories() {
    const { t } = useTranslation();
    return (
        <View style={styles.storiesSection}>
            <Text style={styles.sectionTitle}>
                <Text style={styles.zigoWord}>ZIGO</Text> {t('zigoServices').replace('ZIGO ', '')}
            </Text>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.storiesScroll}
            >
                {STORIES.map((s) => (
                    <TouchableOpacity key={s.id} style={styles.storyItem} activeOpacity={0.8}>
                        <View style={styles.storyCircle}>
                            <Text style={styles.storyEmoji}>{s.emoji}</Text>
                        </View>
                        <Text style={styles.storyLabel}>{t(s.key)}</Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>
        </View>
    );
}

// ─── Default export: all sections ─────────────────────────────────────────────

export default function AddOnServices() {
    return (
        <View>
            <QuickBook />
            <PriceDropAlert />
            <ZigoStories />
        </View>
    );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#111827',
        marginBottom: 14,
    },
    zigoWord: {
        color: '#111827',
        fontWeight: '900',
    },

    // ── Quick Book ────────────────────────────────────────────────────────────
    quickSection: {
        paddingHorizontal: 16,
        paddingBottom: 4,
    },
    quickRow: {
        flexDirection: 'row',
        gap: 12,
    },
    quickCard: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 20,
        alignItems: 'flex-start',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04,
        shadowRadius: 10,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#F1F5F1',
    },
    quickIconCircle: {
        width: 52,
        height: 52,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 10,
    },
    quickCardTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: '#111827',
        marginBottom: 3,
    },
    quickCardSub: {
        fontSize: 11,
        color: '#6B7280',
        fontWeight: '500',
    },

    // ── Price Drop Alert ─────────────────────────────────────────────────────
    alertCard: {
        backgroundColor: GREEN_DARK,
        marginHorizontal: 16,
        marginTop: 16,
        marginBottom: 4,
        borderRadius: 20,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        overflow: 'hidden',
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 6,
    },
    alertLeft: {
        flex: 1,
        paddingRight: 12,
    },
    alertBadge: {
        backgroundColor: 'rgba(255,255,255,0.18)',
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 3,
        alignSelf: 'flex-start',
        marginBottom: 8,
    },
    alertBadgeText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    alertTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '900',
        marginBottom: 5,
    },
    alertSub: {
        color: 'rgba(255,255,255,0.82)',
        fontSize: 12,
        lineHeight: 18,
        marginBottom: 14,
    },
    alertBold: {
        fontWeight: '800',
        color: '#E1FF00',
    },
    alertBtn: {
        backgroundColor: '#fff',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    alertBtnText: {
        color: GREEN_DARK,
        fontWeight: '800',
        fontSize: 13,
    },
    alertIconBlock: {
        alignItems: 'center',
        gap: 4,
    },
    alertIconCircle: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: 'rgba(255,255,255,0.15)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 4,
    },
    alertIconEmoji: {
        fontSize: 36,
    },
    alertIconLabel: {
        color: 'rgba(255,255,255,0.75)',
        fontSize: 10,
        fontWeight: '600',
    },
    alertSaveAmt: {
        color: '#E1FF00',
        fontSize: 20,
        fontWeight: '900',
    },

    // ── ZIGO Stories ─────────────────────────────────────────────────────────
    storiesSection: {
        paddingHorizontal: 16,
        paddingTop: 22,
        paddingBottom: 14,
    },
    storiesScroll: {
        gap: 14,
        paddingRight: 8,
    },
    storyItem: {
        alignItems: 'center',
        width: 68,
    },
    storyCircle: {
        width: 62,
        height: 62,
        borderRadius: 31,
        backgroundColor: GREEN_LIGHT,
        borderWidth: 2,
        borderColor: GREEN,
        marginBottom: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },
    storyEmoji: {
        fontSize: 26,
    },
    storyLabel: {
        fontSize: 11,
        color: '#374151',
        fontWeight: '600',
        textAlign: 'center',
    },
});