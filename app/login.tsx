import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import splashLogo from '../assets/TheamLogo.jpeg';
import { authApi } from '../src/services/authApi';

const { width } = Dimensions.get('window');

export default function LoginScreen() {
    const { t } = useTranslation();
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);

    const handleContinue = async () => {
        if (phone.length === 10) {
            setLoading(true);
            try {
                // const response = await authApi.sendOtp(phone);
                // console.log('response', response);

                // if (response.success) {
                //     router.push({
                //         pathname: '/otp',
                //         params: {
                //             mobile: phone,
                //             testOtp: response.data
                //         }
                //     });
                // } else {
                //     Alert.alert('Error', response.message || 'Failed to send OTP');
                // }

                router.push({
                    pathname: '/otp',
                    params: {
                        mobile: phone,
                        testOtp: '123456'
                    }
                });
            } catch (error: any) {
                Alert.alert('Error', error.message || 'Something went wrong');
            } finally {
                setLoading(false);
            }
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.container}
        >
            <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
                <View style={styles.header}>
                    <Image source={splashLogo} style={styles.logo} resizeMode="contain" />
                </View>

                <View style={styles.formContainer}>
                    <View style={styles.inputWrapper}>
                        <View style={styles.countryPicker}>
                            <Image
                                source={{ uri: 'https://flagcdn.com/w40/in.png' }}
                                style={styles.flagIcon}
                            />
                            <Text style={styles.countryCode}>+91</Text>
                        </View>
                        <TextInput
                            style={styles.input}
                            placeholder={t('enterMobile')}
                            placeholderTextColor="#9CA3AF"
                            keyboardType="phone-pad"
                            maxLength={10}
                            value={phone}
                            onChangeText={setPhone}
                        />
                    </View>

                    <TouchableOpacity
                        style={[styles.continueBtn, phone.length === 10 ? styles.btnActive : styles.btnDisabled]}
                        activeOpacity={0.8}
                        onPress={handleContinue}
                        disabled={phone.length !== 10 || loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.continueBtnText}>{t('continue')}</Text>
                        )}
                    </TouchableOpacity>

                    <Text style={styles.disclaimer}>
                        {t('byContinuing')} <Text style={styles.linkText}>{t('terms')}</Text>
                    </Text>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    scrollContent: {
        flexGrow: 1,
        alignItems: 'center',
        paddingTop: 180,
    },
    header: {
        marginBottom: 20,
    },
    logo: {
        width: 130,
        height: 130,
    },
    formContainer: {
        width: '100%',
        paddingHorizontal: 24,
        alignItems: 'center',
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#F3F4F6',
        borderRadius: 20,
        paddingHorizontal: 12,
        height: 60,
        backgroundColor: '#F9FAFB',
        marginBottom: 32,
        width: '100%',
    },
    countryPicker: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingRight: 12,
        borderRightWidth: 1,
        borderRightColor: '#E5E7EB',
        marginRight: 16,
    },
    flagIcon: {
        width: 20,
        height: 16,
        marginRight: 8,
        borderRadius: 2,
    },
    countryCode: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    input: {
        flex: 1,
        fontSize: 15,
        fontWeight: '500',
        color: '#111827',
    },
    continueBtn: {
        width: '100%',
        height: 60,
        borderRadius: 36,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 30,
        shadowColor: '#22C55E',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 6,
    },
    btnActive: {
        backgroundColor: '#22C55E',
    },
    btnDisabled: {
        backgroundColor: '#DCFCE7',
        shadowOpacity: 0,
        elevation: 0,
    },
    continueBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '900',
        letterSpacing: 1.2,
    },
    disclaimer: {
        fontSize: 14,
        color: '#9CA3AF',
        textAlign: 'center',
        marginTop: 10,
        lineHeight: 20,
        width: '80%',
    },
    linkText: {
        fontWeight: '600',
        color: '#9CA3AF',
    },
});

