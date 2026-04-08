import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import tuktukImage from '../../assets/tuktuk.png';
import rideImage from '../../assets/yellowBannerImage.png';

export default function DeliveryTypes() {
    const { t } = useTranslation();
    const router = useRouter();

    const handlePress = () => {
        router.push('/route-planner');
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>{t('typesOfDeliveries')}</Text>

            <View style={styles.grid}>
                <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.card}
                    onPress={handlePress}
                >
                    <View style={styles.imageWrap}>
                        <Image source={rideImage} style={styles.image} />
                    </View>
                    <Text style={styles.label}>{t('twoWheeler')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.card}
                    onPress={handlePress}
                >
                    <View style={styles.imageWrap}>
                        <Image source={tuktukImage} style={styles.image} />
                    </View>
                    <Text style={styles.label}>{t('threeWheeler')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.card}
                    onPress={handlePress}
                >
                    <View style={styles.imageWrap}>
                        <Image source={require('../../assets/bannerLogo.png')} style={styles.image} />
                    </View>
                    <Text style={styles.label}>{t('trucks')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.card}
                    onPress={handlePress}
                >
                    <View style={styles.imageWrap}>
                        <Image source={require('../../assets/bannerImage.png')} style={styles.image} />
                    </View>
                    <Text style={styles.label}>{t('packerMover')}</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 20,
        marginTop: 25,
    },
    title: {
        fontSize: 22,
        color: '#333',
        marginBottom: 15,
        fontWeight: '500',
    },
    titleBold: {
        fontWeight: '900',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    card: {
        width: '48%',
        alignItems: 'center',
        marginBottom: 20,
    },
    imageWrap: {
        padding: 5,
        width: '100%',
        aspectRatio: 1.4,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        backgroundColor: '#fff',
        borderRadius: 15,
        borderWidth: 1,
        borderColor: '#f0f0f0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    image: {
        width: '80%',
        height: '80%',
        resizeMode: 'contain',
    },
    label: {
        fontSize: 14,
        fontWeight: '900',
        color: '#222',
    },
});
