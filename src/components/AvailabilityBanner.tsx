import React, { useRef } from 'react';
import { FlatList, Image, StyleSheet, Text, View, Dimensions } from 'react-native';
import Energy from '../../assets/Energy.png';
import rideImage from '../../assets/bannerLogo.png';

const { width } = Dimensions.get('window');

const SLIDER_DATA = [
    {
        id: '1',
        title: '2 WHEELER',
        sub: 'AVAILABLE',
        time: '5 mins away',
        price: 'Starting from ₹39',
        image: rideImage,
    },
    {
        id: '2',
        title: '3 WHEELER',
        sub: 'AVAILABLE',
        time: '3 mins away',
        price: 'Starting from ₹45',
        image: rideImage, // replace with 3w image if available
    }
];

export default function AvailabilityBanner() {
    const flatListRef = useRef<FlatList>(null);
    const [currentIndex, setCurrentIndex] = React.useState(0);

    React.useEffect(() => {
        const interval = setInterval(() => {
            let nextIndex = currentIndex + 1;
            if (nextIndex >= SLIDER_DATA.length) {
                nextIndex = 0;
            }
            setCurrentIndex(nextIndex);
            flatListRef.current?.scrollToIndex({
                index: nextIndex,
                animated: true,
            });
        }, 3000);

        return () => clearInterval(interval);
    }, [currentIndex]);

    const renderItem = ({ item }: { item: typeof SLIDER_DATA[0] }) => (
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
        <View style={styles.container}>
            <FlatList
                ref={flatListRef}
                data={SLIDER_DATA}
                renderItem={renderItem}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.id}
                snapToAlignment="center"
                decelerationRate="fast"
                onMomentumScrollEnd={(event) => {
                    const index = Math.floor(event.nativeEvent.contentOffset.x / width);
                    setCurrentIndex(index);
                }}
                getItemLayout={(_, index) => ({
                    length: width,
                    offset: width * index,
                    index,
                })}
                style={{ overflow: 'visible' }} // Fix bike clipping
                contentContainerStyle={{ overflow: 'visible' }}
            />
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
        backgroundColor: '#2D2140',
        height: 70,
        width: width,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        position: 'relative',
        borderTopRightRadius: 25,
        borderTopLeftRadius: 25,
        overflow: 'visible',
    },
    statusLeft: {
        flex: 1, // Allow it to shrink if needed
        maxWidth: 100, // Keep it to the left of the bike
    },
    statusTitle: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '900',
    },
    statusSub: {
        color: '#fff',
        fontSize: 9,
        fontWeight: '700',
        opacity: 0.7,
    },
    statusBikeWrap: {
        position: 'absolute',
        top: -38,
        left: 65,
    },
    statusBike: {
        width: 60,
        height: 80,
        resizeMode: 'contain',
    },
    statusInfo: {
        flex: 2, // Give more room to stats
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    energyIcon: {
        width: 12,
        height: 12,
        marginRight: 4,
        tintColor: '#E1FF00',
    },
    timeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '900',
    },
    divider: {
        width: 1,
        height: 14,
        backgroundColor: 'rgba(255,255,255,0.3)',
        marginHorizontal: 12,
    },
    priceText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
    },
});
