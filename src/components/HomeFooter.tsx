import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import bannerLogo from '../../assets/bannerLogo.png';
import footerImage from '../../assets/zigo-home-footer.jpeg';

export default function HomeFooter() {
    return (
        <View style={styles.container}>
            <Image 
                source={footerImage} 
                style={styles.footerImg}
            />
            {/* <Text style={styles.version}>Version 1.0.0</Text> */}
        </View>
    );
}
const styles = StyleSheet.create({
    container: {
        alignItems: 'center', 
        marginTop:15
    },
    footerImg: {
        width: '100%',
        height: 330,
        resizeMode: 'cover',
    },
    version: {
        marginTop: 0,
        color: '#CCC',
        fontSize: 12,
        fontWeight: '500',
    }
});
