import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { Stack, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import '../src/i18n/i18n';
import { bookingApi } from '../src/services/bookingApi';
import { useAuthStore } from '../src/store/useAuthStore';
import { navigateToResumeScreen } from '../src/utils/resumeNavigation';

/**
 * Root layout — wraps every screen in the app.
 *
 * Active-ride resume on background → foreground transition:
 * When the app comes back to the foreground, we call GET /api/booking/active.
 * If the backend reports an active booking, we use router.replace() to put the
 * customer straight onto the correct screen (Tracking / Payment), bypassing Home.
 */
export default function Layout() {
  const router = useRouter();
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      async (nextState: AppStateStatus) => {
        const prevState = appStateRef.current;
        appStateRef.current = nextState;

        // Only act on background → active transitions
        if (prevState === 'background' && nextState === 'active') {
          const { isAuthenticated } = useAuthStore.getState();
          if (!isAuthenticated) return;

          try {
            const activeData = await bookingApi.getActiveBooking();
            navigateToResumeScreen(activeData, router);
          } catch (e: any) {
            // Check if token expired and refresh failed
            const authState = useAuthStore.getState();
            if (!authState.isAuthenticated) {
                router.replace('/login');
                return;
            }
            // Silently ignore network errors — user stays on current screen.
            console.warn('[Layout] Active booking resume check failed:', e);
          }
        }
      },
    );

    return () => subscription.remove();
  }, [router]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BottomSheetModalProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}
