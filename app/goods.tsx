import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    Dimensions,
    Keyboard,
} from 'react-native';
import { Colors } from '../src/constants/Colors';
import { useBookingStore } from '../src/store/useBookingStore';
import Animated, { 
    useSharedValue, 
    useAnimatedStyle, 
    withTiming, 
    FadeInDown, 
    Layout 
} from 'react-native-reanimated';
import BottomSheet, { BottomSheetView, BottomSheetScrollView, BottomSheetBackdrop, BottomSheetTextInput } from '@gorhom/bottom-sheet';

const { width } = Dimensions.get('window');

const PRODUCT_CATEGORIES = [
    { id: '1', label: 'Furniture / House Holding', icon: 'bed-outline' },
    { id: '2', label: 'Building Material', icon: 'construct-outline' },
    { id: '3', label: 'Electrical', icon: 'flash-outline' },
    { id: '4', label: 'FMCG Products', icon: 'cart-outline' },
    { id: '5', label: 'Food & Fresh', icon: 'restaurant-outline' },
    { id: '9', label: 'Others', icon: 'ellipsis-horizontal-outline' },
];

const PACKAGE_TYPES = [
    { id: 'sub1', label: 'Electrical', icon: 'flash-outline' },
    { id: 'sub2', label: 'Furniture', icon: 'bed-outline' },
    { id: 'sub3', label: 'Building Material', icon: 'construct-outline' },
    { id: 'sub4', label: 'FMCG Product', icon: 'cart-outline' },
    { id: 'sub5', label: 'Food & Fresh', icon: 'restaurant-outline' },
    { id: 'sub9', label: 'Others', icon: 'ellipsis-horizontal-outline' },
];

const PRICE_RANGES = ['< ₹2000', '₹2000 - ₹5000', '₹5000 - ₹10000', '> ₹10000'];

const HANDLING_NOTES_QUICK = [
    'None',
    'Fragile Item',
    'Handle with Care',
    'Keep Upright',
    'Heavy Lifting',
];

const DELIVERY_NOTES_QUICK = [
    'None',
    'Call before arrival',
    'Leave at Door',
    'Door Delivery',
    'Avoid Peak Hours',
];

interface PackageSelection {
    id: string;
    typeId: string;
    typeLabel: string;
    value: string;
    quantity: number;
    pickupId: string;
    dropId: string;
    handlingNote: string;
    deliveryNote: string;
    otherDescription?: string;
}

interface CategoryState {
    id: string;
    label: string;
    icon: string;
    checked: boolean;
    expanded: boolean;
    packages: PackageSelection[];
}

