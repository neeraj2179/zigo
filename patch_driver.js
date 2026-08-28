const fs = require('fs');
const path = require('path');

const driverPath = path.resolve(__dirname, '../zigo-driver');

function patchBookingApi() {
    const file = path.join(driverPath, 'src/services/bookingApi.ts');
    let content = fs.readFileSync(file, 'utf8');
    if (!content.includes('getActiveBooking:')) {
        content = content.replace(/getMyTrips:.*?}\s*};\s*$/ms, (match) => {
            return match.replace(/}\s*};\s*$/, `},

    getActiveBooking: () =>
        apiRequest<{ hasActive: boolean; resumeScreen: string; nextAction: string | null; booking: any }>('/booking/rider/active', {
            method: 'GET',
            silent: true
        })
};`);
        });
        fs.writeFileSync(file, content);
        console.log('Patched bookingApi.ts');
    }
}

function patchIndex() {
    const file = path.join(driverPath, 'app/index.tsx');
    let content = fs.readFileSync(file, 'utf8');
    
    if (!content.includes('getActiveBooking()')) {
        // Add import
        content = content.replace(/import { useUserStore } from '..\/src\/store\/useUserStore';/, 
        `import { useUserStore } from '../src/store/useUserStore';\nimport { bookingApi } from '../src/services/bookingApi';`);

        // Replace the logic
        const targetLogic = `        let nextPath = '/select-language';
        if (isLanguageSelected) {
          if (isAuthenticated) {
            nextPath = isVerified ? '/home' : '/kyc';
          } else {
            nextPath = '/login';
          }
        }

        // Navigate immediately — don't block on location fetch
        if (permResult.status === 'granted') {
          // Already granted — fetch in background
          fetchAndSetDefaultLocation();
        }

        router.replace(nextPath);`;

        const newLogic = `        let nextPath = '/select-language';
        let routeParams: any = undefined;
        if (isLanguageSelected) {
          if (isAuthenticated) {
            if (isVerified) {
                try {
                    const activeData = await bookingApi.getActiveBooking();
                    if (activeData.hasActive) {
                        nextPath = '/active-trip';
                        routeParams = {
                            booking: JSON.stringify(activeData.booking),
                            phase: activeData.resumeScreen,
                            nextAction: activeData.nextAction
                        };
                    } else {
                        nextPath = '/home';
                    }
                } catch (e) {
                    console.warn('[Splash] Active booking check failed, falling back to home:', e);
                    nextPath = '/home';
                }
            } else {
                nextPath = '/kyc';
            }
          } else {
            nextPath = '/login';
          }
        }

        // Navigate immediately
        if (permResult.status === 'granted') {
          fetchAndSetDefaultLocation();
        }

        if (routeParams) {
            router.replace({ pathname: nextPath, params: routeParams });
        } else {
            router.replace(nextPath);
        }`;

        content = content.replace(targetLogic, newLogic);
        fs.writeFileSync(file, content);
        console.log('Patched app/index.tsx');
    }
}

function patchLayout() {
    const file = path.join(driverPath, 'app/_layout.tsx');
    let content = fs.readFileSync(file, 'utf8');
    
    if (!content.includes('getActiveBooking()')) {
        // Find imports and add bookingApi
        content = content.replace(/import { useUserStore } from '..\/src\/store\/useUserStore';/, 
        `import { useUserStore } from '../src/store/useUserStore';\nimport { bookingApi } from '../src/services/bookingApi';`);

        const appStateLogicRegex = /if \(prevState === 'background' && nextState === 'active'\) {\s*const { isAuthenticated } = useAuthStore\.getState\(\);\s*if \(!isAuthenticated\) return;\s*}/;
        
        const newAppStateLogic = `if (prevState === 'background' && nextState === 'active') {
          const { isAuthenticated } = useAuthStore.getState();
          const { isVerified } = useUserStore.getState();
          if (!isAuthenticated || !isVerified) return;

          try {
            bookingApi.getActiveBooking().then(activeData => {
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
            }).catch(e => {
                const authState = useAuthStore.getState();
                if (!authState.isAuthenticated) {
                    router.replace('/login');
                }
            });
          } catch (e) {}
        }`;

        if (appStateLogicRegex.test(content)) {
             content = content.replace(appStateLogicRegex, newAppStateLogic);
             fs.writeFileSync(file, content);
             console.log('Patched app/_layout.tsx');
        } else {
            console.log('Could not find appState logic in layout');
        }
    }
}

try {
    patchBookingApi();
    patchIndex();
    patchLayout();
    console.log('Patching complete.');
} catch (e) {
    console.error('Error patching:', e);
}
