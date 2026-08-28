import { Router } from 'expo-router';
import { ActiveBookingResponse } from '../services/bookingApi';

/**
 * Reads an ActiveBookingResponse and navigates to the correct screen using
 * router.replace() so that the Home screen is never left in the back-stack.
 *
 * Returns true if navigation was performed (an active booking exists).
 * Returns false if no active booking; caller should route to /home as normal.
 */
export function navigateToResumeScreen(
    data: ActiveBookingResponse | null,
    router: Router,
): boolean {
    if (!data || !data.hasActive) {
        return false;
    }

    const bookingId = (data.booking as any)?.id ?? '';
    const bookingCode = data.booking?.bookingCode ?? '';
    const bookingStr = data.booking ? JSON.stringify(data.booking) : undefined;

    switch (data.resumeScreen) {
        case 'Tracking':
        case 'SearchingRider':
            // Both statuses are handled by the booking-tracking screen which
            // already covers Created -> SearchingRider -> Accepted -> PickedUp.
            router.replace({
                pathname: '/booking-tracking',
                params: { 
                    bookingId, 
                    bookingCode,
                    booking: bookingStr
                },
            });
            return true;

        case 'Payment':
            // Route to the checkout screen with remaining payment seconds
            router.replace({
                pathname: '/checkout',
                params: {
                    bookingId,
                    bookingCode,
                    booking: bookingStr,
                    paymentSecondsRemaining: String(data.paymentSecondsRemaining ?? 0),
                },
            });
            return true;

        default:
            // 'Home' or unexpected value - no navigation needed.
            return false;
    }
}