export default function GoodsScreen() {
    const router = useRouter();
    const { t } = useTranslation();
    const { pickups, drops, setGoods, setSelectedGoodsType } = useBookingStore();

    const [apiGoodsTypes, setApiGoodsTypes] = useState<any[]>([]);

    const [categories, setCategories] = useState<CategoryState[]>(() => 
        PRODUCT_CATEGORIES.map((cat, index) => {
            const isFirst = index === 0;
            const defaultPkgType = PACKAGE_TYPES.find(p => p.id === `sub${cat.id}`) || PACKAGE_TYPES[0];
            
            return {
                ...cat,
                checked: isFirst,
                expanded: isFirst,
                packages: isFirst ? [{
                    id: 'default-pkg',
                    typeId: defaultPkgType.id,
                    typeLabel: defaultPkgType.label,
                    value: PRICE_RANGES[0],
                    quantity: 1,
                    pickupId: pickups[0]?.id || '',
                    dropId: drops[0]?.id || '',
                    handlingNote: '',
                    deliveryNote: '',
                    otherDescription: '',
                }] : []
            };
        })
    );

    // Fetch real goods types from API
    useEffect(() => {
        const fetchGoodsTypes = async () => {
            try {
                const { bookingApi } = require('../src/services/bookingApi');
                const types = await bookingApi.getGoodsTypes();
                if (types && types.length > 0) {
                    setApiGoodsTypes(types);
                    // Map API goods types into the category format
                    const iconMap: Record<string, string> = {
                        'electrical': 'flash-outline',
                        'parcel': 'cube-outline',
                        'furniture': 'bed-outline',
                        'food': 'restaurant-outline',
                        'fmcg': 'cart-outline',
                        'building': 'construct-outline',
                        'fresh': 'leaf-outline',
                        'others': 'ellipsis-horizontal-outline',
                    };
                    const mapped = types.map((gt: any, index: number) => {
                        const codeLower = (gt.code || gt.name || '').toLowerCase();
                        const iconKey = Object.keys(iconMap).find(k => codeLower.includes(k)) || 'others';
                        const isFirst = index === 0;
                        const defaultPkgType = PACKAGE_TYPES[0];
                        return {
                            id: gt.id,
                            label: gt.name,
                            icon: iconMap[iconKey] || 'ellipsis-horizontal-outline',
                            checked: isFirst,
                            expanded: isFirst,
                            packages: isFirst ? [{
                                id: 'default-pkg',
                                typeId: defaultPkgType.id,
                                typeLabel: defaultPkgType.label,
                                value: PRICE_RANGES[0],
                                quantity: 1,
                                pickupId: pickups[0]?.id || '',
                                dropId: drops[0]?.id || '',
                                handlingNote: '',
                                deliveryNote: '',
                                otherDescription: '',
                            }] : [],
                        };
                    });
                    setCategories(mapped);
                    // Set the first goods type as selected by default
                    if (types.length > 0) {
                        setSelectedGoodsType(types[0].id, types[0].name);
                    }
                }
            } catch (error) {
                console.error('Error fetching goods types:', error);
            }
        };
        fetchGoodsTypes();
    }, []);

    const showPickupRow = pickups.length > 1;
    const showDropRow = drops.length > 1;

    // Bottom Sheet for Selection
    const bottomSheetRef = useRef<BottomSheet>(null);
    const [pickingTarget, setPickingTarget] = useState<{ 
        catId: string, 
        pkgId: string, 
        type: 'pickup' | 'drop' | 'handling' | 'delivery' 
    } | null>(null);

    const toggleCategory = (id: string) => {
        setCategories(prev => prev.map(cat => {
            if (cat.id === id) {
                const isChecking = !cat.checked;
                let newPackages = cat.packages;
                
                if (isChecking && cat.packages.length === 0) {
                    const defaultPkg = PACKAGE_TYPES.find(p => p.id === `sub${cat.id}`) || PACKAGE_TYPES[0];
                    newPackages = [createPackage(defaultPkg.id, defaultPkg.label)];
                }
                
                return { 
                    ...cat, 
                    checked: isChecking, 
                    expanded: isChecking ? true : cat.expanded,
                    packages: isChecking ? newPackages : cat.packages
                };
            }
            return cat;
        }));
    };

    const isAnySelected = useMemo(() => categories.some(cat => cat.checked && cat.packages.length > 0), [categories]);

    const toggleExpand = (id: string) => {
        setCategories(prev => prev.map(cat => 
            cat.id === id ? { ...cat, expanded: !cat.expanded } : cat
        ));
    };

    const createPackage = (typeId: string, typeLabel: string): PackageSelection => ({
        id: Math.random().toString(36).substr(2, 9),
        typeId,
        typeLabel,
        value: PRICE_RANGES[0],
        quantity: 1,
        pickupId: pickups[0]?.id || '',
        dropId: drops[0]?.id || '',
        handlingNote: '',
        deliveryNote: '',
        otherDescription: '',
    });

    const addOrRemovePackage = (catId: string, typeId: string, label: string) => {
        setCategories(prev => prev.map(cat => {
            if (cat.id === catId) {
                const exists = cat.packages.find(p => p.typeId === typeId);
                if (exists) {
                    const newPackages = cat.packages.filter(p => p.typeId !== typeId);
                    return {
                        ...cat,
                        checked: newPackages.length > 0,
                        packages: newPackages
                    };
                } else {
                    return {
                        ...cat,
                        checked: true,
                        packages: [...cat.packages, createPackage(typeId, label)]
                    };
                }
            }
            return cat;
        }));
    };

    const updatePackage = (catId: string, pkgId: string, updates: Partial<PackageSelection>) => {
        setCategories(prev => prev.map(cat => {
            if (cat.id === catId) {
                return {
                    ...cat,
                    packages: cat.packages.map(pkg => 
                        pkg.id === pkgId ? { ...pkg, ...updates } : pkg
                    )
                };
            }
            return cat;
        }));
    };

    const removePackage = (catId: string, pkgId: string) => {
        setCategories(prev => prev.map(cat => {
            if (cat.id === catId) {
                const newPackages = cat.packages.filter(pkg => pkg.id !== pkgId);
                return {
                    ...cat,
                    checked: newPackages.length > 0,
                    packages: newPackages
                };
            }
            return cat;
        }));
    };

    const handleConfirm = () => {
        const result = categories
            .filter(cat => cat.checked)
            .flatMap(cat => cat.packages.map(pkg => ({
                productCategoryId: cat.id,
                ...pkg
            })));
        
        setGoods(result);
        router.push('/review-booking');
    };

    const openSelectionSheet = (catId: string, pkgId: string, type: 'pickup' | 'drop' | 'handling' | 'delivery') => {
        setPickingTarget({ catId, pkgId, type });
        bottomSheetRef.current?.expand();
    };

    const handleSheetSelect = (value: string) => {
        if (!pickingTarget) return;
        const { catId, pkgId, type } = pickingTarget;
        
        const updates: Partial<PackageSelection> = {};
        if (type === 'pickup') updates.pickupId = value;
        if (type === 'drop') updates.dropId = value;
        if (type === 'handling') updates.handlingNote = value;
        if (type === 'delivery') updates.deliveryNote = value;
        
        updatePackage(catId, pkgId, updates);
        
        if (type === 'pickup' || type === 'drop') {
            bottomSheetRef.current?.close();
        }
    };

    const renderBackdrop = useCallback(
        (props: any) => <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />,
        []
    );

    const activeSelectedId = useMemo(() => {
        if (!pickingTarget) return null;
        const { catId, pkgId, type } = pickingTarget;
        if (type !== 'pickup' && type !== 'drop') return null;
        const cat = categories.find(c => c.id === catId);
        const pkg = cat?.packages.find(p => p.id === pkgId);
        return type === 'pickup' ? pkg?.pickupId : pkg?.dropId;
    }, [pickingTarget, categories]);

    const currentNoteValue = useMemo(() => {
        if (!pickingTarget || (pickingTarget.type !== 'handling' && pickingTarget.type !== 'delivery')) return '';
        const cat = categories.find(c => c.id === pickingTarget.catId);
        const pkg = cat?.packages.find(p => p.id === pickingTarget.pkgId);
        return pickingTarget.type === 'handling' ? pkg?.handlingNote : pkg?.deliveryNote;
    }, [pickingTarget, categories]);

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#111" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Goods Detail</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView 
                style={styles.content}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {categories.map((cat) => (
                    <CategoryItem 
                        key={cat.id}
                        cat={cat}
                        pickups={pickups}
                        drops={drops}
                        showPickupRow={showPickupRow}
                        showDropRow={showDropRow}
                        onToggleCheck={() => toggleCategory(cat.id)}
                        onToggleExpand={() => toggleExpand(cat.id)}
                        onTogglePackage={(typeId, label) => addOrRemovePackage(cat.id, typeId, label)}
                        onUpdatePackage={(pkgId, updates) => updatePackage(cat.id, pkgId, updates)}
                        onRemovePackage={(pkgId) => removePackage(cat.id, pkgId)}
                        onOpenSelector={(pkgId, type) => openSelectionSheet(cat.id, pkgId, type)}
                    />
                ))}

                <View style={styles.disclaimerSection}>
                    <Text style={styles.disclaimerTitle}>Disclaimers:</Text>
                    <View style={styles.disclaimerLine} />
                    <View style={styles.disclaimerLine} />
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity 
                    style={[styles.confirmBtn, !isAnySelected && styles.confirmBtnDisabled]} 
                    onPress={handleConfirm}
                    disabled={!isAnySelected}
                >
                    <Text style={styles.confirmBtnText}>Confirm</Text>
                </TouchableOpacity>
            </View>

            <BottomSheet
                ref={bottomSheetRef}
                index={-1}
                snapPoints={['40%', '60%', '80%']}
                enablePanDownToClose
                backdropComponent={renderBackdrop}
                keyboardBehavior="interactive"
                keyboardBlurBehavior="restore"
            >
                <BottomSheetView style={styles.sheetContent}>
                    <View style={styles.sheetHeader}>
                        <Text style={styles.sheetTitle}>
                            {pickingTarget?.type === 'pickup' && 'Select Pickup Point'}
                            {pickingTarget?.type === 'drop' && 'Select Drop Point'}
                            {pickingTarget?.type === 'handling' && 'Handling Note'}
                            {pickingTarget?.type === 'delivery' && 'Delivery Note'}
                        </Text>
                        {(pickingTarget?.type === 'handling' || pickingTarget?.type === 'delivery') && (
                            <TouchableOpacity onPress={() => bottomSheetRef.current?.close()}>
                                <Text style={styles.sheetDoneBtn}>Done</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {(pickingTarget?.type === 'handling' || pickingTarget?.type === 'delivery') && (
                        <View style={styles.sheetInputWrap}>
                            <Ionicons name="create-outline" size={20} color={Colors.primary} />
                            <BottomSheetTextInput
                                style={styles.sheetTextInput}
                                placeholder="Type custom note..."
                                value={currentNoteValue}
                                onChangeText={handleSheetSelect}
                                placeholderTextColor="#9CA3AF"
                            />
                        </View>
                    )}

                    <BottomSheetScrollView contentContainerStyle={styles.sheetList}>
                        {pickingTarget?.type === 'pickup' || pickingTarget?.type === 'drop' ? (
                            (pickingTarget.type === 'pickup' ? pickups : drops).map((loc) => {
                                const isSelected = activeSelectedId === loc.id;
                                return (
                                    <TouchableOpacity 
                                        key={loc.id} 
                                        style={[styles.sheetItem, isSelected && styles.sheetItemActive]}
                                        onPress={() => handleSheetSelect(loc.id)}
                                    >
                                        <Ionicons 
                                            name={pickingTarget.type === 'pickup' ? 'pin' : 'location'} 
                                            size={18} 
                                            color={isSelected ? Colors.primary : (pickingTarget.type === 'pickup' ? Colors.primary : Colors.danger)} 
                                        />
                                        <View style={{ flex: 1 }}>
                                            <Text style={[styles.sheetItemName, isSelected && styles.sheetItemNameActive]}>
                                                {loc.location?.name || 'Stop'}
                                            </Text>
                                            <Text style={styles.sheetItemAddr} numberOfLines={1}>{loc.location?.address}</Text>
                                        </View>
                                        <Ionicons 
                                            name={isSelected ? "checkmark-circle" : "checkmark-circle-outline"} 
                                            size={20} 
                                            color={isSelected ? Colors.primary : "#E5E7EB"} 
                                        />
                                    </TouchableOpacity>
                                );
                            })
                        ) : (
                            (pickingTarget?.type === 'handling' ? HANDLING_NOTES_QUICK : DELIVERY_NOTES_QUICK).map((note) => {
                                const isSelected = currentNoteValue === note;
                                return (
                                    <TouchableOpacity 
                                        key={note} 
                                        style={[styles.sheetItem, isSelected && styles.sheetItemActive]}
                                        onPress={() => handleSheetSelect(note === 'None' ? '' : note)}
                                    >
                                        <Ionicons 
                                            name="document-text-outline" 
                                            size={18} 
                                            color={isSelected ? Colors.primary : Colors.primary} 
                                        />
                                        <Text style={[styles.sheetItemName, isSelected && styles.sheetItemNameActive]}>
                                            {note}
                                        </Text>
                                        <Ionicons 
                                            name={isSelected ? "checkmark-circle" : "add-circle-outline"} 
                                            size={20} 
                                            color={isSelected ? Colors.primary : "#9CA3AF"} 
                                        />
                                    </TouchableOpacity>
                                );
                            })
                        )}
                    </BottomSheetScrollView>
                </BottomSheetView>
            </BottomSheet>
        </View>
    );
}

function CategoryItem({ 
    cat, 
    pickups, 
    drops, 
    showPickupRow,
    showDropRow,
    onToggleCheck, 
    onToggleExpand, 
    onTogglePackage,
    onUpdatePackage,
    onRemovePackage,
    onOpenSelector
}: { 
    cat: CategoryState;
    pickups: any[];
    drops: any[];
    showPickupRow: boolean;
    showDropRow: boolean;
    onToggleCheck: () => void;
    onToggleExpand: () => void;
    onTogglePackage: (typeId: string, label: string) => void;
    onUpdatePackage: (pkgId: string, updates: Partial<PackageSelection>) => void;
    onRemovePackage: (pkgId: string) => void;
    onOpenSelector: (pkgId: string, type: 'pickup' | 'drop' | 'handling' | 'delivery') => void;
}) {
    return (
        <View style={styles.catWrapper}>
            <TouchableOpacity 
                style={[styles.catHeader, cat.checked && styles.catHeaderActive]} 
                onPress={onToggleExpand}
                activeOpacity={0.8}
            >
                <TouchableOpacity style={styles.checkbox} onPress={onToggleCheck}>
                    <Ionicons 
                        name={cat.checked ? "checkbox" : "square-outline"} 
                        size={24} 
                        color={cat.checked ? Colors.primary : "#9CA3AF"} 
                    />
                </TouchableOpacity>
                <View style={styles.catIconSmall}>
                    <Ionicons name={cat.icon as any} size={20} color={cat.checked ? Colors.primary : "#4B5563"} />
                </View>
                <Text style={[styles.catHeaderLabel, cat.checked && styles.catHeaderLabelActive]}>
                    {cat.label}
                </Text>
                <Ionicons 
                    name={cat.expanded ? "chevron-up" : "chevron-down"} 
                    size={20} 
                    color="#9CA3AF" 
                    style={{ marginLeft: 'auto' }} 
                />
            </TouchableOpacity>

            {cat.expanded && (
                <View style={styles.expandedContent}>
                    <Text style={styles.subLabel}>Package Type</Text>
                    <ScrollView 
                        horizontal 
                        showsHorizontalScrollIndicator={false} 
                        contentContainerStyle={styles.pkgScroll}
                    >
                        {PACKAGE_TYPES.map(pkgType => {
                            const isActive = cat.packages.some(p => p.typeId === pkgType.id);
                            return (
                                <TouchableOpacity 
                                    key={pkgType.id} 
                                    style={styles.pkgTypeBtn}
                                    onPress={() => onTogglePackage(pkgType.id, pkgType.label)}
                                >
                                    <View style={[
                                        styles.pkgIconWrap,
                                        isActive && styles.pkgIconWrapActive
                                    ]}>
                                        <Ionicons 
                                            name={pkgType.icon as any} 
                                            size={24} 
                                            color={isActive ? Colors.primary : "#4B5563"} 
                                        />
                                    </View>
                                    <Text style={[
                                        styles.pkgTypeLabel,
                                        isActive && styles.pkgTypeLabelActive
                                    ]}>{pkgType.label}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>

                    {cat.packages.map((pkg) => (
                        <PackageCard 
                            key={pkg.id}
                            pkg={pkg}
                            pickups={pickups}
                            drops={drops}
                            catId={cat.id}
                            showPickupRow={showPickupRow}
                            showDropRow={showDropRow}
                            onUpdate={(updates) => onUpdatePackage(pkg.id, updates)}
                            onRemove={() => onRemovePackage(pkg.id)}
                            onOpenLoc={(type) => onOpenSelector(pkg.id, type)}
                        />
                    ))}
                </View>
            )}
        </View>
    );
}

function PackageCard({ 
    pkg, 
    pickups, 
    drops, 
    catId,
    showPickupRow,
    showDropRow,
    onUpdate, 
    onRemove,
    onOpenLoc
}: { 
    pkg: PackageSelection;
    pickups: any[];
    drops: any[];
    catId: string;
    showPickupRow: boolean;
    showDropRow: boolean;
    onUpdate: (updates: Partial<PackageSelection>) => void;
    onRemove: () => void;
    onOpenLoc: (type: 'pickup' | 'drop' | 'handling' | 'delivery') => void;
}) {
    const pickup = pickups.find(p => p.id === pkg.pickupId) || pickups[0];
    const drop = drops.find(d => d.id === pkg.dropId) || drops[0];

    const isOthers = catId === '9' || pkg.typeId === 'sub9';

    return (
        <Animated.View 
            entering={FadeInDown.duration(300)} 
            layout={Layout.springify()} 
            style={styles.pkgCard}
        >
            <View style={styles.pkgCardHeader}>
                <View style={styles.pkgCardTypeTag}>
                    <Text style={styles.pkgCardTitle}>{pkg.typeLabel}</Text>
                </View>
                <TouchableOpacity onPress={onRemove}>
                    <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                </TouchableOpacity>
            </View>

            {isOthers && (
                <View style={styles.otherInputWrap}>
                    <Text style={styles.miniLabel}>Description / Custom Item</Text>
                    <TextInput
                        style={styles.otherTextInput}
                        placeholder="Describe your items..."
                        value={pkg.otherDescription}
                        onChangeText={(text) => onUpdate({ otherDescription: text })}
                        placeholderTextColor="#9CA3AF"
                    />
                </View>
            )}

            <Text style={styles.miniLabel}>Value of Goods</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.miniChipScroll}>
                {PRICE_RANGES.map(range => (
                    <TouchableOpacity 
                        key={range} 
                        style={[styles.miniChip, pkg.value === range && styles.miniChipActive]}
                        onPress={() => onUpdate({ value: range })}
                    >
                        <Text style={[styles.miniChipText, pkg.value === range && styles.miniChipTextActive]}>
                            {range}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            <View style={styles.fullRow}>
                <Text style={styles.miniLabel}>Quantity</Text>
                <View style={styles.miniStepperFull}>
                    <TouchableOpacity 
                        style={styles.miniStepBtn}
                        onPress={() => onUpdate({ quantity: Math.max(1, pkg.quantity - 1) })}
                    >
                        <Ionicons name="remove" size={20} color="#1F2937" />
                    </TouchableOpacity>
                    <TextInput
                        style={styles.miniQtyInput}
                        keyboardType="numeric"
                        value={pkg.quantity.toString()}
                        onChangeText={(text) => {
                            const num = parseInt(text.replace(/[^0-9]/g, '')) || 0;
                            onUpdate({ quantity: num });
                        }}
                    />
                    <TouchableOpacity 
                        style={styles.miniStepBtn}
                        onPress={() => onUpdate({ quantity: pkg.quantity + 1 })}
                    >
                        <Ionicons name="add" size={20} color="#1F2937" />
                    </TouchableOpacity>
                </View>
            </View>

            {showPickupRow && (
                <View style={styles.locRow}>
                    <Text style={styles.miniLabel}>Pickup Point</Text>
                    <TouchableOpacity style={styles.locSelectFull} onPress={() => onOpenLoc('pickup')}>
                        <Ionicons name="pin" size={16} color={Colors.primary} />
                        <View style={{ flex: 1, marginLeft: 8 }}>
                            <Text style={styles.locSelectMain} numberOfLines={1}>{pickup?.location?.name || 'Select Point'}</Text>
                            <Text style={styles.locSelectSub} numberOfLines={1}>{pickup?.location?.address || 'Pickup address'}</Text>
                        </View>
                        <Ionicons name="chevron-down" size={16} color="#9CA3AF" />
                    </TouchableOpacity>
                </View>
            )}

            {showDropRow && (
                <View style={styles.locRow}>
                    <Text style={styles.miniLabel}>Drop Point</Text>
                    <TouchableOpacity style={styles.locSelectFull} onPress={() => onOpenLoc('drop')}>
                        <Ionicons name="location" size={16} color={Colors.danger} />
                        <View style={{ flex: 1, marginLeft: 8 }}>
                            <Text style={styles.locSelectMain} numberOfLines={1}>{drop?.location?.name || 'Select Point'}</Text>
                            <Text style={styles.locSelectSub} numberOfLines={1}>{drop?.location?.address || 'Drop-off address'}</Text>
                        </View>
                        <Ionicons name="chevron-down" size={16} color="#9CA3AF" />
                    </TouchableOpacity>
                </View>
            )}

            <View style={styles.noteSelectors}>
                <TouchableOpacity style={styles.noteSelectorBox} onPress={() => onOpenLoc('handling')}>
                    <Text style={styles.noteSelectorLabel}>Handling Note</Text>
                    <Text style={[styles.noteSelectorValue, !pkg.handlingNote && styles.notePlaceholder]} numberOfLines={1}>
                        {pkg.handlingNote || 'Add instruction...'}
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.noteSelectorBox} onPress={() => onOpenLoc('delivery')}>
                    <Text style={styles.noteSelectorLabel}>Delivery Note</Text>
                    <Text style={[styles.noteSelectorValue, !pkg.deliveryNote && styles.notePlaceholder]} numberOfLines={1}>
                        {pkg.deliveryNote || 'Add instruction...'}
                    </Text>
                </TouchableOpacity>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: 60,
        paddingBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    backBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#F9FAFB',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: { fontSize: 18, fontWeight: '800', color: '#1F2937' },
    content: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 150 },
    
    catWrapper: { marginBottom: 16 },
    catHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
    },
    catHeaderActive: { borderColor: Colors.primary, backgroundColor: '#EBF3FF' },
    checkbox: { marginRight: 12 },
    catIconSmall: { marginRight: 12 },
    catHeaderLabel: { fontSize: 15, fontWeight: '700', color: '#4B5563' },
    catHeaderLabelActive: { color: Colors.primary, fontWeight: '800' },

    expandedContent: { marginTop: 8 },
    subLabel: { fontSize: 12, fontWeight: '800', color: '#9CA3AF', marginBottom: 12, textTransform: 'uppercase', paddingLeft: 8 },
    pkgScroll: { gap: 12, paddingBottom: 20, paddingLeft: 8 },
    pkgTypeBtn: { width: 75, alignItems: 'center', gap: 6 },
    pkgIconWrap: {
        width: 54,
        height: 54,
        borderRadius: 16,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    pkgIconWrapActive: {
        backgroundColor: '#EBF3FF',
        borderColor: Colors.primary,
    },
    pkgTypeLabel: { fontSize: 10, fontWeight: '700', color: '#6B7280', textAlign: 'center' },
    pkgTypeLabelActive: { color: Colors.primary, fontWeight: '800' },

    pkgCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 20,
        borderWidth: 1.5,
        borderColor: '#E5E7EB',
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 3,
    },
    pkgCardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16, alignItems: 'center' },
    pkgCardTypeTag: {
        backgroundColor: '#F9FAFB',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    pkgCardTitle: { fontSize: 14, fontWeight: '800', color: '#1F2937' },
    miniLabel: { fontSize: 11, fontWeight: '800', color: '#9CA3AF', textTransform: 'uppercase', marginBottom: 10, letterSpacing: 0.5 },
    
    otherInputWrap: { marginBottom: 20 },
    otherTextInput: {
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        padding: 14,
        fontSize: 14,
        fontWeight: '600',
        color: '#1F2937',
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
    },

    miniChipScroll: { gap: 10, marginBottom: 20 },
    miniChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, backgroundColor: '#F9FAFB', borderWidth: 1.5, borderColor: '#F3F4F6' },
    miniChipActive: { backgroundColor: '#EBF3FF', borderColor: Colors.primary },
    miniChipText: { fontSize: 12, fontWeight: '700', color: '#6B7280' },
    miniChipTextActive: { color: Colors.primary, fontWeight: '800' },

    fullRow: { marginBottom: 20 },
    miniStepperFull: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        padding: 6,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
    },
    miniStepBtn: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    miniQtyInput: { 
        fontSize: 20, 
        fontWeight: '900', 
        color: '#1F2937', 
        flex: 1, 
        textAlign: 'center',
        padding: 0,
    },

    locRow: { marginBottom: 16 },
    locSelectFull: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        padding: 14,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
    },
    locSelectMain: { fontSize: 14, fontWeight: '800', color: '#1F2937' },
    locSelectSub: { fontSize: 12, color: '#6B7280', marginTop: 2 },

    noteSelectors: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 4,
    },
    noteSelectorBox: {
        flex: 1,
        backgroundColor: '#F9FAFB',
        padding: 12,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
    },
    noteSelectorLabel: { fontSize: 10, fontWeight: '800', color: '#9CA3AF', textTransform: 'uppercase', marginBottom: 4 },
    noteSelectorValue: { fontSize: 13, fontWeight: '700', color: '#1F2937' },
    notePlaceholder: { color: '#9CA3AF', fontWeight: '500' },

    disclaimerSection: { marginTop: 24, paddingHorizontal: 4 },
    disclaimerTitle: { fontSize: 15, fontWeight: '800', color: '#1F2937', marginBottom: 12 },
    disclaimerLine: { height: 10, backgroundColor: '#F3F4F6', borderRadius: 5, marginBottom: 8 },

    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#fff',
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 34,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    confirmBtn: {
        backgroundColor: Colors.primary,
        height: 58,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    confirmBtnDisabled: {
        backgroundColor: '#E5E7EB',
        opacity: 0.8,
    },
    confirmBtnText: { fontSize: 17, fontWeight: '900', color: Colors.accent },

    sheetContent: { padding: 24, flex: 1 },
    sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    sheetTitle: { fontSize: 20, fontWeight: '900', color: '#1F2937' },
    sheetDoneBtn: { fontSize: 15, fontWeight: '800', color: Colors.primary },
    sheetInputWrap: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        backgroundColor: '#F3F4F6', 
        padding: 14, 
        borderRadius: 16, 
        marginBottom: 20,
        borderWidth: 1.5,
        borderColor: Colors.primary,
    },
    sheetTextInput: { flex: 1, marginLeft: 12, fontSize: 16, fontWeight: '600', color: '#1F2937', padding: 0 },
    sheetList: { gap: 14, paddingBottom: 40 },
    sheetItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 18,
        backgroundColor: '#F9FAFB',
        borderRadius: 18,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
        gap: 14,
    },
    sheetItemActive: {
        backgroundColor: '#EBF3FF',
        borderColor: Colors.primary,
    },
    sheetItemName: { fontSize: 15, fontWeight: '700', color: '#1F2937' },
    sheetItemNameActive: { color: Colors.primary, fontWeight: '800' },
    sheetItemAddr: { fontSize: 13, color: '#6B7280', marginTop: 4 },
});
