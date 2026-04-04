import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function PromoBanner() {
    const { t } = useTranslation();
    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['#4CAF50', '#2E7D32']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.banner}
            >
                <View style={styles.textBlock}>
                    <Text style={styles.title}>{t('priceDropAlert')}</Text>
                    <Text style={styles.sub}>{t('promoSub')}</Text>
                    
                    <TouchableOpacity style={styles.btn} activeOpacity={0.8}>
                        <Text style={styles.btnText}>{t('bookNow')}</Text>
                    </TouchableOpacity>
                </View>

                {/* Illustration placeholder */}
                <View style={styles.illustration}>
                    <View style={styles.boxShape} />
                </View>
            </LinearGradient>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 20,
        marginTop: 30,
    },
    banner: {
        borderRadius: 20,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        overflow: 'hidden',
    },
    textBlock: {
        flex: 1,
        zIndex: 2,
    },
    title: {
        color: '#fff',
        fontSize: 22,
        fontWeight: '900',
        marginBottom: 5,
    },
    sub: {
        color: '#fff',
        fontSize: 12,
        opacity: 0.9,
        lineHeight: 18,
        marginBottom: 15,
        width: '80%',
    },
    bold: {
        fontWeight: '700',
    },
    btn: {
        backgroundColor: '#fff',
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 8,
        alignSelf: 'flex-start',
    },
    btnText: {
        color: '#2E7D32',
        fontWeight: '900',
        fontSize: 14,
    },
    illustration: {
        position: 'absolute',
        right: -20,
        top: 0,
        bottom: 0,
        width: 120,
        justifyContent: 'center',
        alignItems: 'center',
    },
    boxShape: {
        width: 100,
        height: 100,
        backgroundColor: 'rgba(255,255,255,0.15)',
        borderRadius: 20,
        transform: [{ rotate: '15deg' }],
    }
});
