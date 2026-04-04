import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

const GREEN = '#22C55E';

interface AddressData {
    house: string;
    name: string;
    mobile: string;
    useMyMobile: boolean;
    saveAs: string;
}

interface Props {
    visible: boolean;
    locationType: 'pickup' | 'drop';
    locationName?: string;
    locationAddress?: string;
    onConfirm: (data: AddressData) => void;
    onClose: () => void;
}

export default function AddressDetailSheet({
    visible,
    locationType,
    locationName,
    locationAddress,
    onConfirm,
    onClose,
}: Props) {
    const bottomSheetRef = useRef<BottomSheet>(null);
    const snapPoints = useMemo(() => ['85%'], []);

    const [house, setHouse] = useState('');
    const [name, setName] = useState('');
    const [mobile, setMobile] = useState('');
    const [useMyMobile, setUseMyMobile] = useState(false);
    const [saveAs, setSaveAs] = useState('Home');

    useEffect(() => {
        if (visible) {
            bottomSheetRef.current?.expand();
        } else {
            bottomSheetRef.current?.close();
        }
    }, [visible]);

    const { t } = useTranslation();

    const handleConfirm = useCallback(() => {
        onConfirm({ house, name, mobile, useMyMobile, saveAs });
        setHouse('');
        setName('');
        setMobile('');
        setUseMyMobile(false);
        setSaveAs('Home');
    }, [house, name, mobile, useMyMobile, saveAs, onConfirm]);

    const handleSheetChange = useCallback((index: number) => {
        if (index === -1) {
            onClose();
        }
    }, [onClose]);

    if (!visible) return null;

    return (
        <BottomSheet
            ref={bottomSheetRef}
            index={0}
            snapPoints={snapPoints}
            enablePanDownToClose
            onChange={handleSheetChange}
            backgroundStyle={styles.sheetBackground}
            handleIndicatorStyle={styles.handleIndicator}
        >
            <BottomSheetScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* Header */}
                <View style={styles.headerRow}>
                    <Text style={styles.sheetTitle}>
                        {locationType === 'pickup' ? t('pickupAddressDetails') : t('dropAddressDetails')}
                    </Text>
                    <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                        <Ionicons name="close" size={22} color="#6B7280" />
                    </TouchableOpacity>
                </View>

                {/* Location Info */}
                <View style={styles.locationCard}>
                    <View style={styles.locationPinWrapper}>
                        <Ionicons name="location" size={24} color={locationType === 'pickup' ? GREEN : '#EF4444'} />
                    </View>
                    <View style={styles.locationTextCol}>
                        <Text style={styles.locationName} numberOfLines={1}>
                            {locationName || t('selectedLocation')}
                        </Text>
                        <Text style={styles.locationAddr} numberOfLines={2}>
                            {locationAddress || t('addressWillAppear')}
                        </Text>
                    </View>
                </View>

                <View style={styles.formSection}>
                    <Text style={styles.inputLabel}>{t('addressDetailsLabel')}</Text>
                    <TextInput
                        style={styles.input}
                        placeholder={t('flatHouseNo')}
                        placeholderTextColor="#9CA3AF"
                        value={house}
                        onChangeText={setHouse}
                    />

                    <Text style={styles.inputLabel}>{t('contactPerson')}</Text>
                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={styles.input}
                            placeholder={locationType === 'pickup' ? t('senderName') : t('receiverName')}
                            placeholderTextColor="#9CA3AF"
                            value={name}
                            onChangeText={setName}
                        />
                    </View>

                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={styles.input}
                            placeholder={locationType === 'pickup' ? t('senderMobile') : t('receiverMobile')}
                            placeholderTextColor="#9CA3AF"
                            keyboardType="phone-pad"
                            value={mobile}
                            onChangeText={setMobile}
                        />
                    </View>

                    <TouchableOpacity
                        style={styles.checkboxRow}
                        onPress={() => setUseMyMobile(!useMyMobile)}
                    >
                        <Ionicons
                            name={useMyMobile ? "checkbox" : "square-outline"}
                            size={22}
                            color={useMyMobile ? GREEN : "#D1D5DB"}
                        />
                        <Text style={styles.checkboxText}>{t('autoFillMyNumber')}</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.saveAsLabel}>{t('saveAsOptional')}</Text>
                <View style={styles.saveAsRow}>
                    {[
                        { label: 'Home', icon: 'home-outline', activeIcon: 'home', key: 'homeLabel' },
                        { label: 'Shop', icon: 'business-outline', activeIcon: 'business', key: 'shopLabel' },
                        { label: 'Other', icon: 'bookmark-outline', activeIcon: 'bookmark', key: 'otherLabel' }
                    ].map((item) => (
                        <TouchableOpacity
                            key={item.label}
                            style={[styles.saveAsBtn, saveAs === item.label && styles.saveAsActive]}
                            onPress={() => setSaveAs(item.label)}
                        >
                            <Ionicons
                                name={(saveAs === item.label ? item.activeIcon : item.icon) as any}
                                size={18}
                                color={saveAs === item.label ? GREEN : "#6B7280"}
                            />
                            <Text style={[styles.saveAsText, saveAs === item.label && styles.saveAsActiveText]}>
                                {t(item.key)}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
                    <Text style={styles.confirmText}>{t('confirmAddress')}</Text>
                    <Ionicons name="checkmark-circle" size={20} color="#fff" style={{ marginLeft: 8 }} />
                </TouchableOpacity>
            </BottomSheetScrollView>
        </BottomSheet>
    );
}

const styles = StyleSheet.create({
    sheetBackground: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 25,
    },
    handleIndicator: {
        backgroundColor: '#D1D5DB',
        width: 40,
    },
    content: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        marginTop: 8,
    },
    sheetTitle: {
        fontSize: 20,
        fontWeight: '900',
        color: '#111827',
    },
    closeBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    locationCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FAFAFA',
        borderRadius: 16,
        padding: 16,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    locationPinWrapper: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    locationTextCol: {
        flex: 1,
    },
    locationName: {
        fontSize: 16,
        fontWeight: '800',
        color: '#111827',
    },
    locationAddr: {
        fontSize: 13,
        color: '#6B7280',
        marginTop: 4,
        lineHeight: 18,
    },
    formSection: {
        gap: 0,
    },
    inputLabel: {
        fontSize: 11,
        fontWeight: '900',
        color: '#9CA3AF',
        marginBottom: 8,
        letterSpacing: 1,
        marginTop: 4,
    },
    inputWrapper: {
        position: 'relative',
    },
    input: {
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 15,
        color: '#111827',
        marginBottom: 16,
        backgroundColor: '#fff',
        fontWeight: '600',
    },
    inputIcon: {
        position: 'absolute',
        right: 14,
        top: 16,
    },
    checkboxRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    checkboxText: {
        fontSize: 13,
        color: '#6B7280',
        marginLeft: 10,
        fontWeight: '500',
    },
    saveAsLabel: {
        fontSize: 12,
        color: '#9CA3AF',
        marginBottom: 10,
        fontWeight: '600',
    },
    saveAsRow: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 28,
    },
    saveAsBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F3F4F6',
        borderRadius: 12,
        paddingVertical: 12,
        gap: 6,
    },
    saveAsActive: {
        backgroundColor: '#F0FDF4',
        borderWidth: 1.5,
        borderColor: GREEN,
    },
    saveAsText: {
        fontSize: 13,
        color: '#6B7280',
        fontWeight: '600',
    },
    saveAsActiveText: {
        color: GREEN,
        fontWeight: '700',
    },
    confirmBtn: {
        backgroundColor: GREEN,
        borderRadius: 16,
        paddingVertical: 18,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    confirmText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '800',
    },
});
