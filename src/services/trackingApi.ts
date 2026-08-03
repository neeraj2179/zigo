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

    public async connect(): Promise<void> {
        if (this.connection?.state === signalR.HubConnectionState.Connected) {
            return;
        }

        const token = useAuthStore.getState().token;
        if (!token) {
            console.error('[TrackingApi] No auth token available to connect to SignalR');
            return;
        }

        this.connection = new signalR.HubConnectionBuilder()
            .withUrl(`${SIGNALR_HUB_URL}?access_token=${token}`)
            .withAutomaticReconnect()
            .build();

        this.connection.on('RiderLocation', (loc: RiderLocation) => {
            if (this.onLocationCallback) {
                this.onLocationCallback(loc);
            }
        });

        try {
            await this.connection.start();
            console.log('[TrackingApi] SignalR Connected');
        } catch (err) {
            console.error('[TrackingApi] SignalR Connection Error: ', err);
            setTimeout(() => this.connect(), 5000);
        }
    }

    public async subscribe(bookingId: string, onLocation: (loc: RiderLocation) => void): Promise<void> {
        this.onLocationCallback = onLocation;
        if (!this.connection || this.connection.state !== signalR.HubConnectionState.Connected) {
            await this.connect();
        }
        try {
            await this.connection?.invoke('Subscribe', bookingId);
            console.log(`[TrackingApi] Subscribed to booking ${bookingId}`);
        } catch (err) {
            console.error(`[TrackingApi] Subscribe Error for ${bookingId}: `, err);
        }
    }

    public async disconnect(): Promise<void> {
        if (this.connection) {
            await this.connection.stop();
            this.connection = null;
            this.onLocationCallback = null;
            console.log('[TrackingApi] SignalR Disconnected');
        }
    }

    public async getLastLocation(bookingId: string): Promise<RiderLocation> {
        return apiRequest<RiderLocation>(`/tracking/${bookingId}/last`, {
            method: 'GET'
        });
    }
}

export const trackingApi = new TrackingApi();
