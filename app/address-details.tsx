import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as Contacts from 'expo-contacts';
import {
    ActivityIndicator,
    FlatList,
    Keyboard,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

import InteractiveMap from '../src/components/InteractiveMap';
import { Colors } from '../src/constants/Colors';
import { reverseGeocode } from '../src/services/olaMapsApi';
import { useBookingStore } from '../src/store/useBookingStore';
import { useAuthStore } from '../src/store/useAuthStore';
import { customerApi } from '../src/services/customerApi';

// Default Delhi coords used when no location is selected yet
const DEFAULT_LAT = 28.6139;
const DEFAULT_LNG = 77.2090;

export default function AddressDetailsScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const { t } = useTranslation();
    const { pickups, drops, activeAddressId, addressSheetType, setPickups, setDrops } = useBookingStore();
    const { user } = useAuthStore();

    const [locationTag, setLocationTag] = useState('');
    const [house, setHouse] = useState('');
    const [name, setName] = useState('');
    const [mobile, setMobile] = useState('');
    const [useMyMobile, setUseMyMobile] = useState(false);
    const [saveAs, setSaveAs] = useState('');
    const [resolvedAddress, setResolvedAddress] = useState<{ name: string; address: string } | null>(null);
    const [resolving, setResolving] = useState(false);
    const [isLocating, setIsLocating] = useState(false);

    // Contacts state
    const [contacts, setContacts] = useState<Contacts.Contact[]>([]);
    const [filteredContacts, setFilteredContacts] = useState<Contacts.Contact[]>([]);
    const [showContactsModal, setShowContactsModal] = useState(false);
    const [contactsLoading, setContactsLoading] = useState(false);
    const [contactsSearch, setContactsSearch] = useState('');

    // ── Determine active location from store ──────────────────────────────────
    const activeEntry =
        addressSheetType === 'pickup'
            ? pickups.find(p => p.id === activeAddressId)
            : drops.find(d => d.id === activeAddressId);

    // -- Auto-detect location on load if missing --
    useEffect(() => {
        const autoLocate = async () => {
            if (!activeEntry?.location) {
                setIsLocating(true);
                try {
                    const { status } = await Location.requestForegroundPermissionsAsync();
                    if (status === 'granted') {
                        const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
                        setCurrentLat(location.coords.latitude);
                        setCurrentLng(location.coords.longitude);
                    }
                } catch (err) {
                    console.error('[AddressDetails] auto-locate error:', err);
                } finally {
                    setIsLocating(false);
                }
            }
        };
        autoLocate();
    }, [activeEntry?.id]);

    // ── Determine intelligent fallback coordinates ─────────────────────────────
    const getFallbackCoords = () => {
        // If we have an existing location for this point, use it
        if (activeEntry?.location) return { lat: activeEntry.location.lat, lng: activeEntry.location.lng };

        // If it's a drop, try to find the previous drop or the first pickup
        if (addressSheetType === 'drop') {
            const dropIdx = drops.findIndex(d => d.id === activeAddressId);
            if (dropIdx > 0 && drops[dropIdx - 1].location) {
                return { lat: drops[dropIdx - 1].location!.lat, lng: drops[dropIdx - 1].location!.lng };
            }
            if (pickups.length > 0 && pickups[0].location) {
                return { lat: pickups[0].location!.lat, lng: pickups[0].location!.lng };
            }
        }
        
        // Default to Delhi if no sequence found
        return { lat: DEFAULT_LAT, lng: DEFAULT_LNG };
    };

    const fallback = getFallbackCoords();
    
    // -- Extract existing markers for orientation --
    const getExistingMarkers = () => {
        const markers: { lat: number; lng: number; type: 'pickup' | 'drop' }[] = [];
        pickups.forEach(p => {
            if (p.location && p.id !== activeAddressId) {
                markers.push({ lat: p.location.lat, lng: p.location.lng, type: 'pickup' });
            }
        });
        drops.forEach(d => {
            if (d.location && d.id !== activeAddressId) {
                markers.push({ lat: d.location.lat, lng: d.location.lng, type: 'drop' });
            }
        });
        return markers;
    };

    const existingMarkers = getExistingMarkers();
    const [currentLat, setCurrentLat] = useState(fallback.lat);
    const [currentLng, setCurrentLng] = useState(fallback.lng);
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

    const handleConfirm = async () => {
        const details = { house, name, mobile, saveAs, locationTag };
        const location = {
            lat: currentLat,
            lng: currentLng,
            name: locationTag || resolvedAddress?.name || activeEntry?.location?.name || t('setYourLocation'),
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

        const label = saveAs === 'Other' ? locationTag : saveAs;
        if (label) {
            try {
                await customerApi.addAddress({
                    label,
                    addressLine: house ? `${house}, ${location.address}` : location.address,
                    latitude: location.lat,
                    longitude: location.lng,
                    isDefault: true,
                });
            } catch (err) {
                console.error('[AddressDetails] save address error:', err);
            }
        }

        router.back();
    };


    // Contacts integration
    const openContacts = async () => {
        try {
            Keyboard.dismiss();
            const { status } = await Contacts.requestPermissionsAsync();
            if (status === 'granted') {
                setShowContactsModal(true);
                setContactsLoading(true);
                const { data } = await Contacts.getContactsAsync({
                    fields: [Contacts.Fields.PhoneNumbers],
                    sort: Contacts.SortTypes.FirstName,
                });
                
                if (data.length > 0) {
                    const withPhones = data.filter(c => c.phoneNumbers && c.phoneNumbers.length > 0);
                    setContacts(withPhones);
                    setFilteredContacts(withPhones);
                }
            } else {
                alert('Contacts permission is required to use this feature.');
            }
        } catch (error) {
            console.error('Error fetching contacts:', error);
        } finally {
            setContactsLoading(false);
        }
    };

    const handleSearchContacts = (text: string) => {
        setContactsSearch(text);
        if (text.trim() === '') {
            setFilteredContacts(contacts);
        } else {
            const query = text.toLowerCase();
            const filtered = contacts.filter(c => 
                (c.name && c.name.toLowerCase().includes(query)) ||
                (c.phoneNumbers && c.phoneNumbers.some(p => p.number?.includes(query)))
            );
            setFilteredContacts(filtered);
        }
    };

    const selectContact = (contact: Contacts.Contact) => {
        if (contact.name) setName(contact.name);
        if (contact.phoneNumbers && contact.phoneNumbers.length > 0) {
            const rawPhone = contact.phoneNumbers[0].number || '';
            const cleaned = rawPhone.replace(/\D/g, '');
            setMobile(cleaned.length >= 10 ? cleaned.slice(-10) : cleaned);
        }
        setShowContactsModal(false);
        setContactsSearch('');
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
                    markers={existingMarkers}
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
                <ScrollView 
                    showsVerticalScrollIndicator={false} 
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ paddingBottom: 20 }}
                >

                    {/* Header: Location & Pin */}
                    <View style={styles.locationHeaderRow}>
                        <View style={styles.pinIconWrapper}>
                            <Ionicons name="location" size={26} color={Colors.primary} />
                        </View>
                        <View style={styles.locationContentWrapper}>
                            <View style={styles.titleInputRow}>
                                <TextInput
                                    style={styles.locationTitleInput}
                                    placeholder="Flat / House / Office No."
                                    placeholderTextColor="#9CA3AF"
                                    value={house}
                                    onChangeText={setHouse}
                                />
                                <TouchableOpacity style={styles.changeBtn} onPress={() => router.back()}>
                                    <Text style={styles.changeText}>{t('change') || 'Change'}</Text>
                                </TouchableOpacity>
                            </View>

                            <Text style={styles.addressText} numberOfLines={2}>
                                {resolving ? 'Loading...' : (displayAddress || 'No Address Found')}
                            </Text>
                        </View>
                    </View>

                    {/* Divider */}
                    <View style={styles.divider} />



                    {/* Sender / Receiver name */}
                    <View style={styles.inputGroup}>
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.inputField}
                                placeholder={addressSheetType === 'pickup' ? "Sender's Name" : "Receiver's Name"}
                                placeholderTextColor="#9CA3AF"
                                value={name}
                                onChangeText={setName}
                            />
                            <TouchableOpacity onPress={openContacts}>
                                <Ionicons name="book" size={20} color={Colors.primary} style={styles.inputIcon} />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Sender / Receiver mobile */}
                    <View style={styles.inputGroup}>
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.inputField}
                                placeholder={addressSheetType === 'pickup' ? "Sender's Mobile number" : "Receiver's Mobile number"}
                                placeholderTextColor="#9CA3AF"
                                keyboardType="phone-pad"
                                value={mobile}
                                onChangeText={setMobile}
                            />
                        </View>
                    </View>

                    {/* Use my number checkbox */}
                    <View style={styles.useMyNumberRow}>
                        <TouchableOpacity
                            style={styles.checkboxTouch}
                            activeOpacity={0.7}
                            onPress={() => {
                                setUseMyMobile(!useMyMobile);
                                if (!useMyMobile) {
                                    setMobile(user?.phone || '9876543210');
                                } else {
                                    setMobile('');
                                }
                            }}
                        >
                            <View style={[styles.checkboxBox, useMyMobile && styles.checkboxBoxActive]}>
                                {useMyMobile && <Ionicons name="checkmark" size={14} color="#fff" />}
                            </View>
                            <Text style={styles.checkboxText}>
                                Use my mobile number{user?.phone ? ` : ${user.phone}` : ''}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* Save as */}
                    <Text style={styles.saveAsLabel}>Save as <Text style={styles.saveAsLabelOptional}>(Optional)</Text></Text>
                    <View style={styles.saveAsRow}>
                        {[
                            { label: 'Home', icon: 'home-outline', activeIcon: 'home', key: 'homeLabel' },
                            { label: 'Shop', icon: 'business-outline', activeIcon: 'business', key: 'shopLabel' },
                            { label: 'Other', icon: 'heart-outline', activeIcon: 'heart', key: 'otherLabel' },
                        ].map((item) => (
                            <TouchableOpacity
                                key={item.label}
                                style={[styles.saveAsBtn, saveAs === item.label && styles.saveAsActive]}
                                onPress={() => setSaveAs(saveAs === item.label ? '' : item.label)}
                                activeOpacity={0.7}
                            >
                                <Ionicons
                                    name={(saveAs === item.label ? item.activeIcon : item.icon) as any}
                                    size={18}
                                    color={saveAs === item.label ? Colors.primary : '#6B7280'}
                                />
                                <Text style={[styles.saveAsText, saveAs === item.label && styles.saveAsActiveText]}>
                                    {item.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                    
                    {saveAs === 'Other' && (
                        <View style={[styles.inputGroup, { marginTop: 16 }]}>
                            <View style={styles.inputContainer}>
                                <TextInput
                                    style={styles.inputField}
                                    placeholder="Enter location name (e.g. Mom's place)"
                                    placeholderTextColor="#9CA3AF"
                                    value={locationTag}
                                    onChangeText={setLocationTag}
                                />
                            </View>
                        </View>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Fixed Footer */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.confirmBtn}
                    onPress={handleConfirm}
                    activeOpacity={0.8}
                >
                    <Text style={styles.confirmText}>{t('confirmAndProceed')}</Text>
                    <Ionicons name="arrow-forward" size={20} color="#fff" />
                </TouchableOpacity>
            </View>

            {/* Contacts Modal */}
            <Modal visible={showContactsModal} animationType="slide" transparent={false}>
                <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: 50 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 16 }}>
                        <TouchableOpacity onPress={() => { setShowContactsModal(false); setContactsSearch(''); }} style={{ padding: 8, marginLeft: -8 }}>
                            <Ionicons name="close" size={24} color="#111" />
                        </TouchableOpacity>
                        <Text style={{ fontSize: 18, fontWeight: '700', marginLeft: 10 }}>Select Contact</Text>
                    </View>
                    
                    <View style={{ paddingHorizontal: 20, paddingBottom: 10 }}>
                        <View style={[styles.inputContainer, { height: 44, borderRadius: 12 }]}>
                            <Ionicons name="search" size={18} color="#9CA3AF" />
                            <TextInput 
                                style={{ flex: 1, fontSize: 15, paddingHorizontal: 10, color: '#111' }}
                                placeholder="Search contacts..."
                                placeholderTextColor="#9CA3AF"
                                value={contactsSearch}
                                onChangeText={handleSearchContacts}
                            />
                        </View>
                    </View>

                    {contactsLoading ? (
                        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />
                    ) : (
                        <FlatList 
                            data={filteredContacts}
                            keyExtractor={(item, index) => item.id || index.toString()}
                            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }}
                            renderItem={({ item }) => (
                                <TouchableOpacity 
                                    style={{ paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}
                                    onPress={() => selectContact(item)}
                                >
                                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>{item.name}</Text>
                                    {item.phoneNumbers && item.phoneNumbers.length > 0 && (
                                        <Text style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>{item.phoneNumbers[0].number}</Text>
                                    )}
                                </TouchableOpacity>
                            )}
                            ListEmptyComponent={
                                <Text style={{ textAlign: 'center', color: '#6B7280', marginTop: 40 }}>No contacts found.</Text>
                            }
                        />
                    )}
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    mapContainer: { flex: 1, width: '100%', position: 'relative' },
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

    // Header Row with Location and Pin
    locationHeaderRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 8,
    },
    pinIconWrapper: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#EBF3FF',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    locationContentWrapper: {
        flex: 1,
    },
    titleInputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    locationTitleInput: {
        flex: 1,
        fontSize: 15,
        fontWeight: '700',
        color: '#111827',
        padding: 0,
        height: 24,
    },
    changeBtn: {
        backgroundColor: '#fff',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: Colors.primary,
        marginLeft: 10,
    },
    changeText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.primary,
    },
    addressText: {
        fontSize: 12,
        color: '#6B7280',
        lineHeight: 18,
    },
    divider: {
        height: 1,
        backgroundColor: '#F3F4F6',
        marginBottom: 12,
    },

    // Clean Input Styles
    inputGroup: {
        marginBottom: 10,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 8,
        marginLeft: 4,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8F9FA',
        borderWidth: 1,
        borderColor: '#F3F4F6',
        borderRadius: 10,
        paddingHorizontal: 16,
        height: 48,
    },
    inputField: {
        flex: 1,
        fontSize: 14,
        color: '#111827',
        fontWeight: '500',
    },
    inputIcon: {
        marginLeft: 8,
    },

    // Checkbox Style
    useMyNumberRow: {
        marginBottom: 16,
        paddingHorizontal: 4,
    },
    checkboxTouch: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    checkboxBox: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: '#D1D5DB',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fff',
    },
    checkboxBoxActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    checkboxText: {
        fontSize: 14,
        color: '#374151',
        fontWeight: '600'
    },

    // Save As Row
    saveAsLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 12,
        marginLeft: 4,
    },
    saveAsLabelOptional: {
        fontWeight: '400',
        color: '#111827',
    },
    saveAsRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 0,
    },
    saveAsBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: '#fff',
        paddingVertical: 10,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    saveAsActive: {
        borderColor: Colors.primary,
        backgroundColor: '#EBF3FF',
    },
    saveAsText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#6B7280'
    },
    saveAsActiveText: {
        color: Colors.primary
    },

    // Confirm Button
    footer: {
        paddingHorizontal: 20,
        paddingTop: 15,
        paddingBottom: Platform.OS === 'ios' ? 34 : 20,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    confirmBtn: {
        backgroundColor: Colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 16,
        gap: 8,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    confirmText: {
        color: Colors.accent,
        fontSize: 18,
        fontWeight: '800'
    },
});
