import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

import { getStaticMapUrl, reverseGeocode } from '../src/services/olaMapsApi';
import { useBookingStore } from '../src/store/useBookingStore';

// Default Delhi coords used when no location is selected yet
const DEFAULT_LAT = 28.6139;
const DEFAULT_LNG = 77.2090;

export default function AddressDetailsScreen() {
    const router = useRouter();
    const { pickups, drops, activeAddressId, addressSheetType } = useBookingStore();

    const [house, setHouse] = useState('');
    const [name, setName] = useState('');
    const [mobile, setMobile] = useState('');
    const [useMyMobile, setUseMyMobile] = useState(false);
    const [saveAs, setSaveAs] = useState('Home');
    const [resolvedAddress, setResolvedAddress] = useState<{ name: string; address: string } | null>(null);
    const [resolving, setResolving] = useState(false);

    // ── Determine active location from store ──────────────────────────────────
    const activeEntry =
        addressSheetType === 'pickup'
            ? pickups.find(p => p.id === activeAddressId)
            : drops.find(d => d.id === activeAddressId);

    const lat = activeEntry?.location?.lat ?? DEFAULT_LAT;
    const lng = activeEntry?.location?.lng ?? DEFAULT_LNG;
    const hasLocation = !!activeEntry?.location;

    // ── Ola Maps Static Tile URL ───────────────────────────────────────────────
    const mapUrl = getStaticMapUrl(lat, lng, 16, 600, 400);

    // ── Reverse geocode to get readable address if not already stored ─────────
    useEffect(() => {
        if (activeEntry?.location) {
            // Already have a name/address from autocomplete selection
            setResolvedAddress({
                name: activeEntry.location.name,
                address: activeEntry.location.address,
            });
            return;
        }

        if (!hasLocation) return;

        (async () => {
            setResolving(true);
            const result = await reverseGeocode(lat, lng);
            setResolvedAddress(result);
            setResolving(false);
        })();
    }, [lat, lng]);

    const displayName = resolvedAddress?.name || activeEntry?.location?.name || 'Set your location';
    const displayAddress = resolvedAddress?.address || activeEntry?.location?.address || 'Tap a location on the map to continue';

    return (
        <View style={styles.container}>
            {/* ── Map (Ola Maps Static Tile) ── */}
            <View style={styles.mapContainer}>
                <Image
                    source={{ uri: mapUrl }}
                    style={styles.mapImage}
                    resizeMode="cover"
                />

                {/* Overlay gradient for readability */}
                <View style={styles.mapOverlay} />

                {/* Back button */}
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtnCircle}>
                    <Ionicons name="chevron-back" size={22} color="#111" />
                </TouchableOpacity>

                {/* Center pin */}
                <View style={styles.centerMarker}>
                    <View style={styles.markerBubble}>
                        <Text style={styles.markerBubbleText}>
                            {hasLocation ? 'Goods picked up here' : 'No location set'}
                        </Text>
                    </View>
                    <Ionicons name="location" size={42} color="#22C55E" />
                    <View style={styles.markerShadow} />
                </View>

                {/* Ola Maps attribution */}
                <View style={styles.attribution}>
                    <Text style={styles.attributionText}>© Ola Maps</Text>
                </View>
            </View>

            {/* ── Bottom Form Card ── */}
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.formCard}
            >
                <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

                    {/* Resolved address row */}
                    <View style={styles.addressHeader}>
                        <View style={styles.addressInfo}>
                            {resolving ? (
                                <ActivityIndicator size="small" color="#22C55E" />
                            ) : (
                                <>
                                    <Text style={styles.mainAddr} numberOfLines={1}>{displayName}</Text>
                                    <Text style={styles.subAddr} numberOfLines={2}>{displayAddress}</Text>
                                </>
                            )}
                        </View>
                        <TouchableOpacity style={styles.changeBtn} onPress={() => router.back()}>
                            <Text style={styles.changeText}>Change</Text>
                        </TouchableOpacity>
                    </View>

                    {/* House / apt */}
                    <TextInput
                        style={styles.input}
                        placeholder="House / Apartment / Shop (optional)"
                        placeholderTextColor="#9CA3AF"
                        value={house}
                        onChangeText={setHouse}
                    />

                    {/* Sender name */}
                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={styles.inputField}
                            placeholder="Sender's Name"
                            placeholderTextColor="#9CA3AF"
                            value={name}
                            onChangeText={setName}
                        />
                        <Ionicons name="person-outline" size={18} color="#9CA3AF" style={styles.inputIcon} />
                    </View>

                    {/* Sender mobile */}
                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={styles.inputField}
                            placeholder="Sender's Mobile number"
                            placeholderTextColor="#9CA3AF"
                            keyboardType="phone-pad"
                            value={mobile}
                            onChangeText={setMobile}
                        />
                        <Ionicons name="call-outline" size={18} color="#9CA3AF" style={styles.inputIcon} />
                    </View>

                    {/* Use my number checkbox */}
                    <TouchableOpacity style={styles.checkboxRow} onPress={() => setUseMyMobile(!useMyMobile)}>
                        <Ionicons
                            name={useMyMobile ? 'checkbox' : 'square-outline'}
                            size={20}
                            color={useMyMobile ? '#22C55E' : '#D1D5DB'}
                        />
                        <Text style={styles.checkboxText}>Use my mobile number</Text>
                    </TouchableOpacity>

                    {/* Save as */}
                    <Text style={styles.saveAsLabel}>Save as (optional)</Text>
                    <View style={styles.saveAsRow}>
                        {[
                            { label: 'Home', icon: 'home-outline', activeIcon: 'home' },
                            { label: 'Shop', icon: 'business-outline', activeIcon: 'business' },
                            { label: 'Other', icon: 'bookmark-outline', activeIcon: 'bookmark' },
                        ].map((item) => (
                            <TouchableOpacity
                                key={item.label}
                                style={[styles.saveAsBtn, saveAs === item.label && styles.saveAsActive]}
                                onPress={() => setSaveAs(item.label)}
                            >
                                <Ionicons
                                    name={(saveAs === item.label ? item.activeIcon : item.icon) as any}
                                    size={18}
                                    color={saveAs === item.label ? '#22C55E' : '#6B7280'}
                                />
                                <Text style={[styles.saveAsText, saveAs === item.label && styles.saveAsActiveText]}>
                                    {item.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* CTA */}
                    <TouchableOpacity
                        style={styles.confirmBtn}
                        onPress={() => router.push('/select-vehicle')}
                    >
                        <Text style={styles.confirmText}>Confirm & Proceed</Text>
                        <Ionicons name="arrow-forward" size={18} color="#fff" />
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },

    // ── Map ──
    mapContainer: {
        height: 250,
        position: 'relative',
        backgroundColor: '#E5E7EB',
    },
    mapImage: {
        ...StyleSheet.absoluteFillObject,
    },
    mapOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.05)',
    },
    backBtnCircle: {
        position: 'absolute',
        top: 50,
        left: 16,
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
    },
    centerMarker: {
        position: 'absolute',
        top: '30%',
        left: '50%',
        marginLeft: -20,
        alignItems: 'center',
    },
    markerBubble: {
        backgroundColor: '#111',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 6,
        marginBottom: 4,
    },
    markerBubbleText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '600',
    },
    markerShadow: {
        width: 12,
        height: 6,
        borderRadius: 6,
        backgroundColor: 'rgba(0,0,0,0.2)',
        marginTop: -4,
    },
    attribution: {
        position: 'absolute',
        bottom: 6,
        right: 8,
        backgroundColor: 'rgba(255,255,255,0.8)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    attributionText: {
        fontSize: 9,
        color: '#6B7280',
    },

    // ── Form ──
    formCard: {
        flex: 1,
        backgroundColor: '#fff',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        paddingHorizontal: 16,
        paddingTop: 20,
        paddingBottom: 30,
        marginTop: -20,
        elevation: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
    },
    addressHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 18,
        gap: 10,
    },
    addressInfo: { flex: 1 },
    mainAddr: { fontSize: 16, fontWeight: '700', color: '#111827' },
    subAddr: { fontSize: 12, color: '#6B7280', marginTop: 3, lineHeight: 17 },
    changeBtn: {
        borderWidth: 1.5,
        borderColor: '#22C55E',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
    },
    changeText: { fontSize: 12, color: '#22C55E', fontWeight: '600' },

    input: {
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 13,
        fontSize: 14,
        color: '#111827',
        marginBottom: 12,
        backgroundColor: '#FAFAFA',
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    inputField: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 13,
        fontSize: 14,
        color: '#111827',
        backgroundColor: '#FAFAFA',
    },
    inputIcon: {
        position: 'absolute',
        right: 14,
        top: 14,
    },
    checkboxRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        gap: 8,
    },
    checkboxText: { fontSize: 13, color: '#6B7280' },

    saveAsLabel: { fontSize: 12, color: '#9CA3AF', marginBottom: 10 },
    saveAsRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
    saveAsBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F3F4F6',
        borderRadius: 12,
        paddingVertical: 11,
        gap: 6,
    },
    saveAsActive: {
        backgroundColor: '#F0FDF4',
        borderWidth: 1.5,
        borderColor: '#22C55E',
    },
    saveAsText: { fontSize: 13, color: '#6B7280', fontWeight: '600' },
    saveAsActiveText: { color: '#22C55E', fontWeight: '700' },

    confirmBtn: {
        backgroundColor: '#22C55E',
        borderRadius: 14,
        paddingVertical: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        shadowColor: '#22C55E',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 6,
    },
    confirmText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
