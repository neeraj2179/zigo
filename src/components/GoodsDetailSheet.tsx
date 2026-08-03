import { Ionicons } from '@expo/vector-icons';
import BottomSheet, { BottomSheetScrollView, BottomSheetTextInput, BottomSheetBackdrop } from '@gorhom/bottom-sheet';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { bookingApi } from '../services/bookingApi';
import { useBookingStore } from '../store/useBookingStore';

const GREEN = '#025EE5';

interface GoodsType {
    id: string;
    name: string;
    code: string;
    defaultWeightKg?: number;
    defaultPackageCount?: number;
    defaultDeclaredValue?: number;
}

interface Props {
    visible: boolean;
    onClose: () => void;
    onConfirm?: () => void;
    confirmButtonText?: string;
}

export default function GoodsDetailSheet({ visible, onClose, onConfirm, confirmButtonText }: Props) {
    const bottomSheetRef = useRef<BottomSheet>(null);
    const snapPoints = useMemo(() => ['70%', '95%'], []);
    const { setSelectedGoodsType, setGoodsDetails, selectedGoodsTypeId, goodsWeight, goodsPackages, goodsWorth } = useBookingStore();

    const [categories, setCategories] = useState<GoodsType[]>([]);
    const [loading, setLoading] = useState(false);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    // Form inputs state
    const [weight, setWeight] = useState(goodsWeight || '');
    const [packages, setPackages] = useState(goodsPackages || '');
    const [worth, setWorth] = useState(goodsWorth || '');

    useEffect(() => {
        if (visible) {
            bottomSheetRef.current?.expand();
            // Pre-fill if store has data
            if (selectedGoodsTypeId && !expandedId) {
                setExpandedId(selectedGoodsTypeId);
                setWeight(goodsWeight);
                setPackages(goodsPackages);
                setWorth(goodsWorth);
            }
        } else {
            bottomSheetRef.current?.close();
        }
    }, [visible, selectedGoodsTypeId, goodsWeight, goodsPackages, goodsWorth, expandedId]);

    useEffect(() => {
        const fetchCategories = async () => {
            setLoading(true);
            try {
                const types = await bookingApi.getGoodsTypes();
                if (types && types.length > 0) {
                    setCategories(types);
                    if (!selectedGoodsTypeId) {
                        setExpandedId(types[0].id);
                    }
                }
            } catch (err) {
                console.warn('[GoodsDetailSheet] Failed to fetch goods types', err);
            } finally {
                setLoading(false);
            }
        };
        fetchCategories();
    }, [selectedGoodsTypeId]);

    const handleSheetChange = useCallback((index: number) => {
        if (index === -1) onClose();
    }, [onClose]);

    const renderBackdrop = useCallback(
        (props: any) => <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />,
        []
    );

    const toggleExpand = (id: string) => {
        if (expandedId === id) {
            setExpandedId(null);
        } else {
            setExpandedId(id);
            const cat = categories.find(c => c.id === id);
            if (cat) {
                if (cat.defaultWeightKg && cat.defaultWeightKg > 0) setWeight(cat.defaultWeightKg.toString());
                else setWeight('');
                
                if (cat.defaultPackageCount && cat.defaultPackageCount > 0) setPackages(cat.defaultPackageCount.toString());
                else setPackages('');
                
                if (cat.defaultDeclaredValue && cat.defaultDeclaredValue > 0) setWorth(cat.defaultDeclaredValue.toString());
                else setWorth('');
            }
        }
    };

    const handleConfirm = () => {
        if (expandedId) {
            const selectedCat = categories.find(c => c.id === expandedId);
            if (selectedCat) {
                setSelectedGoodsType(selectedCat.id, selectedCat.name);
                setGoodsDetails(weight, packages, worth);
                if (onConfirm) onConfirm();
                onClose();
            }
        }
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
            backdropComponent={renderBackdrop}
            style={{ zIndex: 9999, elevation: 9999 }}
            containerStyle={{ zIndex: 9999, elevation: 9999 }}
        >
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Select Goods Type</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                    <Ionicons name="close" size={24} color="#000" />
                </TouchableOpacity>
            </View>

            <BottomSheetScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {/* Restricted Items Banner */}
                <View style={styles.restrictedBanner}>
                    <View style={styles.restrictedLeft}>
                        <View style={styles.restrictedIconBox}>
                            <Ionicons name="cube" size={24} color="#C49F7A" />
                            <Ionicons name="ban" size={14} color="#EF4444" style={styles.banBadge} />
                        </View>
                        <View style={styles.restrictedTextWrap}>
                            <Text style={styles.restrictedTitle}>Restricted Items</Text>
                            <Text style={styles.restrictedSub}>Narcotics drugs, explosives & more</Text>
                        </View>
                    </View>
                    <TouchableOpacity style={styles.seeAllBtn}>
                        <Text style={styles.seeAllText}>See All</Text>
                        <Ionicons name="chevron-down" size={14} color={GREEN} />
                    </TouchableOpacity>
                </View>

                {loading ? (
                    <View style={styles.loadingBox}>
                        <ActivityIndicator size="small" color={GREEN} />
                        <Text style={styles.loadingText}>Loading goods types...</Text>
                    </View>
                ) : (
                    <View style={styles.accordionContainer}>
                        {categories.map((cat) => {
                            const isExpanded = expandedId === cat.id;
                            
                            // Map icon based on name
                            let iconName = 'cube-outline';
                            const lowerName = cat.name.toLowerCase();
                            if (lowerName.includes('electrical')) iconName = 'flash-outline';
                            else if (lowerName.includes('parcel') || lowerName.includes('box')) iconName = 'cube-outline';
                            else if (lowerName.includes('cutlery')) iconName = 'restaurant-outline';
                            else if (lowerName.includes('furniture')) iconName = 'bed-outline';
                            else if (lowerName.includes('document')) iconName = 'document-text-outline';
                            else if (lowerName.includes('grocery')) iconName = 'cart-outline';
                            else if (lowerName.includes('fragile')) iconName = 'wine-outline';
                            else if (lowerName.includes('perishable') || lowerName.includes('cold')) iconName = 'snow-outline';
                            else if (lowerName.includes('building')) iconName = 'construct-outline';
                            else if (lowerName.includes('paint') || lowerName.includes('chemical')) iconName = 'build-outline';
                            else if (lowerName.includes('other')) iconName = 'grid-outline';

                            return (
                                <View 
                                    key={cat.id} 
                                    style={[
                                        styles.accordionItem, 
                                        isExpanded && styles.accordionItemExpanded
                                    ]}
                                >
                                    <TouchableOpacity 
                                        style={styles.accordionHeader} 
                                        onPress={() => toggleExpand(cat.id)}
                                        activeOpacity={0.7}
                                    >
                                        <View style={styles.accHeaderLeft}>
                                            <Ionicons name={iconName as any} size={20} color="#4B5563" />
                                            <View style={styles.accHeaderTextWrap}>
                                                <Text style={[styles.accHeaderTitle, isExpanded && styles.accHeaderTitleExpanded]}>
                                                    {cat.name}
                                                </Text>
                                                {/* Summary line when collapsed but data exists */}
                                                {!isExpanded && selectedGoodsTypeId === cat.id && (weight || packages || worth) && (
                                                    <Text style={styles.accHeaderSummary}>
                                                        {[
                                                            weight ? `${weight} Kg` : null,
                                                            packages ? `${packages.padStart(2, '0')} Package` : null,
                                                            worth ? `₹${worth}` : null
                                                        ].filter(Boolean).join(' • ')}
                                                    </Text>
                                                )}
                                            </View>
                                        </View>
                                        
                                        {!isExpanded && selectedGoodsTypeId === cat.id && (
                                            <Ionicons name="pencil" size={18} color={GREEN} />
                                        )}
                                    </TouchableOpacity>

                                    {isExpanded && (
                                        <View style={styles.accordionForm}>
                                            <View style={styles.formRow}>
                                                <View style={styles.inputWrap}>
                                                    <Text style={styles.inputLabel}>Weight (In Kg)</Text>
                                                    <BottomSheetTextInput
                                                        style={styles.inputField}
                                                        keyboardType="numeric"
                                                        value={weight}
                                                        onChangeText={setWeight}
                                                        placeholder="e.g. 20.0"
                                                        placeholderTextColor="#9CA3AF"
                                                    />
                                                </View>
                                                <View style={styles.inputWrap}>
                                                    <Text style={styles.inputLabel}>Number of packages</Text>
                                                    <BottomSheetTextInput
                                                        style={styles.inputField}
                                                        keyboardType="numeric"
                                                        value={packages}
                                                        onChangeText={setPackages}
                                                        placeholder="e.g. 1"
                                                        placeholderTextColor="#9CA3AF"
                                                    />
                                                </View>
                                            </View>
                                            <View style={[styles.inputWrap, { marginTop: 12 }]}>
                                                <Text style={styles.inputLabel}>Worth (In ₹)</Text>
                                                <BottomSheetTextInput
                                                    style={styles.inputField}
                                                    keyboardType="numeric"
                                                    value={worth}
                                                    onChangeText={setWorth}
                                                    placeholder="e.g. 1500"
                                                    placeholderTextColor="#9CA3AF"
                                                />
                                            </View>
                                        </View>
                                    )}
                                </View>
                            );
                        })}
                    </View>
                )}

                <Text style={styles.disclaimerText}>
                    Disclaimer: Porter shall bear limited liability whatsoever for loss, damage, deterioration, delay, or regulatory non-compliance arising from the transportation of the listed item. Senders discretion is advised.
                </Text>
            </BottomSheetScrollView>

            <View style={styles.footer}>
                <TouchableOpacity 
                    style={[styles.confirmBtn, !expandedId && styles.confirmBtnDisabled]} 
                    onPress={handleConfirm}
                    disabled={!expandedId}
                >
                    <Text style={styles.confirmBtnText}>{confirmButtonText || 'Confirm'}</Text>
                </TouchableOpacity>
            </View>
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
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#111827',
    },
    closeBtn: {
        padding: 4,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    
    restrictedBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#FFF8E1',
        borderRadius: 12,
        padding: 12,
        marginBottom: 20,
    },
    restrictedLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    restrictedIconBox: {
        width: 40,
        height: 40,
        backgroundColor: '#FDE6C8',
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    banBadge: {
        position: 'absolute',
        bottom: -4,
        right: -4,
        backgroundColor: '#fff',
        borderRadius: 7,
        overflow: 'hidden',
    },
    restrictedTextWrap: {
        flex: 1,
    },
    restrictedTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: '#1F2937',
    },
    restrictedSub: {
        fontSize: 12,
        color: '#4B5563',
        marginTop: 2,
    },
    seeAllBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    seeAllText: {
        fontSize: 13,
        fontWeight: '700',
        color: GREEN,
    },
    
    loadingBox: {
        padding: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        marginTop: 10,
        color: '#6B7280',
        fontWeight: '500',
    },

    accordionContainer: {
        gap: 12,
    },
    accordionItem: {
        backgroundColor: '#fff',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        overflow: 'hidden',
    },
    accordionItemExpanded: {
        borderColor: GREEN,
        backgroundColor: '#F0F5FF',
    },
    accordionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
    },
    accHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    accHeaderTextWrap: {
        justifyContent: 'center',
    },
    accHeaderTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#1F2937',
    },
    accHeaderTitleExpanded: {
        fontWeight: '800',
    },
    accHeaderSummary: {
        fontSize: 13,
        color: '#6B7280',
        marginTop: 4,
    },
    accordionForm: {
        paddingHorizontal: 16,
        paddingBottom: 16,
    },
    formRow: {
        flexDirection: 'row',
        gap: 12,
    },
    inputWrap: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 12,
    },
    inputLabel: {
        fontSize: 12,
        color: '#9CA3AF',
        marginBottom: 4,
    },
    inputField: {
        fontSize: 15,
        color: '#111827',
        fontWeight: '500',
        padding: 0,
    },

    disclaimerText: {
        fontSize: 11,
        color: '#6B7280',
        lineHeight: 16,
        marginTop: 24,
    },

    footer: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        backgroundColor: '#fff',
    },
    confirmBtn: {
        backgroundColor: GREEN,
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    confirmBtnDisabled: {
        backgroundColor: '#93C5FD',
    },
    confirmBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
});
