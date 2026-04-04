import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dimensions, Image, ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Carousel from 'react-native-reanimated-carousel';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BusinessIcon from '../../assets/businessIcon.png';
import Energy from '../../assets/Energy.png';
import CustomMapBack from '../../assets/LightMapBack.png';
import UserIcon from '../../assets/userIcon.png';
import rideImage from '../../assets/bannerLogo.png';

const { width } = Dimensions.get('window');

const SLIDER_DATA = [
    {
        id: 1,
        title: '2 WHEELER',
        sub: 'AVAILABLE',
        time: '3 mins away',
        price: 'Starting from ₹38',
        image: rideImage,
    },
    {
        id: 2,
        title: '3 WHEELER',
        sub: 'FASTEST',
        time: '5 mins away',
        price: 'Starting from ₹85',
        image: rideImage,
    },
];

export default function HomeHeader() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState('business');
    const insets = useSafeAreaInsets();
    const { t } = useTranslation();

    const renderSliderItem = ({ item }) => (
        <View style={styles.statusBar}>
            <View style={styles.statusLeft}>
                <Text style={styles.statusTitle}>{item.title}</Text>
                <Text style={styles.statusSub}>{item.sub}</Text>
            </View>

            <View style={styles.statusBikeWrap}>
                <Image source={item.image} style={styles.statusBike} />
            </View>

            <View style={styles.statusInfo}>
                <Image source={Energy} style={styles.energyIcon} />
                <Text style={styles.timeText}>{item.time}</Text>
                <View style={styles.divider} />
                <Text style={styles.priceText}>{item.price}</Text>
            </View>
        </View>
    );

    return (
        <ImageBackground
            source={CustomMapBack}
            style={[styles.container, { paddingTop: insets.top + 10 }]}
            resizeMode="cover"
        >
            {/* TOP HEADER ROW */}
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

            {/* SEARCH BAR */}
            <TouchableOpacity
                activeOpacity={0.9}
                style={styles.searchBar}
                onPress={() => router.push('/route-planner')}
            >
                <View style={styles.searchLeft}>
                    <View style={styles.locDotWrap}>
                        <View style={styles.locDot} />
                    </View>
                    <Text style={styles.searchPlaceholder}>{t('whereTo')}</Text>
                </View>
                <Ionicons name="search" size={24} color="#000" />
            </TouchableOpacity>

            {/* STATUS BAR CAROUSEL */}
            <View style={styles.carouselContainer}>
                <Carousel
                    loop
                    width={width}
                    height={120}
                    autoPlay={true}
                    data={SLIDER_DATA}
                    scrollAnimationDuration={1000}
                    renderItem={renderSliderItem}
                    style={styles.carousel}
                />
            </View>
        </ImageBackground>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        height: 310,
    },
    carouselContainer: {
        marginTop: 30,
        height: 100,
        zIndex: 2,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 10,
        marginBottom: 5,
        marginHorizontal: 16,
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
        width: 22,
        height: 22,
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
    searchBar: {
        backgroundColor: '#fff',
        borderRadius: 10,
        height: 55,
        marginTop: 25,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.12,
        shadowRadius: 18,
        elevation: 10,
        zIndex: 20,
        marginHorizontal: 15,
    },
    searchLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    locDotWrap: {
        marginRight: 12,
    },
    locDot: {
        width: 14,
        height: 14,
        borderRadius: 6,
        backgroundColor: '#047D24',
    },
    searchPlaceholder: {
        fontSize: 19,
        fontWeight: '500',
        color: '#333',
    },
    // carouselContainer: {
    //     marginTop: 15,
    //     height: 100,
    //     justifyContent: 'flex-end',
    //     paddingVertical:10
    // },
    statusBar: {
        backgroundColor: '#2D2140',
        height: 70,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        // marginHorizontal: 5,
        position: 'relative',
        marginTop: 30,
        borderTopRightRadius: 25,
        borderTopLeftRadius: 25,
    },
    statusLeft: {
        marginRight: 10,
    },
    statusTitle: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '900',
        // letterSpacing: 0.5,
        // marginBottom:15
    },
    statusSub: {
        color: '#fff',
        fontSize: 9,
        fontWeight: '700',
        opacity: 0.7,
        marginBottom: 15

    },
    statusBikeWrap: {
        position: 'absolute',
        top: -35,
        left: 80,
    },
    statusBike: {
        width: 55,
        height: 75,
        resizeMode: 'contain',
        marginLeft: 10
    },
    statusInfo: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        marginBottom: 15
    },
    energyIcon: {
        width: 14,
        height: 14,
        marginRight: 6,
        tintColor: '#E1FF00',
    },
    timeText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '900',
    },
    divider: {
        width: 1,
        height: 16,
        backgroundColor: 'rgba(255,255,255,0.4)',
        marginHorizontal: 15,
    },
    priceText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
    },
    carousel: {
        paddingHorizontal: 60,
    }
});
