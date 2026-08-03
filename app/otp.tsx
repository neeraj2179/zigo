import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ActivityIndicator,
    Alert,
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
import { customerApi } from '../src/services/customerApi';
import { useAuthStore } from '../src/store/useAuthStore';

export default function OTPScreen() {
    const { t } = useTranslation();
    const setAuth = useAuthStore(state => state.setAuth);
    const params = useLocalSearchParams();
    const mobile = params.mobile as string;
    const testOtp = params.testOtp as string;

    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const inputs = useRef<Array<TextInput | null>>([]);

    // Auto-fill OTP if testOtp is provided
    useEffect(() => {
        if (testOtp && testOtp.length === 6) {
            const otpArray = testOtp.split('');
            setOtp(otpArray);
        }
    }, [testOtp]);

    const handleChange = (text: string, index: number) => {
        // Handle Paste (multiple characters at once)
        if (text.length > 1) {
            const pastedText = text.replace(/[^0-9]/g, '').slice(0, 6 - index);
            if (!pastedText) return;

            const newOtp = [...otp];
            for (let i = 0; i < pastedText.length; i++) {
                newOtp[index + i] = pastedText[i];
            }
            setOtp(newOtp);

            const nextIndex = Math.min(index + pastedText.length, 5);
            inputs.current[nextIndex]?.focus();
            return;
        }

        // Handle single character
        const newOtp = [...otp];
        newOtp[index] = text.replace(/[^0-9]/g, '');
        setOtp(newOtp);

        if (text.length !== 0 && index < 5) {
            inputs.current[index + 1]?.focus();
        }
    };

    const handleKeyPress = (e: any, index: number) => {
        if (e.nativeEvent.key === 'Backspace' && index > 0 && otp[index] === '') {
            inputs.current[index - 1]?.focus();
        }
    };

    const handleVerify = async () => {
        if (otp.every(val => val.length === 1)) {
            setLoading(true);
            try {
                const otpString = otp.join('');
                const response = await authApi.verifyOtp(mobile, otpString);
                console.log('response', response);

                if (response && response.accessToken) {
                    const { accessToken, refreshToken } = response;
                    setAuth(accessToken, refreshToken);

                    // Check if customer profile exists
                    try {
                        await customerApi.getProfile();
                        // Profile exists, go to home
                        router.replace('/home');
                    } catch {
                        // No profile — first-time user
                        router.replace('/create-profile');
                    }
                } else {
                    Alert.alert('Error', 'Invalid OTP or session expired');
                }
            } catch (error: any) {
                Alert.alert('Error', error.message || 'Verification failed');
            } finally {
                setLoading(false);
            }
        }
    };

    const handleResend = async () => {
        setResending(true);
        try {
            const response = await authApi.sendOtp(mobile);
            if (response && response.message) {
                Alert.alert('Success', 'OTP resent successfully');
                // In a real app we don't return the OTP in the response, we wait for SMS
                setOtp(['', '', '', '', '', '']);
            }
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to resend OTP');
        } finally {
            setResending(false);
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
                    <Text style={styles.title}>{t('verifyOtpTitle')}</Text>
                    <Text style={styles.subtitle}>{t('otpSubtitle')}</Text>

                    <View style={styles.otpRow}>
                        {otp.map((digit, index) => (
                            <TextInput
                                key={index}
                                ref={(el) => { inputs.current[index] = el; }}
                                style={[styles.otpInput, digit !== '' && styles.otpInputFilled]}
                                maxLength={6}
                                keyboardType="number-pad"
                                value={digit}
                                onChangeText={(text) => handleChange(text, index)}
                                onKeyPress={(e) => handleKeyPress(e, index)}
                                autoFocus={index === 0}
                            />
                        ))}
                    </View>

                    <TouchableOpacity
                        style={[styles.verifyBtn, otp.every(v => v !== '') ? styles.btnActive : styles.btnDisabled]}
                        activeOpacity={0.8}
                        onPress={handleVerify}
                        disabled={!otp.every(v => v !== '') || loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.verifyBtnText}>{t('verifyBtn')}</Text>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity onPress={handleResend} disabled={resending}>
                        {resending ? (
                            <ActivityIndicator color="#025EE5" size="small" />
                        ) : (
                            <Text style={styles.resendText}>{t('resend')}</Text>
                        )}
                    </TouchableOpacity>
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
        paddingTop: 150,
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
    title: {
        fontSize: 22,
        fontWeight: '900',
        color: '#111827',
        marginBottom: 12,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 12,
        color: '#9CA3AF',
        textAlign: 'center',
        marginBottom: 20,
    },
    otpRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        paddingHorizontal: 8,
        marginBottom: 30,
    },
    otpInput: {
        width: 45,
        height: 50,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#025EE5',
        textAlign: 'center',
        fontSize: 24,
        fontWeight: '900',
        color: '#111827',
        backgroundColor: '#EBF3FF',
    },
    otpInputFilled: {
        borderColor: '#C8FF00',
        backgroundColor: '#EBF3FF',
    },
    verifyBtn: {
        width: '100%',
        height: 60,
        borderRadius: 32,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 30,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
    },
    btnActive: {
        backgroundColor: '#C8FF00',
    },
    btnDisabled: {
        backgroundColor: '#B3D4FF',
        shadowOpacity: 0,
        elevation: 0,
    },
    verifyBtnText: {
        color: '#06245F',
        fontSize: 16,
        fontWeight: '900',
        letterSpacing: 1,
    },
    resendText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#025EE5',
        marginTop: 5,
    },
});


