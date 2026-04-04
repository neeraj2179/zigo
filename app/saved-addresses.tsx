import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const SAVED_ADDRESSES = [
    {
        id: '1',
        type: 'Home',
        name: 'Shalu khurana, 9971615157',
        address: 'House/Apartment: A2/24\nBlock A2, Aslatpur Khadar, Janakpuri, New Delhi, Delhi, 110058, India\nPincode: 110058',
        icon: 'home'
    },
    {
        id: '2',
        type: 'Shop',
        name: 'Anshita Khurana, 9266373492',
        address: 'House/Apartment: R- 3/115 Nawada Housing Complex, Dwarka mor\nR- 3/115 Bhagat Singh Rd, Block A, Bhagwati Garden, Nawada, Delhi, 110059, India',
        icon: 'business'
    }
];

export default function SavedAddressesScreen() {
    const router = useRouter();

    const renderItem = ({ item }: { item: typeof SAVED_ADDRESSES[0] }) => (
        <TouchableOpacity style={styles.addressCard}>
            <View style={styles.cardHeader}>
                <View style={styles.iconWrapper}>
                    <Ionicons name={item.icon as any} size={20} color="#000" />
                </View>
                <View style={styles.titleCol}>
                    <Text style={styles.typeText}>{item.type}</Text>
                    <Text style={styles.nameText}>{item.name}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </View>
            <View style={styles.detailsArea}>
                <Text style={styles.addressText}>{item.address}</Text>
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

            <FlatList
                data={SAVED_ADDRESSES}
                renderItem={renderItem}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
                ListHeaderComponent={() => (
                    <Text style={styles.listLabel}>Your Saved Addresses</Text>
                )}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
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
    typeText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#111827',
    },
    nameText: {
        fontSize: 12,
        color: '#6B7280',
        marginTop: 2,
    },
    detailsArea: {
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    addressText: {
        fontSize: 11,
        color: '#6B7280',
        lineHeight: 18,
    },
});
