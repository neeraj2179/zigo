import * as signalR from '@microsoft/signalr';
import { SIGNALR_HUB_URL } from '../constants/apiConfig';
import { useAuthStore } from '../store/useAuthStore';
import { apiRequest } from './apiService';

export interface RiderLocation {
    bookingId: string;
    latitude: number;
    longitude: number;
    headingDegrees?: number;
    etaMinutes?: number;
    timestamp: string;
}

class TrackingApi {
    private connection: signalR.HubConnection | null = null;
    private onLocationCallback: ((loc: RiderLocation) => void) | null = null;
    private currentSubscribedBookingId: string | null = null;

    public async connect(): Promise<void> {
        if (this.connection?.state === signalR.HubConnectionState.Connected) {
            return;
        }

        const token = useAuthStore.getState().token;
        if (!token) {
            console.error('[TrackingApi] No auth token available to connect to SignalR');
            return;
        }

        console.log('[TrackingApi] 🔌 Connecting to SignalR hub:', SIGNALR_HUB_URL);

        this.connection = new signalR.HubConnectionBuilder()
            .withUrl(SIGNALR_HUB_URL, {
                accessTokenFactory: () => useAuthStore.getState().token ?? '',
            })
            .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
            .build();

        this.connection.on('RiderLocation', (data: any) => {
            console.log('[TrackingApi] 📡 Received RAW RiderLocation event:', JSON.stringify(data));
            if (this.onLocationCallback && data) {
                const mapped: RiderLocation = {
                    bookingId: data.bookingId || data.BookingId || this.currentSubscribedBookingId || '',
                    latitude: data.latitude !== undefined ? data.latitude : data.Latitude,
                    longitude: data.longitude !== undefined ? data.longitude : data.Longitude,
                    headingDegrees: data.headingDegrees !== undefined ? data.headingDegrees : (data.HeadingDegrees || data.heading || data.Heading || 0),
                    etaMinutes: data.etaMinutes !== undefined ? data.etaMinutes : (data.EtaMinutes || data.eta || data.Eta || data.eta_minutes),
                    timestamp: data.timestamp || data.Timestamp || new Date().toISOString(),
                };
                console.log('[TrackingApi] 📍 Mapped location:', mapped.latitude, mapped.longitude, 'ETA:', mapped.etaMinutes);
                this.onLocationCallback(mapped);
            }
        });

        this.connection.onreconnected(async (connectionId) => {
            console.log('[TrackingApi] 🔄 SignalR Reconnected! (id: ' + connectionId + '), re-subscribing...');
            if (this.currentSubscribedBookingId) {
                try {
                    await this.connection?.invoke('Subscribe', this.currentSubscribedBookingId);
                    console.log('[TrackingApi] ✅ Resubscribed to booking:', this.currentSubscribedBookingId);
                } catch (e) {
                    console.error('[TrackingApi] ❌ Resubscribe failed:', e);
                }
            }
        });

        this.connection.onclose((error) => {
            console.warn('[TrackingApi] ⚠️ SignalR connection closed:', error);
        });

        try {
            await this.connection.start();
            console.log('[TrackingApi] ✅ SignalR Connected successfully');
        } catch (err) {
            console.error('[TrackingApi] ❌ SignalR Connection Error:', err);
            setTimeout(() => this.connect(), 5000);
        }
    }

    public async subscribe(bookingId: string, onLocation: (loc: RiderLocation) => void): Promise<void> {
        this.onLocationCallback = onLocation;
        this.currentSubscribedBookingId = bookingId;

        if (!this.connection || this.connection.state !== signalR.HubConnectionState.Connected) {
            await this.connect();
        }

        try {
            if (this.connection?.state === signalR.HubConnectionState.Connected) {
                await this.connection.invoke('Subscribe', bookingId);
                console.log('[TrackingApi] ✅ Subscribed to booking tracking:', bookingId);
            }
        } catch (err) {
            console.error('[TrackingApi] ❌ Subscribe Error for ' + bookingId + ':', err);
        }
    }

    public async disconnect(): Promise<void> {
        this.currentSubscribedBookingId = null;
        this.onLocationCallback = null;
        if (this.connection) {
            try {
                await this.connection.stop();
                console.log('[TrackingApi] 🛑 SignalR Disconnected');
            } catch (e) {
                console.warn('[TrackingApi] Error stopping SignalR:', e);
            }
            this.connection = null;
        }
    }

    public async getLastLocation(bookingId: string): Promise<RiderLocation | null> {
        try {
            console.log('[TrackingApi] 🔍 Fetching last location for:', bookingId);
            const data = await apiRequest<any>('/tracking/' + bookingId + '/last', {
                method: 'GET',
                silent: true
            });

            if (!data) return null;

            const mapped: RiderLocation = {
                bookingId: data.bookingId || data.BookingId || bookingId,
                latitude: data.latitude !== undefined ? data.latitude : data.Latitude,
                longitude: data.longitude !== undefined ? data.longitude : data.Longitude,
                headingDegrees: data.headingDegrees !== undefined ? data.headingDegrees : (data.HeadingDegrees || data.heading || data.Heading || 0),
                etaMinutes: data.etaMinutes !== undefined ? data.etaMinutes : (data.EtaMinutes || data.eta || data.Eta || data.eta_minutes),
                timestamp: data.timestamp || data.Timestamp || new Date().toISOString(),
            };

            console.log('[TrackingApi] 📍 Got last known location:', mapped.latitude, mapped.longitude);
            return mapped;
        } catch (err) {
            console.warn('[TrackingApi] ⚠️ Failed to fetch last location:', err);
            return null;
        }
    }
}

export const trackingApi = new TrackingApi();
