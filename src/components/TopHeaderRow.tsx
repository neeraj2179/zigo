import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import BusinessIcon from '../../assets/businessIcon.png';
import UserIcon from '../../assets/userIcon.png';

export default function TopHeaderRow() {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState('business');

    return (
        <View style={styles.topRow}>
            <View style={styles.modeWrapper}>
                <View style={styles.iconPill}>
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setActiveTab('business')}
                        style={[
                            styles.tabIconWrap,
                            activeTab === 'business' && styles.tabActive,
                        ]}
                    >
                        <Image
                            source={BusinessIcon}
                            style={[
                                styles.icon,
                                activeTab === 'business' && styles.iconActive,
                            ]}
                        />
                    </TouchableOpacity>

                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setActiveTab('personal')}
                        style={[
                            styles.tabIconWrap,
                            activeTab === 'personal' && styles.tabActive,
                        ]}
                    >
                        <Image
                            source={UserIcon}
                            style={[
                                styles.icon,
                                activeTab === 'personal' && styles.iconActive,
                            ]}
                        />
                    </TouchableOpacity>
                </View>
                <Text style={styles.businessText}>
                    {activeTab === 'business' ? t('businessPill') : t('personalPill')}
                </Text>
            </View>

            {/* WALLET / BALANCE */}
            <View style={styles.walletBtn}>
                <View style={styles.walletIconWrap}>
                    <Ionicons name="wallet" size={14} color="#047D24" />
                </View>
                <Text style={styles.walletText}>0.00</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 10,
    },
    modeWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconPill: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 14,
        padding: 4,
        borderWidth: 1,
        borderColor: '#EFEFEF',
        marginRight: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    tabIconWrap: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabActive: {
        backgroundColor: '#000',
    },
    icon: {
        width: 20,
        height: 20,
        tintColor: '#000',
        resizeMode: 'contain',
    },
    iconActive: {
        tintColor: '#fff',
    },
    businessText: {
        fontSize: 22,
        fontWeight: '900',
        color: '#000',
    },
    walletBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 20,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderWidth: 1,
        borderColor: '#EFEFEF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    walletIconWrap: {
        marginRight: 6,
    },
    walletText: {
        fontSize: 16,
        fontWeight: '900',
        color: '#047D24',
    },
});
