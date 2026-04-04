import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, StyleSheet, View } from 'react-native';
import splashLogo from '../assets/homeLogo.png';
import { useBookingStore } from '../src/store/useBookingStore';
import { useLanguageStore } from '../src/store/useLanguageStore';
import { useAuthStore } from '../src/store/useAuthStore';

const { width } = Dimensions.get('window');

const MIN_SPLASH_MS = 2000;

/** Resolves once zustand-persist has finished loading from AsyncStorage */
function waitForRehydration(): Promise<void> {
  return new Promise((resolve) => {
    if (useLanguageStore.persist.hasHydrated() && useAuthStore.persist.hasHydrated()) {
      resolve();
      return;
    }

    let langHydrated = useLanguageStore.persist.hasHydrated();
    let authHydrated = useAuthStore.persist.hasHydrated();

    const check = () => {
      if (langHydrated && authHydrated) {
        resolve();
      }
    };

    if (!langHydrated) {
      const unsub = useLanguageStore.persist.onFinishHydration(() => {
        unsub();
        langHydrated = true;
        check();
      });
    }

    if (!authHydrated) {
      const unsubAuth = useAuthStore.persist.onFinishHydration(() => {
        unsubAuth();
        authHydrated = true;
        check();
      });
    }
  });
}

export default function Splash() {
  const [loading, setLoading] = useState(true);

  // Animation values
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;

  const setPickups = useBookingStore(state => state.setPickups);
  const initializeLanguage = useLanguageStore(state => state.initializeLanguage);

  useEffect(() => {
    initializeLanguage();
    // Start splash animation
    Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      })
    ]).start();

    async function checkAndRequestPermission() {
      try {
        // Run minimum splash delay and rehydration wait simultaneously
        const [permResult] = await Promise.all([
          Location.getForegroundPermissionsAsync(),
          waitForRehydration(),
          new Promise<void>(r => setTimeout(r, MIN_SPLASH_MS)),
        ]);

        // Store is guaranteed to be rehydrated by now
        const { isLanguageSelected } = useLanguageStore.getState();
        const { isAuthenticated } = useAuthStore.getState();

        let nextPath = '/select-language';
        if (isLanguageSelected) {
            nextPath = isAuthenticated ? '/home' : '/login';
        }

        // Navigate immediately — don't block on location fetch
        if (permResult.status !== 'granted') {
          // Request permission without waiting for GPS result
          Location.requestForegroundPermissionsAsync().then(({ status }) => {
            if (status === 'granted') fetchAndSetDefaultLocation();
          });
        } else {
          // Already granted — fetch in background
          fetchAndSetDefaultLocation();
        }

        router.replace(nextPath);
      } catch (e) {
        console.warn('Error in permission flow:', e);
        router.replace('/select-language');
      }
    }

    checkAndRequestPermission();
  }, []);

  const fetchAndSetDefaultLocation = async () => {
    try {
      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const address = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      if (address && address.length > 0) {
        const addr = address[0];
        const formattedName = [addr.name, addr.street, addr.district].filter(Boolean).join(', ');
        const formattedAddress = [addr.city, addr.region, addr.postalCode].filter(Boolean).join(', ');

        setPickups([{
          id: 'p1',
          location: {
            lat: location.coords.latitude,
            lng: location.coords.longitude,
            name: formattedName || 'Current Location',
            address: formattedAddress || 'Fetching address...',
          },
          details: null
        }]);
      }
    } catch (e) {
      console.warn('Error fetching default location:', e);
    }
  };

  return (
    <View style={styles.splashContainer}>
      <LinearGradient
        colors={['#047D24', '#059669']}
        style={styles.background}
      >
        <Animated.Image
          source={splashLogo}
          style={[
            styles.logo,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }]
            }
          ]}
          resizeMode="contain"
        />
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
  },
  logo: {
    width: 80,
    height: 50,
  },
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
    paddingHorizontal: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '100%',
    alignItems: 'center',
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.85)',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 50,
  },
  enableBtn: {
    backgroundColor: '#F7FF00',
    width: '100%',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  enableBtnText: {
    color: '#047D24',
    fontSize: 18,
    fontWeight: '900',
  },
  notNowBtn: {
    padding: 10,
  },
  notNowText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    opacity: 0.7,
  },
});