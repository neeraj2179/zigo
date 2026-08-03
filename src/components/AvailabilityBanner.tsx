import React, { useCallback, useEffect, useState } from 'react';
import { Dimensions, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import Energy from '../../assets/Energy.png';
import rideImage from '../../assets/bannerLogo.png';
import truckImage from '../../assets/home-truck.jpeg';
import moverImage from '../../assets/parker-mover.jpeg';

const { width } = Dimensions.get('window');

const SLIDER_DATA = [
    {
        id: '1',
        title: '2 WHEELER',
        sub: 'AVAILABLE',
        time: '5 mins away',
        price: 'Starting from ₹38',
        image: rideImage,
        accentColor: '#E1FF00',
    },
    {
        id: '2',
        title: '3 WHEELER',
        sub: 'AVAILABLE',
        time: '3 mins away',
        price: 'Starting from ₹45',
        image: rideImage,
        accentColor: '#0cc23cff',
    },
  
];

export default function AvailabilityBanner() {
    const [currentIndex, setCurrentIndex] = useState(0);

    // Independent Shared Values for individual animations
    const textAnim = useSharedValue(1);
    const imageAnim = useSharedValue(1);
    const infoAnim = useSharedValue(1);
    const bikeFloat = useSharedValue(0);

    // Perpetual Float logic
    useEffect(() => {
        bikeFloat.value = withRepeat(
            withSequence(
                withTiming(-6, { duration: 1800 }),
                withTiming(0, { duration: 1800 })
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

    const handlePageChange = useCallback((index: number) => {
        if (index === currentIndex) return;

        // Reset all animations to 0
        textAnim.value = 0;
        imageAnim.value = 0;
        infoAnim.value = 0;

        // Swap index
        setCurrentIndex(index);

        // Staggered Entrance
        imageAnim.value = withSpring(1, { damping: 12, stiffness: 100 });
        textAnim.value = withDelay(150, withTiming(1, { duration: 500 }));
        infoAnim.value = withDelay(300, withTiming(1, { duration: 500 }));
    }, [currentIndex]);

    // --- Animated Styles ---
    const textStyle = useAnimatedStyle(() => ({
        opacity: textAnim.value,
        transform: [{ translateY: interpolate(textAnim.value, [0, 1], [6, 0]) }]
    }));

    const imageStyle = useAnimatedStyle(() => ({
        opacity: interpolate(imageAnim.value, [0, 0.5, 1], [0, 1, 1]),
        transform: [
            { scale: interpolate(imageAnim.value, [0, 1], [0.8, 1]) },
            { translateY: bikeFloat.value }
        ],
    }));

    const infoStyle = useAnimatedStyle(() => ({
        opacity: infoAnim.value,
        transform: [{ translateX: interpolate(infoAnim.value, [0, 1], [12, 0]) }]
    }));

    const item = SLIDER_DATA[currentIndex];

    return (
        <View style={styles.container}>
            {/* FIXED BLACK SECTION - STICKY FRAME */}
            <View style={styles.statusBar}>

                {/* LEFT CONTENT: TITLE & SUB */}
                <Animated.View style={[styles.statusLeft, textStyle]}>
                    <Text style={styles.statusTitle}>{item.title}</Text>
                    <Text style={[styles.statusSub, { color: item.accentColor }]}>{item.sub}</Text>
                </Animated.View>

                {/* CENTER CONTENT: BIKE IMAGE */}
                <Animated.View style={[styles.statusBikeWrap, imageStyle]}>
                    <Image source={item.image} style={styles.statusBike} />
                </Animated.View>

                {/* RIGHT CONTENT: INFO & PRICE */}
                <Animated.View style={[styles.statusInfo, infoStyle]}>
                    <View style={styles.infoRow}>
                        <Image source={Energy} style={[styles.energyIcon, { tintColor: item.accentColor }]} />
                        <Text style={styles.timeText}>{item.time}</Text>
                    </View>
                    <View style={styles.divider} />
                    <Text style={styles.priceText}>{item.price}</Text>
                </Animated.View>

                {/* STABLE DOT INDICATORS */}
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
    );
}

const styles = StyleSheet.create({
    container: {
        height: 70,
        zIndex: 10,
        overflow: 'visible',
    },
    statusBar: {
        backgroundColor: '#000000', // Pitch Black (FIXED)
        height: 70, // MAINTAINED EXACT HEIGHT
        width: width,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15, // MAINTAINED
        position: 'relative',
        borderTopRightRadius: 25,
        borderTopLeftRadius: 25,
        overflow: 'visible',
    },
    statusLeft: {
        flex: 1,
        maxWidth: 100, // MAINTAINED
        justifyContent: 'center',
        marginBottom:20,
        marginLeft:10
    },
    statusTitle: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '900',
    },
    statusSub: {
        fontSize: 9,
        fontWeight: '700',
        marginTop: 1,
        opacity: 0.9,
    },
    statusBikeWrap: {
        position: 'absolute',
        top: -26, // MAINTAINED
        left:95, // MAINTAINED
        zIndex: 10,
    },
    statusBike: {
        width: 60, // MAINTAINED
        height: 80,
        resizeMode: 'contain',
    },
    statusInfo: {
        flex: 2, // MAINTAINED
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
         marginBottom:20,
    },
    energyIcon: {
        width: 20,
        height: 20,
        marginRight:0,
    },
    timeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '900',
    },
    divider: {
        width:1.5,
        height: 18,
        backgroundColor: '#fff',
        marginHorizontal: 12, // MAINTAINED
    },
    priceText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
        marginRight:2
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dotsRow: {
        position: 'absolute',
        bottom: 5,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 5,
    },
    dot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    dotActive: {
        backgroundColor: '#E1FF00',
        width: 14,
        borderRadius: 2,
    },
});
