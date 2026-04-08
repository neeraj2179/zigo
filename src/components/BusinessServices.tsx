import React from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, Text, View } from 'react-native';
import buisness1 from '../../assets/business1.png';
import buisness2 from '../../assets/business2.png';
import buisness3 from '../../assets/business3.png';

const SERVICES = [
    { id: 1, title: 'instantDelivery', icon: buisness1 },
    { id: 2, title: 'scheduleDelivery', icon: buisness2 },
    { id: 3, title: 'poolingDelivery', icon: buisness3 },
    { id: 4, title: 'sharingDelivery', icon: buisness1 },
    { id: 5, title: 'storeDelivery', icon: buisness2 },
    { id: 6, title: 'multiDelivery', icon: buisness3 },
];

export default function BusinessServices() {
    const { t } = useTranslation();
    return (
        <View style={styles.container}>
            <Text style={styles.title}>{t('valueAddedServices')}</Text>

            <View style={styles.grid}>
                {SERVICES.map((item) => (
                    <View key={item.id} style={styles.card}>
                        <View style={styles.iconWrap}>
                            <Image source={item.icon} style={styles.icon} />
                        </View>
                        <Text style={styles.label}>{t(item.title)}</Text>
                    </View>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 20,
        marginTop: 30,
        paddingBottom: 40,
    },
    title: {
        fontSize: 22,
        fontWeight: '900',
        color: '#333',
        marginBottom: 20,
    },
    titleLight: {
        fontWeight: '400',
        color: '#666',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    card: {
        width: '31%',
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 5,
        marginBottom: 15,
        alignItems: 'center',
    },
    iconWrap: {
        width: '100%',
        aspectRatio: 1,
        backgroundColor: '#F8F9FA',
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#eee',
    },
    icon: {
        width: '70%',
        height: '70%',
        resizeMode: 'contain',
    },
    label: {
        fontSize: 10,
        fontWeight: '900',
        color: '#444',
        textAlign: 'center',
        paddingHorizontal: 2,
    }
});
