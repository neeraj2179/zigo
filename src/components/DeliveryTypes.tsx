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

            <View style={styles.row}>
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
                        <Image source={rideImage} style={styles.image} />
                    </View>
                    <Text style={styles.label}>{t('twoWheeler')}</Text>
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
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    card: {
        width: '48%',
        alignItems: 'center',
    },
    imageWrap: {
        // backgroundColor: '#fff',
        // borderRadius: 20,
        padding: 10,
        width: '100%',
        aspectRatio: 1.2,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        // shadowOffset: { width: 0, height: 4 },
        // shadowOpacity: 0.1,
        // shadowRadius: 10,
        // elevation: 5,
        marginBottom: 8,
    },
    image: {
        width: '90%',
        height: '90%',
        resizeMode: 'contain',
    },
    label: {
        fontSize: 16,
        fontWeight: '700',
        color: '#444',
    },
});
