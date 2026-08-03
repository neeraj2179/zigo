import React, { useEffect, useState, useCallback } from 'react';
import { Dimensions, Image, ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { 
    useSharedValue, 
    useAnimatedStyle, 
    withSpring, 
    withTiming, 
    withDelay,
    withRepeat, 
    withSequence,
    interpolate,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import rideImage from '../../assets/bannerLogo.png';
import Energy from '../../assets/Energy.png';
import CustomMapBack from '../../assets/LightMapBack.png';
import StickySearchBar from './StickySearchBar';

const { width } = Dimensions.get('window');

const SLIDER_DATA = [
    {
        id: 1,
        title: '2 WHEELER',
        sub: 'AVAILABLE',
        time: '3 mins away',
        price: 'Starting from ₹38',
        image: rideImage,
        accentColor: '#E1FF00',
    },
    {
        id: 2,
        title: '3 WHEELER',
        sub: 'FASTEST',
        time: '5 mins away',
        price: 'Starting from ₹85',
        image: rideImage,
        accentColor: '#60EFFF',
    },
];

export default function HomeHeader() {
    const insets = useSafeAreaInsets();
    const [currentIndex, setCurrentIndex] = useState(0);
    
    // Independent Shared Values for individual animations
    const textAnim = useSharedValue(1);    // For Title & Sub
    const imageAnim = useSharedValue(1);   // For Bike Image
    const infoAnim = useSharedValue(1);    // For Price & Time
    const bikeFloat = useSharedValue(0);   // Perpetual Floating

    // Perpetual Float logic
    useEffect(() => {
        bikeFloat.value = withRepeat(
            withSequence(
                withTiming(-10, { duration: 2000 }),
                withTiming(0, { duration: 2000 })
            ),
            -1,
            true
        );
    }, []);

    // Auto-play switch
    useEffect(() => {
        const interval = setInterval(() => {
            const next = (currentIndex + 1) % SLIDER_DATA.length;
            handlePageChange(next);
        }, 5000);
        return () => clearInterval(interval);
    }, [currentIndex]);

    const handlePageChange = useCallback((index) => {
        if (index === currentIndex) return;

        // Reset all animations to 0
        textAnim.value = 0;
        imageAnim.value = 0;
        infoAnim.value = 0;

        // Change index immediately (content swap)
        setCurrentIndex(index);

        // Staggered Entrance
        // 1. Image bounces in first
        imageAnim.value = withSpring(1, { damping: 12, stiffness: 100 });
        
        // 2. Text slides in with slight delay
        textAnim.value = withDelay(150, withTiming(1, { duration: 500 }));
        
        // 3. Price info fades in last
        infoAnim.value = withDelay(300, withTiming(1, { duration: 500 }));
    }, [currentIndex]);

    // --- Animated Styles ---

    const textStyle = useAnimatedStyle(() => ({
        opacity: textAnim.value,
        transform: [{ translateY: interpolate(textAnim.value, [0, 1], [10, 0]) }]
    }));

    const imageStyle = useAnimatedStyle(() => ({
        opacity: interpolate(imageAnim.value, [0, 0.5, 1], [0, 1, 1]),
        transform: [
            { scale: interpolate(imageAnim.value, [0, 1], [0.6, 1]) },
            { translateY: bikeFloat.value }
        ],
    }));

    const infoStyle = useAnimatedStyle(() => ({
        opacity: infoAnim.value,
        transform: [{ translateX: interpolate(infoAnim.value, [0, 1], [20, 0]) }]
    }));

    const item = SLIDER_DATA[currentIndex];

    return (
        <View style={styles.container}>
            {/* STATIC MAP BACKGROUND */}
            <ImageBackground
                source={CustomMapBack}
                style={[StyleSheet.absoluteFill, { backgroundColor: '#f8f9fa', height: 280 }]}
                resizeMode="cover"
            />

            <View style={{ paddingTop: insets.top + 10 }}>
                {/* STATIC SEARCH BAR */}
                <StickySearchBar />
                
                {/* FIXED BLACK SECTION */}
                <View style={styles.statusBar}>
                    
                    {/* INDIVIDUAL TEXT ANIMATION */}
                    <Animated.View style={[styles.textBlock, textStyle]}>
                        <Text style={styles.statusTitle}>{item.title}</Text>
                        <Text style={[styles.statusSub, { color: item.accentColor }]}>{item.sub}</Text>
                    </Animated.View>

                    {/* INDIVIDUAL IMAGE ANIMATION */}
                    <Animated.View style={[styles.statusBikeWrap, imageStyle]}>
                        <Image source={item.image} style={styles.statusBike} />
                    </Animated.View>

                    {/* INDIVIDUAL INFO ANIMATION */}
                    <Animated.View style={[styles.infoBlock, infoStyle]}>
                        <View style={styles.infoRow}>
                            <Image source={Energy} style={[styles.energyIcon, { tintColor: item.accentColor }]} />
                            <Text style={styles.timeText}>{item.time}</Text>
                        </View>
                        <View style={styles.priceTag}>
                            <Text style={styles.priceText}>{item.price}</Text>
                        </View>
                    </Animated.View>

                    {/* STABLE INDICATORS */}
                    <View style={styles.dotsRow}>
                        {SLIDER_DATA.map((_, i) => (
                            <TouchableOpacity
                                key={i}
                                onPress={() => handlePageChange(i)}
                                style={[styles.dot, currentIndex === i && styles.dotActive]}
                            />
                        ))}
                    </View>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        height: 320,
        overflow: 'hidden',
    },
    statusBar: {
        backgroundColor: '#000000', // Pitch Black (FIXED)
        height: 100,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 22,
        marginTop: 15,
        marginHorizontal: 15,
        borderRadius: 28,
        position: 'relative',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 12,
        overflow: 'hidden', // Mask the internal sliding
    },
    textBlock: {
        flex: 1.2,
        justifyContent: 'center',
    },
    statusTitle: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '900',
        letterSpacing: 0.6,
    },
    statusSub: {
        fontSize: 11,
        fontWeight: '800',
        marginTop: 3,
        letterSpacing: 0.2,
    },
    statusBikeWrap: {
        position: 'absolute',
        top: -60,
        left: '42%',
        zIndex: 10,
    },
    statusBike: {
        width: 85,
        height: 95,
        resizeMode: 'contain',
    },
    infoBlock: {
        flex: 1,
        alignItems: 'flex-end',
        justifyContent: 'center',
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    energyIcon: {
        width: 14,
        height: 14,
        marginRight: 5,
    },
    timeText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '900',
    },
    priceTag: {
        backgroundColor: 'rgba(255,255,255,0.12)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        borderColor: 'rgba(255,255,255,0.08)',
        borderWidth: 1,
    },
    priceText: {
        color: '#fff',
        fontSize: 11,
        fontWeight: '800',
    },
    dotsRow: {
        position: 'absolute',
        bottom: 12,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    dotActive: {
        backgroundColor: '#E1FF00',
        width: 24,
        borderRadius: 4,
    },
});
