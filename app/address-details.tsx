import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

import InteractiveMap from '../src/components/InteractiveMap';
import { reverseGeocode } from '../src/services/olaMapsApi';
import { useBookingStore } from '../src/store/useBookingStore';

// Default Delhi coords used when no location is selected yet
const DEFAULT_LAT = 28.6139;
const DEFAULT_LNG = 77.2090;

export default function AddressDetailsScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const { t } = useTranslation();
    const { pickups, drops, activeAddressId, addressSheetType, setPickups, setDrops } = useBookingStore();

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

    const [currentLat, setCurrentLat] = useState(activeEntry?.location?.lat ?? DEFAULT_LAT);
    const [currentLng, setCurrentLng] = useState(activeEntry?.location?.lng ?? DEFAULT_LNG);
    const hasLocation = !!activeEntry?.location;

    // ── Reverse geocode to get readable address ───────────────────────────────
    useEffect(() => {
        const resolve = async () => {
            setResolving(true);
            try {
                const result = await reverseGeocode(currentLat, currentLng);
                if (result) {
                    setResolvedAddress(result);
                }
            } catch (err) {
                console.error('[AddressDetails] geocode error:', err);
            } finally {
                setResolving(false);
            }
        };

        resolve();
    }, [currentLat, currentLng]);

    const displayName = resolvedAddress?.name || activeEntry?.location?.name || t('setYourLocation');
    const displayAddress = resolvedAddress?.address || activeEntry?.location?.address || t('tapOnMapToContinue');

    const handleConfirm = () => {
        const details = { house, name, mobile, saveAs };
        const location = {
            lat: currentLat,
            lng: currentLng,
            name: resolvedAddress?.name || activeEntry?.location?.name || house || t('setYourLocation'),
            address: resolvedAddress?.address || activeEntry?.location?.address || house || '',
        };

        if (addressSheetType === 'pickup') {
            setPickups(prev =>
                prev.map(p => p.id === activeAddressId ? { ...p, location, details } : p)
            );
        } else {
            setDrops(prev =>
                prev.map(d => d.id === activeAddressId ? { ...d, location, details } : d)
            );
        }
        router.back();
    };


    return (
        <View style={styles.container}>
            {/* ── Map (Interactive Ola Map) ── */}
            <View style={styles.mapContainer}>
                <InteractiveMap 
                    lat={currentLat} 
                    lng={currentLng} 
                    onLocationChange={(lat, lng) => {
                        setCurrentLat(lat);
                        setCurrentLng(lng);
                    }}
                />

                {/* Back button */}
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtnCircle}>
                    <Ionicons name="chevron-back" size={22} color="#111" />
                </TouchableOpacity>

                {/* Full screen button */}
                <TouchableOpacity 
                    onPress={() => router.push({ pathname: '/select-on-map', params: { returnTo: 'back' } })} 
                    style={styles.expandBtn}
                >
                    <Ionicons name="expand" size={20} color="#111" />
                </TouchableOpacity>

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
                            <Text style={styles.changeText}>{t('change')}</Text>
                        </TouchableOpacity>
                    </View>

                    {/* House / apt */}
                    <TextInput
                        style={styles.input}
                        placeholder={t('housePlaceholder')}
                        placeholderTextColor="#9CA3AF"
                        value={house}
                        onChangeText={setHouse}
                    />

                    {/* Sender name */}
                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={styles.inputField}
                            placeholder={addressSheetType === 'pickup' ? t('senderName') : t('receiverName')}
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
                            placeholder={addressSheetType === 'pickup' ? t('senderMobile') : t('receiverMobile')}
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
                        <Text style={styles.checkboxText}>{t('useMyMobile')}</Text>
                    </TouchableOpacity>

                    {/* Save as */}
                    <Text style={styles.saveAsLabel}>{t('saveAsOptional')}</Text>
                    <View style={styles.saveAsRow}>
                        {[
                            { label: 'Home', icon: 'home-outline', activeIcon: 'home', key: 'homeLabel' },
                            { label: 'Shop', icon: 'business-outline', activeIcon: 'business', key: 'shopLabel' },
                            { label: 'Other', icon: 'bookmark-outline', activeIcon: 'bookmark', key: 'otherLabel' },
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
                                    {t(item.key)}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* CTA */}
                    <TouchableOpacity
                        style={styles.confirmBtn}
                        onPress={handleConfirm}
                    >
                        <Text style={styles.confirmText}>{t('confirmAndProceed')}</Text>
                        <Ionicons name="arrow-forward" size={18} color="#fff" />
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    mapContainer: { width: '100%', height: '42%', position: 'relative' },
    mapImage: { width: '100%', height: '100%' },
    backBtnCircle: {
        position: 'absolute',
        top: 50,
        left: 20,
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
    },
    attribution: {
        position: 'absolute',
        bottom: 10,
        left: 10,
        backgroundColor: 'rgba(255,255,255,0.7)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    attributionText: { fontSize: 8, color: '#666' },
    formCard: {
        flex: 1,
        backgroundColor: '#fff',
        marginTop: -25,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        paddingHorizontal: 20,
        paddingTop: 25,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 10,
    },
    expandBtn: {
        position: 'absolute',
        top: 50,
        right: 20,
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
    },
    addressHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 25,
        gap: 15,
    },
    addressInfo: { flex: 1 },
    mainAddr: { fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 4 },
    subAddr: { fontSize: 14, color: '#6B7280', lineHeight: 20 },
    changeBtn: {
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
    },
    changeText: { fontSize: 13, fontWeight: '700', color: '#22C55E' },
    input: {
        backgroundColor: '#F9FAFB',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderRadius: 14,
        fontSize: 15,
        color: '#111',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        marginBottom: 16,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        marginBottom: 16,
        paddingHorizontal: 16,
    },
    inputField: { flex: 1, paddingVertical: 14, fontSize: 15, color: '#111' },
    inputIcon: { marginLeft: 10 },
    checkboxRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 25,
        marginLeft: 4,
    },
    checkboxText: { fontSize: 14, color: '#4B5563', fontWeight: '500' },
    saveAsLabel: {
        fontSize: 12,
        fontWeight: '800',
        color: '#9CA3AF',
        letterSpacing: 1,
        marginBottom: 12,
        marginLeft: 4,
    },
    saveAsRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 35,
    },
    saveAsBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#F9FAFB',
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    saveAsActive: {
        backgroundColor: '#E7F9ED',
        borderColor: '#22C55E',
    },
    saveAsText: { fontSize: 14, fontWeight: '700', color: '#6B7280' },
    saveAsActiveText: { color: '#22C55E' },
    confirmBtn: {
        backgroundColor: '#22C55E',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingVertical: 18,
        borderRadius: 16,
        marginBottom: 30,
        shadowColor: '#22C55E',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    confirmText: { color: '#fff', fontSize: 18, fontWeight: '800' },
});
