import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import bannerLogo from '../../assets/bannerLogo.png';

export default function HomeFooter() {
    return (
        <View style={styles.container}>
            <Text style={styles.logoText}>ZIGO</Text>
            
            <View style={styles.sloganWrap}>
                <Text style={styles.sloganTop}>Apka apna,</Text>
                <Text style={styles.sloganBottom}>Delivery App !</Text>
            </View>
            
            <Text style={styles.version}>Version 1.0.0</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 30,
        marginTop:30,
        alignItems: 'flex-start', // Left aligned like the image
    },
    logoText: {
        color: '#047D24',
        fontSize: 48,
        fontWeight: '900',
        letterSpacing: -1,
    },
    sloganWrap: {
        marginTop: 10,
    },
    sloganTop: {
        color: '#333',
        fontSize: 34,
        fontWeight: '900',
        lineHeight: 40,
    },
    sloganBottom: {
        color: '#333',
        fontSize: 34,
        fontWeight: '900',
        lineHeight: 40,
        marginTop: -0,
    },
    version: {
        marginTop: 40,
        color: '#CCC',
        fontSize: 12,
        fontWeight: '500',
    }
});
