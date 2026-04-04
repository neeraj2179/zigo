import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Dimensions,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const { width } = Dimensions.get('window');
const GREEN = '#22C55E';
const LIGHT_GREEN = '#F0FDF4';

const CATEGORIES = [
    { id: '1', label: 'electrical', icon: 'flash-outline' },
    { id: '2', label: 'furniture', icon: 'bed-outline' },
    { id: '3', label: 'foodFresh', icon: 'restaurant-outline' },
    { id: '4', label: 'fmcg', icon: 'cart-outline' },
    { id: '5', label: 'documents', icon: 'document-text-outline' },
    { id: '6', label: 'clothing', icon: 'shirt-outline' },
    { id: '7', label: 'medicine', icon: 'medical-outline' },
    { id: '8', label: 'fragile', icon: 'wine-outline' },
    { id: '9', label: 'others', icon: 'ellipsis-horizontal-outline' },
];

const WEIGHTS = ['< 20 kg', '20 - 100 kg', '100 - 500 kg', '> 500 kg'];
const VALUES = ['< ₹5,000', '₹5,000 - ₹50,000', '> ₹50,000'];
const QUANTITIES = ['1', '2', '5', '12', '20', '50+'];
const PACKAGE_TYPES = ['Box/Carton', 'Bag', 'Pallet', 'Crate', 'Other'];

interface GoodsItem {
    id: string;
    categoryId: string;
    packageType: string;
    quantity: string;
    value: string;
    weight: string;
    pickupLocId: string;
    dropLocId: string;
    handlingNote: string;
    deliveryNote: string;
}
interface LocationEntry {
    id: string;
    location: { name: string; address: string } | null;
}

interface Props {
    visible: boolean;
    pickups: LocationEntry[];
    drops: LocationEntry[];
    onConfirm: (data: any) => void;
    onClose: () => void;
}

