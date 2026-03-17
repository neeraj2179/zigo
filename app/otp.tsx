import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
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

export default function OTPScreen() {
    const [otp, setOtp] = useState(['', '', '', '']);
    const inputs = useRef<Array<TextInput | null>>([]);

    const handleChange = (text: string, index: number) => {
        const newOtp = [...otp];
        newOtp[index] = text;
        setOtp(newOtp);

        if (text.length !== 0 && index < 3) {
            inputs.current[index + 1]?.focus();
        }
    };

    const handleKeyPress = (e: any, index: number) => {
        if (e.nativeEvent.key === 'Backspace' && index > 0 && otp[index] === '') {
            inputs.current[index - 1]?.focus();
        }
    };

    const handleVerify = () => {
        if (otp.every(val => val.length === 1)) {
            router.replace('/home');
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
                    <Text style={styles.title}>Verify OTP</Text>
                    <Text style={styles.subtitle}>Enter the 4-digit OTP sent to your number</Text>

                    <View style={styles.otpRow}>
                        {otp.map((digit, index) => (
                            <TextInput
                                key={index}
                                ref={(el) => { inputs.current[index] = el; }}
                                style={[styles.otpInput, digit !== '' && styles.otpInputFilled]}
                                maxLength={1}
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
                        disabled={!otp.every(v => v !== '')}
                    >
                        <Text style={styles.verifyBtnText}>VERIFY</Text>
                    </TouchableOpacity>

                    <TouchableOpacity>
                        <Text style={styles.resendText}>Resend OTP</Text>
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
        width: 50,
        height: 50,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#22C55E',
        textAlign: 'center',
        fontSize: 24,
        fontWeight: '900',
        color: '#111827',
        backgroundColor: '#F0FDF4',
    },
    otpInputFilled: {
        borderColor: '#22C55E',
        backgroundColor: '#F0FDF4',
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
        backgroundColor: '#22C55E',
    },
    btnDisabled: {
        backgroundColor: '#DCFCE7',
        shadowOpacity: 0,
        elevation: 0,
    },
    verifyBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '900',
        letterSpacing: 1,
    },
    resendText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#22C55E',
        marginTop: 5,
    },
});


