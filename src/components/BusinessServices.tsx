import React from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, Text, View } from 'react-native';
import buisness1 from '../../assets/business1.png';
import buisness2 from '../../assets/business2.png';
import buisness3 from '../../assets/business3.png';

const SERVICES = [
    { id: 1, title: 'instantDelivery', icon: buisness1 },
    { id: 2, title: 'scheduleDelivery', icon: buisness2 },
    { id: 3, title: 'scheduleDelivery', icon: buisness3 },
    { id: 4, title: 'sharingDelivery', icon: buisness3 },
];

export default function BusinessServices() {
    const { t } = useTranslation();
    return (
        <View style={styles.container}>
            <Text style={styles.title}>{t('businessServices')}</Text>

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
        width: '48%',
        backgroundColor: '#fff',
        borderRadius: 15,
        padding: 15,
        borderWidth: 1,
        borderColor: '#047D24',
        marginBottom: 15,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    iconWrap: {
        width: 80,
        height: 80,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    icon: {
        width: 70,
        height: 70,
        resizeMode: 'contain',
    },
    label: {
        fontSize: 14,
        fontWeight: '800',
        color: '#000',
        textAlign: 'center',
    }
});
