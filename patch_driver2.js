const fs = require('fs');
const path = require('path');

const driverPath = path.resolve(__dirname, '../zigo-driver');

function patchLayout() {
    const file = path.join(driverPath, 'app/_layout.tsx');
    let content = fs.readFileSync(file, 'utf8');
    
    if (!content.includes('AppState.addEventListener')) {
        const importToAdd = `import { AppState, AppStateStatus } from 'react-native';
import { useEffect, useRef } from 'react';
import { useAuthStore } from '../src/store/useAuthStore';
import { useUserStore } from '../src/store/useUserStore';
import { bookingApi } from '../src/services/bookingApi';
import { useRouter } from 'expo-router';\n`;
        
        content = importToAdd + content;

        const layoutCompRegex = /export default function Layout\(\) {/;
        const hookLogic = `export default function Layout() {
  const router = useRouter();
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      async (nextState: AppStateStatus) => {
        const prevState = appStateRef.current;
        appStateRef.current = nextState;

        if (prevState === 'background' && nextState === 'active') {
          const { isAuthenticated } = useAuthStore.getState();
          const { isVerified } = useUserStore.getState();
          if (!isAuthenticated || !isVerified) return;

          try {
            const activeData = await bookingApi.getActiveBooking();
            if (activeData.hasActive) {
                router.replace({
                    pathname: '/active-trip',
                    params: {
                        booking: JSON.stringify(activeData.booking),
                        phase: activeData.resumeScreen,
                        nextAction: activeData.nextAction
                    }
                });
            } else {
                router.replace('/home');
            }
          } catch (e: any) {
             const authState = useAuthStore.getState();
             if (!authState.isAuthenticated) {
                 router.replace('/login');
             }
          }
        }
      },
    );

    return () => subscription.remove();
  }, [router]);`;

        content = content.replace(layoutCompRegex, hookLogic);
        fs.writeFileSync(file, content);
        console.log('Patched app/_layout.tsx');
    }
}

try {
    patchLayout();
} catch (e) {
    console.error('Error patching:', e);
}
