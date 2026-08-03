import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../constants/Colors';
import { authApi } from '../services/authApi';
import { customerApi, Profile } from '../services/customerApi';
import { bookingApi } from '../services/bookingApi';
import { useAuthStore } from '../store/useAuthStore';
import LanguageSelectSheet from './LanguageSelectSheet';


export default function ProfileView() {
    const { t } = useTranslation();
    const router = useRouter();
    const [isLanguageSheetVisible, setLanguageSheetVisible] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const logout = useAuthStore(state => state.logout);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [tripCount, setTripCount] = useState(0);

    useEffect(() => {
        const fetchProfileData = async () => {
            try {
                const p = await customerApi.getProfile();
                if (p) setProfile(p);
            } catch (error) {
                console.log('Profile not found:', error);
            }
            try {
                const bookings = await bookingApi.getMyBookings();
                if (bookings) setTripCount(bookings.length);
            } catch (error) {
                console.log('Could not fetch bookings count:', error);
            }
        };
        fetchProfileData();
    }, []);

    const handleLogout = async () => {
        Alert.alert(
            t('logout'),
            t('logoutConfirm'), // Assuming this translation exists or will fall back
            [
                { text: t('cancel'), style: 'cancel' },
                {
                    text: t('logout'),
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            setIsLoggingOut(true);
                            // Call API to invalidate session
                            await authApi.logout();
                        } catch (error) {
                            console.error('Logout API error:', error);
                        } finally {
                            // Always clear local state even if API fails
                            logout();
                            setIsLoggingOut(false);
                            router.replace('/login');
                        }
                    }
                }
            ]
        );
    };

    const MENU_ITEMS = [
        { id: '1', icon: 'location', label: t('savedAddresses'), color: '#3B82F6', isLast: false },
        { id: '2', icon: 'card', label: t('paymentMethods'), color: '#10B981', isLast: false },
        { id: '3', icon: 'notifications', label: t('notifications'), color: '#F59E0B', isLast: false },
        { id: '6', icon: 'language', label: t('selectLanguage'), color: '#6366F1', isLast: false, onPress: () => setLanguageSheetVisible(true) },
        { id: '4', icon: 'help-circle', label: t('help'), color: '#8B5CF6', isLast: false },
        { id: '5', icon: 'log-out', label: t('logout'), color: '#EF4444', isLast: true, onPress: handleLogout },
    ];

    const STATS = [
        { id: '1', label: t('trips'), value: '42' },
        { id: '2', label: t('rating'), value: '4.8' },
        { id: '3', label: t('spent'), value: '₹1.2k' },
    ];

    return (
        <View style={{ flex: 1 }}>
            <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
                <LinearGradient
                    colors={['#025EE5', '#0047C8']}
                    style={styles.header}
                >
                    <View style={styles.profileInfo}>
                        <View style={styles.avatarContainer}>
                            <Ionicons name="person" size={40} color="#fff" />
                        </View>
                        <View>
                            <Text style={styles.userName}>{profile?.fullName || 'Zigo User'}</Text>
                            <Text style={styles.userPhone}>{profile?.email || ''}</Text>
                        </View>
                    </View>
                </LinearGradient>

                <View style={styles.content}>
                    <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>{tripCount}</Text>
                            <Text style={styles.statLabel}>{t('trips')}</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>4.8</Text>
                            <Text style={styles.statLabel}>{t('rating')}</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>-</Text>
                            <Text style={styles.statLabel}>{t('spent')}</Text>
                        </View>
                    </View>

                    <View style={styles.menuContainer}>
                        {MENU_ITEMS.map((item, index) => (
                            <TouchableOpacity
                                key={index}
                                style={[styles.menuItem, item.isLast && styles.lastItem]}
                                activeOpacity={0.7}
                                onPress={item.onPress}
                            >
                                <View style={[styles.iconBox, { backgroundColor: item.color + '15' }]}>
                                    <Ionicons name={item.icon as any} size={22} color={item.color} />
                                </View>
                                <Text style={[styles.menuLabel, item.isLast && { color: '#EF4444' }]}>
                                    {item.label}
                                </Text>
                                <Ionicons
                                    name="chevron-forward"
                                    size={20}
                                    color="#D1D5DB"
                                    style={{ marginLeft: 'auto' }}
                                />
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
                <View style={{ height: 100 }} />
            </ScrollView>

            <LanguageSelectSheet
                isVisible={isLanguageSheetVisible}
                onClose={() => setLanguageSheetVisible(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        paddingTop: 70,
        paddingBottom: 40,
        paddingHorizontal: 25,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
    },
    profileInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 20,
    },
    avatarContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.5)',
    },
    userName: {
        fontSize: 22,
        fontWeight: '900',
        color: '#fff',
    },
    userPhone: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.8)',
        fontWeight: '500',
    },
    content: {
        paddingHorizontal: 20,
        marginTop: -25,
    },
    statsRow: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 8,
        justifyContent: 'space-around',
        alignItems: 'center',
    },
    statItem: {
        alignItems: 'center',
    },
    statValue: {
        fontSize: 18,
        fontWeight: '900',
        color: Colors.primary,
    },
    statLabel: {
        fontSize: 12,
        color: '#6B7280',
        fontWeight: '500',
    },
    statDivider: {
        width: 1,
        height: 30,
        backgroundColor: '#F3F4F6',
    },
    menuContainer: {
        marginTop: 30,
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 8,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F9FAFB',
    },
    lastItem: {
        borderBottomWidth: 0,
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    menuLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
    },
});
