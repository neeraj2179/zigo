import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Dimensions, Image, ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Carousel from 'react-native-reanimated-carousel';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BusinessIcon from '../../assets/businessIcon.png';
import energy from '../../assets/Energy.png';
import Logo from '../../assets/homeLogo.png';
import TopBack from '../../assets/TopBack.png';
import UserIcon from '../../assets/userIcon.png';
import rideImage from '../../assets/yellowBannerImage.png';

const width = Dimensions.get('window').width;

export default function HomeHeader() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState('business');
    const insets = useSafeAreaInsets();
    const sliderData = [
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
            title: '2 WHEELER',
            sub: 'AVAILABLE',
            time: '5 mins away',
            price: 'Starting from ₹49',
            image: rideImage,
        },
    ];

    return (
        <>
            <ImageBackground
                source={TopBack}
                style={styles.container}
                resizeMode="cover"
            >
                {/* TOP BAR */}
                <View style={[styles.topRow, { paddingTop: insets.top + 3 }]}>
                    <View style={styles.modeWrapper}>
                        <View style={styles.iconPill}>
                            {/* BUSINESS TAB */}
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

                            {/* PERSONAL TAB */}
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

                        {/* TEXT OUTSIDE */}
                        <Text style={styles.businessText}>
                            {activeTab === 'business' ? 'Business' : 'Personal'}
                        </Text>
                    </View>

                    <Text style={styles.logo}>
                        <Image source={Logo} style={styles.logoImage} />
                    </Text>
                </View>

                {/* PROMO */}
                <View style={styles.promoRow}>
                    <View style={styles.textBlock}>
                        <Text style={styles.heading}>
                            Deliver Anything,{'\n'}Anywhere
                        </Text>

                        <Text style={styles.offer}>GET ₹100</Text>

                        <Text style={styles.code}>
                            Use Code <Text style={styles.codeBold}>ZIGO100</Text>
                        </Text>

                        <TouchableOpacity activeOpacity={0.8}>
                            <LinearGradient
                                colors={['#E1FF00', '#E1FF00']}
                                style={styles.bookBtn}
                            >
                                <Text style={styles.bookText}>Book Now</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* SEARCH BAR */}
                <TouchableOpacity
                    activeOpacity={0.9}
                    style={styles.searchBar}
                    onPress={() => router.push('/route-planner')}
                >
                    <Ionicons name="location-sharp" size={20} color="#22C55E" />
                    <Text style={styles.searchPlaceholder}>Where to deliver ?</Text>
                    <Ionicons name="search" size={20} color="#000" />
                </TouchableOpacity>

                {/* YELLOW SLIDER (ABSOLUTE POSITIONED TO OVERLAP) */}
                <View style={styles.deliveryWrapper}>
                    <Carousel
                        width={width}
                        height={85}
                        autoPlay
                        autoPlayInterval={3000}
                        data={sliderData}
                        scrollAnimationDuration={800}
                        loop
                        renderItem={({ item }) => (
                            <View style={styles.slider}>
                                <View style={styles.sliderLeft}>
                                    <Text style={styles.sliderTitle}>{item.title}</Text>
                                    <Text style={styles.sliderSub}>{item.sub}</Text>
                                </View>

                                <View style={styles.sliderDivider} />

                                {/* <View style={styles.bikeWrapper}>
                                    <Image style={styles.smallBike} source={item.image} />
                                </View> */}

                                <View style={styles.sliderDivider} />

                                <View style={styles.sliderRight}>
                                    <View style={styles.sliderCenter}>
                                        <Image source={energy} style={styles.energyIcon} />
                                        <Text style={styles.sliderTime}>{item.time}</Text>
                                    </View>
                                    <View style={styles.sliderDividerSmall} />
                                    <Text style={styles.sliderPrice}>{item.price}</Text>
                                </View>
                            </View>
                        )}
                    />
                </View>
            </ImageBackground>
        </>
    );
}

