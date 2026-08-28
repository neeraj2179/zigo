const fs = require('fs');
const path = require('path');

const driverPath = path.resolve(__dirname, '../zigo-driver');

function patchActiveTrip() {
    const file = path.join(driverPath, 'app/active-trip.tsx');
    let content = fs.readFileSync(file, 'utf8');
    
    // Add useLocalSearchParams import if not present
    if (!content.includes('useLocalSearchParams')) {
        content = content.replace(/import { router } from 'expo-router';/, `import { router, useLocalSearchParams } from 'expo-router';`);
    }

    // Inside the component, read params
    if (!content.includes('const params = useLocalSearchParams()')) {
        content = content.replace(/export default function ActiveTripScreen\(\) {/, `export default function ActiveTripScreen() {
  const params = useLocalSearchParams<any>();
  const initialBooking = params.booking ? JSON.parse(params.booking as string) : null;
  const initialPhase = params.phase as string;
  const initialNextAction = params.nextAction as string;
`);
        fs.writeFileSync(file, content);
        console.log('Patched app/active-trip.tsx');
    }
}

try {
    patchActiveTrip();
} catch (e) {
    console.error('Error patching:', e);
}
