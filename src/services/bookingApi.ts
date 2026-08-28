import { apiRequest } from './apiService';

export interface LocationPoint {
    addressLine?: string;
    latitude: number;
    longitude: number;
    receiverName?: string;
    receiverPhone?: string;
}

export interface PriceLine {
    type: string;        // 'base' | 'distance' | 'delivery-time' | 'waiting' | 'dry-run' | 'pickup' | 'loading' | 'unloading' | 'stops' | 'weight' | 'volume' | 'toll' | 'surge' | 'tax'
    label: string;
    amount: number;
}

export interface VehicleType {
    vehicleTypeId: string;
    vehicleTypeName: string;
    categoryId: string;
    categoryName: string;
    capacity: number;
    dimensions: string;
    iconUrl: string;
    estimatedFare: number;
    baseFare: number;
    taxAmount?: number;
    taxMode?: string;
    lines?: PriceLine[];          // itemised fare breakdown
    freeWaitingMinutes: number;
    waitingChargePerMinute: number;
    tollCharge: number;
}

export interface QuoteResponse {
    clusterId: string;
    distanceKm: number;
    durationMinutes?: number;
    distanceProvider: string;
    vehicles: VehicleType[];
}

export interface GoodsType {
    id: string;
    name: string;
    code: string;
    iconUrl?: string;
}

export interface Booking {
    id: string;
    bookingCode: string;
    status: string;
    estimatedFare: number;
    riderId?: string;
    riderName?: string;
    riderPhone?: string;
    acceptedAt?: string;
    arrivedAtPickupAt?: string;
    pickedUpAt?: string;
    completedAt?: string;
    cancelledAt?: string;
    cancellationReason?: string;
    pickup?: LocationPoint;
    pickups?: LocationPoint[];
    drops: LocationPoint[];
    fareLines?: PriceLine[];
}

/** Response shape from GET /api/booking/active */
export interface ActiveBookingResponse {
    hasActive: boolean;
    resumeScreen: 'Home' | 'SearchingRider' | 'Tracking' | 'Payment';
    paymentSecondsRemaining?: number;
    booking: Booking | null;
}

export interface GoodsPackage {
    packageType: string;
    quantity: string | number;
    weight?: string;
    value?: string;
    handlingNote?: string;
    deliveryNote?: string;
    pickupLocId?: string;
    dropLocId?: string;
    otherDescription?: string;
}

export interface GoodsItemPayload {
    categoryId: string;
    categoryName?: string;
    packages: GoodsPackage[];
}

export interface CreateBookingPayload {
    clusterId: string;
    vehicleTypeId: string;
    goodsTypeId?: string | null;
    goodsTypeName?: string;
    pickup: LocationPoint;
    pickups?: LocationPoint[];  // multiple pickups
    drops: LocationPoint[];
    paymentMethod: number; // 1=Cash, 2=Upi, 3=Card
    goods?: GoodsItemPayload[]; // detailed goods info
}

let cachedRestrictedItems: any[] | null = null;

export const bookingApi = {
    getVehicleCategories: (clusterId: string) =>
        apiRequest<any[]>(`/booking/vehicle-categories?clusterId=${encodeURIComponent(clusterId)}`, {
            method: 'GET'
        }),

    getQuote: (
        clusterId: string,
        categoryId: string | undefined,
        pickup: LocationPoint,
        drops: LocationPoint[],
        weightKg?: number,
        volumeCft?: number,
    ) =>
        apiRequest<QuoteResponse>('/booking/quote', {
            method: 'POST',
            body: { clusterId, categoryId, pickup, drops, weightKg, volumeCft }
        }),

    getGoodsTypes: () =>
        apiRequest<GoodsType[]>('/admin/goods-types/list?activeOnly=true', {
            method: 'GET'
        }),

    createBooking: (payload: CreateBookingPayload) =>
        apiRequest<Booking>('/booking/create', {
            method: 'POST',
            body: payload
        }),

    getMyBookings: () =>
        apiRequest<Booking[]>('/booking/my-bookings', {
            method: 'GET'
        }),

    getBooking: (id: string) =>
        apiRequest<Booking>(`/booking/${id}`, {
            method: 'GET'
        }),
        
    cancelBooking: (id: string, reason?: string) =>
        apiRequest<Booking>(`/booking/${id}/cancel`, {
            method: 'POST',
            body: { reason }
        }),

    getRestrictedItems: async () => {
        if (cachedRestrictedItems) return cachedRestrictedItems;
        try {
            const res = await apiRequest<any[]>('/admin/restricted-items/list?activeOnly=true', { method: 'GET' });
            cachedRestrictedItems = res;
            return res;
        } catch (error) {
            console.error('Failed to fetch restricted items:', error);
            return [];
        }
    },

    getRecentLocations: (limit: number = 10) =>
        apiRequest<any[]>(`/booking/recent-locations?limit=${limit}`, {
            method: 'GET'
        }),

    /**
     * Checks if the authenticated customer has an active booking.
     * Called on cold start and app resume from background.
     * Returns 200 even when there is no active booking (hasActive: false).
     */
    getActiveBooking: () =>
        apiRequest<ActiveBookingResponse>('/booking/active', {
            method: 'GET',
            silent: true,
        }),
};