const styles = StyleSheet.create({
    /* ================= CONTAINER ================= */
    container: {
        paddingBottom: 40,
    },

    /* ================= TOP BAR ================= */
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
    },
    
    modeWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
    },

    /* OUTER BORDER PILL */
    iconPill: {
        flexDirection: 'row',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 10,
        padding: 2,
        marginRight: 8,
        backgroundColor: '#fff',
    },

    /* EACH TAB */
    tabIconWrap: {
        padding: 4,
        borderRadius: 8,
        backgroundColor: '#FFFFFF',
        width: 34,
        height: 34,
        alignItems: 'center',
        justifyContent: 'center',
    },

    /* ACTIVE TAB BACKGROUND */
    tabActive: {
        backgroundColor: '#22C55E',
    },

    icon: {
        width: 20,
        height: 20,
        resizeMode: 'contain',
        tintColor: '#22C55E',
    },

    iconActive: {
        tintColor: '#FFFFFF',
    },

    businessText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
    },

    logo: {
        fontSize: 22,
        fontWeight: '900',
        color: '#FFFFFF',
    },

    /* ================= PROMO ================= */
    promoRow: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginTop: 15,
        alignItems: 'center',
    },

    textBlock: {
        flex: 1,
    },

    heading: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '800',
        lineHeight: 24,
    },

    offer: {
        color: '#E1FF00',
        fontSize: 24,
        fontWeight: '900',
        marginVertical: 4,
    },

    code: {
        color: '#FFFFFF',
        fontSize: 14,
    },

    codeBold: {
        fontWeight: '900',
    },

    bookBtn: {
        marginTop: 12,
        paddingHorizontal: 24,
        paddingVertical: 10,
        borderRadius: 12,
        alignSelf: 'flex-start',
    },

    bookText: {
        color: '#047D24',
        fontWeight: '800',
        fontSize: 14,
    },

    rider: {
        width: 140,
        height: 140,
        resizeMode: 'contain',
    },

    /* ================= SEARCH BAR ================= */
    searchBar: {
        backgroundColor: '#FFFFFF',
        marginHorizontal: 20,
        marginTop: 25, // Increased from 15
        height: 54,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
        zIndex: 30,
        marginBottom: 50,
    },

    searchPlaceholder: {
        flex: 1,
        fontSize: 15,
        color: '#6B7280',
        marginLeft: 10,
        fontWeight: '500',
    },

    /* ================= YELLOW SLIDER ================= */
    deliveryWrapper: {
        position: 'absolute',
        bottom: 6, // Moved up from -35 to show more above the white screen
        left: 0,
        right: 0,
        zIndex: 5, // Under contentSurface
    },

    slider: {
        backgroundColor: '#F7FF00',
        height: 85,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        marginHorizontal: 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
        overflow: 'visible',
    },


    bikeWrapper: {
        width: 70,
        height: 85,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'visible',
    },

    smallBike: {
        width: 90,
        height: 90,
        resizeMode: 'contain',
        marginTop: -40,
        zIndex: 50,
    },

    sliderRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },

    sliderLeft: {
        justifyContent: 'center',
        marginBottom: '10px'
    },

    sliderTitle: {
        fontWeight: '900',
        fontSize: 12,
        color: '#000000', // Black text for yellow theme
        textTransform: 'uppercase',
    },

    sliderSub: {
        fontSize: 10,
        fontWeight: '700',
        color: '#000000',
        opacity: 0.8,
        textTransform: 'uppercase',
    },

    sliderDivider: {
        width: 1,
        height: 26,
        backgroundColor: 'rgba(0,0,0,0.1)',
        marginHorizontal: 8,
    },

    sliderDividerSmall: {
        width: 1,
        height: 16,
        backgroundColor: 'rgba(0,0,0,0.1)',
        marginHorizontal: 8,
    },

    sliderCenter: {
        flexDirection: 'row',
        alignItems: 'center',
    },

    energyIcon: {
        width: 16,
        height: 16,
        marginRight: 6,
    },

    sliderTime: {
        fontWeight: '900',
        fontSize: 12,
        color: '#000000',
    },

    sliderPrice: {
        fontSize: 11,
        fontWeight: '700',
        color: '#000000',
        opacity: 0.9,
    },

    logoImage: {
        width: 70,
        height: 25,
        resizeMode: 'contain',
    },
});
