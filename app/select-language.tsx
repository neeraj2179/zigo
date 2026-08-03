import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View, Text } from 'react-native';
import splashLogo from '../assets/homeLogo.png';
import LanguageSelectSheet from '../src/components/LanguageSelectSheet';
import { useLanguageStore } from '../src/store/useLanguageStore';

export default function SelectLanguage() {
    const { isLanguageSelected } = useLanguageStore();
    const [isSheetVisible, setSheetVisible] = useState(false);

    useEffect(() => {
        // Delay slightly for smooth entry
        const timer = setTimeout(() => setSheetVisible(true), 100);
        return () => clearTimeout(timer);
    }, []);

    const handleClose = () => {
        const { isLanguageSelected: updatedStatus } = useLanguageStore.getState();
        if (updatedStatus) {
            router.replace('/login');
        } else {
            // Force it back open if they try to close it without selecting (initial flow)
            setSheetVisible(true);
        }
    };

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['#025EE5', '#0047C8']}
                style={styles.header}
            >
                <View style={styles.logoContainer}>
                    <Image
                        source={splashLogo}
                        style={styles.logo}
                        resizeMode="contain"
                    />
                    <Text style={styles.welcomeText}>Welcome to ZIGO</Text>
                    <Text style={styles.subText}>Delivery made simple & fast</Text>
                </View>
            </LinearGradient>

            <LanguageSelectSheet
                isVisible={isSheetVisible}
                onClose={handleClose}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    logoContainer: {
        alignItems: 'center',
        paddingBottom: 100, // Push it up a bit to leave room for the sheet
    },
    logo: {
        width: 120,
        height: 80,
        marginBottom: 20,
    },
    welcomeText: {
        fontSize: 28,
        fontWeight: '900',
        color: '#fff',
        letterSpacing: 1,
    },
    subText: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.85)',
        marginTop: 8,
        fontWeight: '500',
    },
});
