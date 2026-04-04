import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import React, { useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Colors } from '../constants/Colors';
import { Language, useLanguageStore } from '../store/useLanguageStore';

interface Props {
    isVisible: boolean;
    onClose: () => void;
}

const LANGUAGES = [
    { code: 'en' as Language, name: 'English', sub: 'Default Experience', icon: '🇺🇸' },
    { code: 'hi' as Language, name: 'हिन्दी', sub: 'सरल हिंदी में', icon: '🇮🇳' },
];

export default function LanguageSelectSheet({ isVisible, onClose }: Props) {
    const { t, i18n } = useTranslation();
    const { currentLanguage, setLanguage } = useLanguageStore();
    const bottomSheetRef = useRef<BottomSheet>(null);

    const snapPoints = useMemo(() => ['45%'], []);

    const handleSelect = useCallback((lang: Language) => {
        i18n.changeLanguage(lang);
        setLanguage(lang);
        bottomSheetRef.current?.close();
        onClose();
    }, [i18n, setLanguage, onClose]);

    const renderBackdrop = useCallback(
        (props: any) => (
            <BottomSheetBackdrop
                {...props}
                opacity={0.5}
                appearsOnIndex={0}
                disappearsOnIndex={-1}
                onPress={onClose}
            />
        ),
        [onClose]
    );

    // Control sheet via ref — more reliable in v5 than index prop
    React.useEffect(() => {
        if (!isVisible) {
            bottomSheetRef.current?.close();
            return;
        }
        // Retry at 100ms and 350ms to handle slow mounts / navigation transitions
        const t1 = setTimeout(() => bottomSheetRef.current?.expand(), 100);
        const t2 = setTimeout(() => bottomSheetRef.current?.expand(), 350);
        return () => { clearTimeout(t1); clearTimeout(t2); };
    }, [isVisible]);

    return (
        <BottomSheet
            ref={bottomSheetRef}
            index={-1}
            snapPoints={snapPoints}
            enablePanDownToClose
            onClose={onClose}
            backdropComponent={renderBackdrop}
            backgroundStyle={styles.sheetBackground}
            handleIndicatorStyle={styles.handleIndicator}
        >
            <BottomSheetView style={styles.content}>
                <Text style={styles.title}>{t('selectLanguage')}</Text>
                <Text style={styles.subtitle}>{t('chooseYourLanguage')}</Text>

                <View style={styles.optionsContainer}>
                    {LANGUAGES.map((lang) => {
                        const isSelected = currentLanguage === lang.code;
                        return (
                            <TouchableOpacity
                                key={lang.code}
                                style={[styles.langCard, isSelected && styles.selectedCard]}
                                onPress={() => handleSelect(lang.code)}
                                activeOpacity={0.7}
                            >
                                <View style={styles.iconCircle}>
                                    <Text style={styles.emoji}>{lang.icon}</Text>
                                </View>
                                <View style={styles.textCol}>
                                    <Text style={[styles.langName, isSelected && styles.selectedText]}>
                                        {lang.name}
                                    </Text>
                                    <Text style={styles.langSub}>{lang.sub}</Text>
                                </View>
                                <View style={[styles.radio, isSelected && styles.radioActive]}>
                                    {isSelected && <View style={styles.radioInner} />}
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </BottomSheetView>
        </BottomSheet>
    );
}

const styles = StyleSheet.create({
    sheetBackground: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
    },
    handleIndicator: {
        backgroundColor: '#D1D5DB',
        width: 40,
    },
    content: {
        padding: 24,
        paddingBottom: 40,
    },
    title: {
        fontSize: 22,
        fontWeight: '900',
        color: '#111827',
        marginBottom: 6,
    },
    subtitle: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 24,
        fontWeight: '500',
    },
    optionsContainer: {
        gap: 12,
    },
    langCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#F9FAFB',
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: '#F3F4F6',
    },
    selectedCard: {
        borderColor: Colors.primary,
        backgroundColor: '#F0FDF4',
    },
    iconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    emoji: {
        fontSize: 20,
    },
    textCol: {
        flex: 1,
    },
    langName: {
        fontSize: 17,
        fontWeight: '800',
        color: '#111827',
    },
    selectedText: {
        color: Colors.primary,
    },
    langSub: {
        fontSize: 12,
        color: '#6B7280',
        marginTop: 1,
        fontWeight: '500',
    },
    radio: {
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 2,
        borderColor: '#D1D5DB',
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 10,
    },
    radioActive: {
        borderColor: Colors.primary,
    },
    radioInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: Colors.primary,
    },
});
