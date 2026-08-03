import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../src/constants/Colors';
import { customerApi, SavedAddress } from '../src/services/customerApi';
import { useBookingStore } from '../src/store/useBookingStore';

export default function SavedAddressesScreen() {
    const router = useRouter();
    const { addressSheetType, activeAddressId, setDrops, setPickups } = useBookingStore();

    const [addresses, setAddresses] = useState<SavedAddress[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchAddresses = useCallback(async () => {
        try {
            const data = await customerApi.getSavedAddresses();
            if (data) {
                setAddresses(data);
            }
        } catch (error) {
            console.error('Error fetching saved addresses:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAddresses();
    }, [fetchAddresses]);

    const handleSelectAddress = (addr: SavedAddress) => {
        const location = {
            name: addr.label,
            address: addr.addressLine,
            lat: addr.latitude,
            lng: addr.longitude,
        };

        if (addressSheetType === 'pickup') {
            setPickups(prev => {
                const newPickups = [...prev];
                const idx = newPickups.findIndex(p => p.id === activeAddressId);
                if (idx >= 0) {
                    newPickups[idx] = { ...newPickups[idx], location };
                }
                return newPickups;
            });
        } else {
            setDrops(prev => {
                const newDrops = [...prev];
                const idx = newDrops.findIndex(d => d.id === activeAddressId);
                if (idx >= 0) {
                    newDrops[idx] = { ...newDrops[idx], location };
                }
                return newDrops;
            });
        }
        router.back();
    };

    const handleDelete = (id: string) => {
        Alert.alert(
            'Delete Address',
            'Are you sure you want to delete this address?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await customerApi.deleteAddress(id);
                            setAddresses(prev => prev.filter(a => a.id !== id));
                        } catch (error: any) {
                            Alert.alert('Error', error.message || 'Failed to delete address');
                        }
                    }
                }
            ]
        );
    };

    const handleSetDefault = async (id: string) => {
        try {
            await customerApi.setDefaultAddress(id);
            setAddresses(prev => prev.map(a => ({
                ...a,
                isDefault: a.id === id,
            })));
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to set default');
        }
    };

    const renderItem = ({ item }: { item: SavedAddress }) => (
        <TouchableOpacity style={styles.addressCard} onPress={() => handleSelectAddress(item)}>
            <View style={styles.cardHeader}>
                <View style={styles.iconWrapper}>
                    <Ionicons
                        name={(item.label?.toLowerCase() === 'home' ? 'home' : item.label?.toLowerCase() === 'office' ? 'business' : 'location') as any}
                        size={20}
                        color="#000"
                    />
                </View>
                <View style={styles.titleCol}>
                    <View style={styles.labelRow}>
                        <Text style={styles.typeText}>{item.label}</Text>
                        {item.isDefault && (
                            <View style={styles.defaultBadge}>
                                <Text style={styles.defaultText}>Default</Text>
                            </View>
                        )}
                    </View>
                    <Text style={styles.addressText} numberOfLines={2}>{item.addressLine}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </View>
            <View style={styles.actionsRow}>
                {!item.isDefault && (
                    <TouchableOpacity style={styles.actionBtn} onPress={() => handleSetDefault(item.id)}>
                        <Ionicons name="star-outline" size={16} color={Colors.primary} />
                        <Text style={styles.actionText}>Set Default</Text>
                    </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item.id)}>
                    <Ionicons name="trash-outline" size={16} color="#EF4444" />
                    <Text style={[styles.actionText, { color: '#EF4444' }]}>Delete</Text>
                </TouchableOpacity>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Ionicons name="arrow-back" size={24} color="#000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Saved Addresses</Text>
                <View style={{ width: 24 }} />
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={addresses}
                    renderItem={renderItem}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.listContent}
                    ListHeaderComponent={() => (
                        <Text style={styles.listLabel}>
                            {addresses.length > 0 ? 'Your Saved Addresses' : ''}
                        </Text>
                    )}
                    ListEmptyComponent={() => (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="location-outline" size={64} color="#D1D5DB" />
                            <Text style={styles.emptyTitle}>No saved addresses</Text>
                            <Text style={styles.emptySub}>Save addresses for quick booking</Text>
                        </View>
                    )}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 15,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#111827',
    },
    listContent: {
        padding: 16,
    },
    listLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: '#9CA3AF',
        marginBottom: 16,
    },
    addressCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconWrapper: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    titleCol: {
        flex: 1,
        marginLeft: 12,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    typeText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#111827',
    },
    defaultBadge: {
        backgroundColor: '#D1FAE5',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    defaultText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#065F46',
    },
    addressText: {
        fontSize: 12,
        color: '#6B7280',
        marginTop: 4,
        lineHeight: 18,
    },
    actionsRow: {
        flexDirection: 'row',
        gap: 16,
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    actionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    actionText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.primary,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 80,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#6B7280',
        marginTop: 16,
    },
    emptySub: {
        fontSize: 14,
        color: '#9CA3AF',
        marginTop: 4,
    },
});
