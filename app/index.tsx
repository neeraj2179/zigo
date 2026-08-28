import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Image, StyleSheet, Text, View } from 'react-native';
import moveLogo from '../assets/move-logo.png';
import { useBookingStore } from '../src/store/useBookingStore';
import { useLanguageStore } from '../src/store/useLanguageStore';
import { useAuthStore } from '../src/store/useAuthStore';
import { bookingApi } from '../src/services/bookingApi';
import { navigateToResumeScreen } from '../src/utils/resumeNavigation';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const MIN_SPLASH_MS = 3200; // Extended for premium animation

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
  // Logo animations (matching zigo-now premium splash)
  const logoScale = useRef(new Animated.Value(0.2)).current;      // Start at 20% scale
  const logoOpacity = useRef(new Animated.Value(0)).current;      // Start invisible

  // Tagline animations
  const taglineOpacity = useRef(new Animated.Value(0)).current;   // Start invisible
  const taglineSlide = useRef(new Animated.Value(20)).current;    // Start 20px below

  // Exit animation
  const exitOpacity = useRef(new Animated.Value(1)).current;

  const setPickups = useBookingStore(state => state.setPickups);
  const initializeLanguage = useLanguageStore(state => state.initializeLanguage);

  useEffect(() => {
    initializeLanguage();

    // 0.30s - Logo appears small first, then grows big
    const logoTimer = setTimeout(() => {
      Animated.sequence([
        // Step 1: Fade in the small logo
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        // Step 2: Scale it up to a big logo VERY slowly and smoothly
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 1500,     // 1.5 seconds for a slow, premium zoom
          easing: Easing.out(Easing.exp), // Smooth deceleration
          useNativeDriver: true,
        }),
      ]).start();
    }, 300);

    // 1.50s - Tagline fades in and slides up slowly
    const taglineTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(taglineOpacity, {
          toValue: 1,
          duration: 600,      // Slower fade for text
          useNativeDriver: true,
        }),
        Animated.timing(taglineSlide, {
          toValue: 0,
          duration: 600,      // Slower slide up
          useNativeDriver: true,
        }),
      ]).start();
    }, 1500);

    // Navigation logic runs in parallel
    async function checkAndRequestPermission() {
      try {
        const [permResult] = await Promise.all([
          Location.getForegroundPermissionsAsync(),
          waitForRehydration(),
          new Promise<void>(r => setTimeout(r, MIN_SPLASH_MS)),
        ]);

        const { isLanguageSelected } = useLanguageStore.getState();
        const { isAuthenticated } = useAuthStore.getState();

        let nextPath = '/select-language';
        if (isLanguageSelected) {
          if (isAuthenticated) {
            // ── Active-booking check ─────────────────────────────────────────
            // Call the backend before navigating so we can resume the customer
            // directly on the correct screen (Tracking / Payment) instead of
            // dropping them on Home.
            try {
              const activeData = await bookingApi.getActiveBooking();
              const didResume = navigateToResumeScreen(activeData, router);
              if (didResume) {
                // Navigation already performed — skip the fade-out+replace below.
                Animated.timing(exitOpacity, {
                  toValue: 0,
                  duration: 500,
                  useNativeDriver: true,
                }).start();
                return;
              }
            } catch (e) {
              // If the active-booking check fails for any reason, fall through
              // to the normal Home route so the user isn't stuck.
              console.warn('[Splash] Active booking check failed, falling back to home:', e);
            }
            nextPath = '/home';
          } else {
            nextPath = '/login';
          }
        }

        if (permResult.status !== 'granted') {
          Location.requestForegroundPermissionsAsync().then(({ status }) => {
            if (status === 'granted') fetchAndSetDefaultLocation();
          });
        } else {
          fetchAndSetDefaultLocation();
        }

        // Fade out entire splash then navigate
        Animated.timing(exitOpacity, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }).start(() => router.replace(nextPath));
      } catch (e) {
        console.warn('Error in permission flow:', e);
        router.replace('/select-language');
      }
    }

    checkAndRequestPermission();

    return () => {
      clearTimeout(logoTimer);
      clearTimeout(taglineTimer);
    };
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
    <Animated.View style={[styles.overlay, { opacity: exitOpacity }]}>
      <LinearGradient
        colors={['#0000FF', '#0000FF']}
        style={styles.gradient}
      >
        <View style={styles.center}>
          {/* Move Logo - Neon green text */}
          <Animated.View
            style={{
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            }}
          >
            <Image
              source={moveLogo}
              style={styles.logo}
              resizeMode="contain"
            />
          </Animated.View>

          {/* Tagline: "2 WHEELERS | 3 WHEELERS | TRUCKS" */}
          <Animated.View
            style={{
              opacity: taglineOpacity,
              transform: [{ translateY: taglineSlide }],
              marginTop: -20,
            }}
          >
            <Text style={styles.tagline}>
              2 WHEELERS  |  3 WHEELERS  |  TRUCKS
            </Text>
          </Animated.View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: '15%',
  },
  logo: {
    width: SCREEN_WIDTH * 0.90,
    height: SCREEN_WIDTH * 0.28,
  },
  tagline: {
    color: '#FFFFFF',
    width: SCREEN_WIDTH * 0.90,
    fontWeight: '700',
    textAlign: 'center',
    fontSize: 13,
    letterSpacing: 2.5,
    opacity: 0.9,
  },
});