export default function GoodsDetailSheet({
    visible,
    pickups,
    drops,
    onConfirm,
    onClose
}: Props) {
    const bottomSheetRef = useRef<BottomSheet>(null);
    const snapPoints = useMemo(() => ['95%'], []);
    const { t } = useTranslation();

    const [items, setItems] = useState<GoodsItem[]>([]);
    const [selectedCategoryId, setSelectedCategoryId] = useState<string>('1');
    const [pickingLocation, setPickingLocation] = useState<{ itemId: string, type: 'pickup' | 'drop' } | null>(null);

    useEffect(() => {
        if (visible && items.length === 0) {
            addItem('1');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible]);

    useEffect(() => {
        if (visible) {
            bottomSheetRef.current?.expand();
        } else {
            bottomSheetRef.current?.close();
        }
    }, [visible]);

    const handleSheetChange = useCallback((index: number) => {
        if (index === -1) onClose();
    }, [onClose]);

    const addItem = (catId: string) => {
        const newItem: GoodsItem = {
            id: Math.random().toString(36).substr(2, 9),
            categoryId: catId,
            packageType: PACKAGE_TYPES[0],
            quantity: QUANTITIES[0],
            value: VALUES[0],
            weight: WEIGHTS[0],
            pickupLocId: pickups.length > 0 ? pickups[0].id : '',
            dropLocId: drops.length > 0 ? drops[0].id : '',
            handlingNote: '',
            deliveryNote: '',
        };
        setItems(prev => [newItem, ...prev]); // Add to top for better visibility
        setSelectedCategoryId(catId);
    };

    const updateItem = (id: string, updates: Partial<GoodsItem>) => {
        setItems(prev => prev.map(item => item.id === id ? { ...item, ...updates } : item));
    };

    const removeItem = (id: string) => {
        setItems(prev => prev.filter(item => item.id !== id));
    };

    const renderChipGroup = (label: string, options: string[], currentValue: string, onSelect: (val: string) => void) => (
        <View style={styles.chipGroup}>
            <Text style={styles.packageLabel}>{label}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
                {options.map((opt, idx) => (
                    <TouchableOpacity
                        key={`${opt}-${idx}`}
                        style={[styles.miniChip, currentValue === opt && styles.miniChipSelected]}
                        onPress={() => onSelect(opt)}
                    >
                        <Text style={[styles.miniChipText, currentValue === opt && styles.miniChipTextSelected]}>{opt}</Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>
        </View>
    );

    const renderCategory = (item: typeof CATEGORIES[0]) => {
        const itemCount = items.filter(i => i.categoryId === item.id).length;
        const isSelected = selectedCategoryId === item.id;

        return (
            <TouchableOpacity
                key={item.id}
                style={styles.catBtn}
                onPress={() => {
                    setSelectedCategoryId(item.id);
                    addItem(item.id);
                }}
            >
                <View style={[styles.catIconWrap, itemCount > 0 && styles.catIconWrapActive]}>
                    <Ionicons
                        name={item.icon as any}
                        size={24}
                        color={itemCount > 0 ? '#fff' : '#4B5563'}
                    />
                    {itemCount > 0 && (
                        <View style={styles.countBadge}>
                            <Text style={styles.countText}>{itemCount}</Text>
                        </View>
                    )}
                </View>
                <Text style={[styles.catLabel, itemCount > 0 && styles.catLabelActive]}>
                    {t(item.label)}
                </Text>
            </TouchableOpacity>
        );
    };

    const renderLocationSelector = (item: GoodsItem, type: 'pickup' | 'drop') => {
        const isPickup = type === 'pickup';
        const locationList = isPickup ? pickups : drops;
        const selectedId = isPickup ? item.pickupLocId : item.dropLocId;
        const selectedLoc = locationList.find(l => l.id === selectedId) || locationList[0];

        const label = isPickup ? t('pickupPoint') : t('dropPoint');
        const icon = isPickup ? 'pin' : 'location';
        const iconColor = isPickup ? GREEN : '#EF4444';

        if (locationList.length <= 1) {
            return (
                <View style={styles.staticStopRow}>
                    <Text style={styles.packageLabel}>{label}</Text>
                    <View style={styles.staticStopContainer}>
                        <Ionicons name={icon} size={14} color={iconColor} />
                        <Text style={styles.staticStopText} numberOfLines={1}>
                            {selectedLoc?.location?.name || (isPickup ? t('pickup') + ' 1' : t('dropoff') + ' 1')}
                        </Text>
                    </View>
                </View>
            );
        }

        return (
            <View style={styles.stopSelectionRow}>
                <Text style={styles.packageLabel}>{label}</Text>
                <TouchableOpacity
                    style={styles.locationPickerBtn}
                    onPress={() => setPickingLocation({ itemId: item.id, type })}
                >
                    <View style={styles.locationPickerLeft}>
                        <Ionicons name={icon} size={16} color={iconColor} />
                        <Text style={styles.locationPickerText} numberOfLines={1}>
                            {selectedLoc?.location?.name || (isPickup ? t('pickup') : t('dropoff'))}
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
                </TouchableOpacity>
            </View>
        );
    };

    const renderItemCard = (item: GoodsItem, index: number) => {
        const category = CATEGORIES.find(c => c.id === item.categoryId) || CATEGORIES[0];

        return (
            <View key={item.id} style={styles.packageCard}>
                {/* Header */}
                <View style={styles.packageCardHeader}>
                    <View style={styles.packageCardTitleRow}>
                        <View style={styles.categoryIconHeader}>
                            <Ionicons name={category.icon as any} size={20} color={GREEN} />
                        </View>
                        <Text style={styles.packageCardTitle}>{t(category.label)}</Text>
                    </View>
                    <TouchableOpacity onPress={() => removeItem(item.id)} style={styles.removeBtn}>
                        <Ionicons name="trash" size={18} color="#EF4444" />
                    </TouchableOpacity>
                </View>

                {/* Selection Groups */}
                <View style={styles.selectionGrid}>
                    {renderChipGroup(t('packageType'), PACKAGE_TYPES.map(p => t(p.toLowerCase().replace(' ', ''))), item.packageType, (val) => updateItem(item.id, { packageType: val }))}
                    {renderChipGroup(t('quantity'), QUANTITIES, item.quantity, (val) => updateItem(item.id, { quantity: val }))}
                    {renderChipGroup(t('weightRange'), WEIGHTS, item.weight, (val) => updateItem(item.id, { weight: val }))}
                </View>

                <View style={styles.dividerLight} />

                {/* Refined Stop Selection */}
                <View style={styles.stopSelectionSection}>
                    {renderLocationSelector(item, 'pickup')}
                    <View style={{ height: 12 }} />
                    {renderLocationSelector(item, 'drop')}
                </View>
            </View>
        );
    };

    const LocationPickerModal = () => {
        if (!pickingLocation) return null;

        const { type, itemId } = pickingLocation;
        const isPickup = type === 'pickup';
        const options = isPickup ? pickups : drops;
        const currentItem = items.find(i => i.id === itemId);
        const selectedId = isPickup ? currentItem?.pickupLocId : currentItem?.dropLocId;

        return (
            <Modal
                transparent
                visible={!!pickingLocation}
                animationType="fade"
                onRequestClose={() => setPickingLocation(null)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setPickingLocation(null)}
                >
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>{isPickup ? t('selectPickupPoint') : t('selectDropPoint')}</Text>
                            <TouchableOpacity onPress={() => setPickingLocation(null)}>
                                <Ionicons name="close" size={20} color="#6B7280" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalScroll}>
                            {options.map((opt, idx) => (
                                <TouchableOpacity
                                    key={opt.id}
                                    style={[
                                        styles.optionItem,
                                        selectedId === opt.id && styles.optionItemSelected
                                    ]}
                                    onPress={() => {
                                        updateItem(itemId, isPickup ? { pickupLocId: opt.id } : { dropLocId: opt.id });
                                        setPickingLocation(null);
                                    }}
                                >
                                    <View style={styles.optionLeft}>
                                        <View style={[
                                            styles.optionIconWrap,
                                            selectedId === opt.id && (isPickup ? styles.optionIconWrapPickup : styles.optionIconWrapDrop)
                                        ]}>
                                            <Ionicons
                                                name={isPickup ? 'pin' : 'location'}
                                                size={16}
                                                color={selectedId === opt.id ? '#fff' : (isPickup ? GREEN : '#EF4444')}
                                            />
                                        </View>
                                        <View>
                                            <Text style={styles.optionName}>{opt.location?.name || `${isPickup ? t('pickup') : t('dropoff')} ${idx + 1}`}</Text>
                                            <Text style={styles.optionAddr} numberOfLines={1}>{opt.location?.address || t('addressWillAppear')}</Text>
                                        </View>
                                    </View>
                                    {selectedId === opt.id && (
                                        <Ionicons name="checkmark-circle" size={20} color={GREEN} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </TouchableOpacity>
            </Modal>
        );
    };

    return (
        <BottomSheet
            ref={bottomSheetRef}
            index={visible ? 0 : -1}
            snapPoints={snapPoints}
            enablePanDownToClose
            onChange={handleSheetChange}
            backgroundStyle={styles.sheetBackground}
            handleIndicatorStyle={styles.handleIndicator}
        >
            <BottomSheetScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>{t('selectGoodsCategory')}</Text>
                    <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                        <Ionicons name="close" size={24} color="#000" />
                    </TouchableOpacity>
                </View>

                <View style={styles.container}>
                    {/* Category Grid */}
                    <View style={styles.gridContainer}>
                        {CATEGORIES.map(renderCategory)}
                    </View>

                    <View style={styles.divider} />

                    {items.map((item, index) => renderItemCard(item, index))}

                    <TouchableOpacity
                        style={styles.confirmBtn}
                        onPress={() => onConfirm(items)}
                    >
                        <Text style={styles.confirmBtnText}>{t('confirmAndContinue')}</Text>
                        <Ionicons name="arrow-forward" size={18} color="#fff" style={{ marginLeft: 8 }} />
                    </TouchableOpacity>
                </View>
            </BottomSheetScrollView>
            <LocationPickerModal />
        </BottomSheet>
    );
}

const styles = StyleSheet.create({
    sheetBackground: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
    },
    handleIndicator: {
        backgroundColor: '#E5E7EB',
        width: 40,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 20,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '900',
        color: '#111827',
    },
    closeBtn: {
        padding: 4,
    },
    container: {
        flex: 1,
        paddingHorizontal: 20,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        paddingBottom: 10,
    },
    catBtn: {
        width: (width - 60) / 3,
        alignItems: 'center',
        padding: 10,
    },
    catBtnSelected: {
        // can add background here if needed
    },
    catIconWrap: {
        width: 50,
        height: 50,
        borderRadius: 16,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    catIconWrapActive: {
        backgroundColor: GREEN,
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    countBadge: {
        position: 'absolute',
        top: -5,
        right: -5,
        backgroundColor: '#000',
        width: 18,
        height: 18,
        borderRadius: 9,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#fff',
    },
    countText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '900',
    },
    catLabel: {
        fontSize: 11,
        fontWeight: '700',
        color: '#6B7280',
        textAlign: 'center',
    },
    catLabelActive: {
        color: GREEN,
        fontWeight: '800',
    },
    divider: {
        height: 1,
        backgroundColor: '#F3F4FB',
        marginVertical: 10,
    },
    dividerLight: {
        height: 1,
        backgroundColor: 'rgba(0,0,0,0.05)',
        marginVertical: 15,
    },
    /* Package Card Refinement */
    packageCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 20,
        marginTop: 10,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#F3F4FB',
    },
    packageCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    packageCardTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    categoryIconHeader: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#F0FDF4',
        alignItems: 'center',
        justifyContent: 'center',
    },
    packageCardTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: '#111827',
    },
    removeBtn: {
        padding: 4,
    },
    selectionGrid: {
        gap: 16,
        marginBottom: 20,
    },
    chipGroup: {
        gap: 8,
    },
    chipScroll: {
        gap: 10,
        paddingRight: 20,
        paddingVertical: 4,
    },
    packageLabel: {
        fontSize: 10,
        fontWeight: '900',
        color: '#9CA3AF',
        letterSpacing: 1,
        marginBottom: 8,
        textTransform: 'uppercase',
    },
    miniChip: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 14,
        backgroundColor: '#F9FAFB',
        borderWidth: 1.5,
        borderColor: '#F3F4FB',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    miniChipSelected: {
        backgroundColor: '#F0FDF4',
        borderColor: GREEN,
    },
    miniChipText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#6B7280',
    },
    miniChipTextSelected: {
        color: GREEN,
        fontWeight: '800',
    },
    stopSelectionSection: {
        marginTop: 4,
    },
    stopScroll: {
        gap: 8,
        paddingRight: 20,
        marginTop: 4,
    },
    stopChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4FB',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 6,
        borderWidth: 1,
        borderColor: '#F3F4FB',
    },
    stopChipSelected: {
        backgroundColor: GREEN,
        borderColor: GREEN,
    },
    stopChipSelectedDrop: {
        backgroundColor: '#EF4444',
        borderColor: '#EF4444',
    },
    stopChipText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#4B5563',
    },
    stopChipTextSelected: {
        color: '#fff',
        fontWeight: '800',
    },
    notesRow: {
        flexDirection: 'row',
        gap: 20,
        marginTop: 4,
    },
    noteBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    noteBtnText: {
        fontSize: 13,
        fontWeight: '800',
        color: '#4B5563',
    },
    confirmBtn: {
        backgroundColor: GREEN,
        flexDirection: 'row',
        paddingVertical: 18,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 10,
        marginBottom: 30,
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 15,
        elevation: 8,
    },
    confirmBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '900',
    },
    /* New Select UI styles */
    stopSelectionRow: {
        marginBottom: 4,
    },
    locationPickerBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#F9FAFB',
        borderWidth: 1.5,
        borderColor: '#F3F4FB',
        borderRadius: 14,
        padding: 12,
        marginTop: 4,
    },
    locationPickerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flex: 1,
    },
    locationPickerText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#111827',
    },
    staticStopRow: {
        marginBottom: 0,
    },
    staticStopContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#F9FAFB',
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#F3F4FB',
    },
    staticStopText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#4B5563',
    },
    /* Modal Styles */
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        paddingBottom: 40,
        maxHeight: '60%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 24,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: '800',
        color: '#111827',
    },
    modalScroll: {
        padding: 16,
    },
    optionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        borderRadius: 16,
        marginBottom: 8,
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    optionItemSelected: {
        backgroundColor: '#F0FDF4',
        borderColor: GREEN,
    },
    optionLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        flex: 1,
    },
    optionIconWrap: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    optionIconWrapPickup: {
        backgroundColor: GREEN,
    },
    optionIconWrapDrop: {
        backgroundColor: '#EF4444',
    },
    optionName: {
        fontSize: 14,
        fontWeight: '800',
        color: '#111827',
    },
    optionAddr: {
        fontSize: 12,
        color: '#6B7280',
        marginTop: 2,
    },
});
