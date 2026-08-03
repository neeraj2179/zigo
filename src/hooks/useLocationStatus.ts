import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

/**
 * Hook to track whether location permissions are granted and services are enabled.
 * Re-checks status when the app becomes active.
 */
export const useLocationStatus = () => {
    const [isLocationEnabled, setIsLocationEnabled] = useState<boolean>(true);

    const checkLocationStatus = async () => {
        try {
            const { status } = await Location.getForegroundPermissionsAsync();
            const servicesEnabled = await Location.hasServicesEnabledAsync();
            setIsLocationEnabled(status === 'granted' && servicesEnabled);
        } catch (error) {
            console.error('Error checking location status:', error);
            // Default to false if there's an error checking
            setIsLocationEnabled(false);
        }
    };

    useEffect(() => {
        // Initial check
        checkLocationStatus();

        // Re-check when app returns to foreground (useful if user changed settings)
        const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
            if (nextAppState === 'active') {
                checkLocationStatus();
            }
        });

        return () => {
            subscription.remove();
        };
    }, []);

    return isLocationEnabled;
};
