import { create } from 'zustand';
import { LocationEntry, LocationSheetType } from '../types/booking';

interface BookingState {
    drops: LocationEntry[];
    pickups: LocationEntry[];
    goods: any[];
    selectedVehicle: any | null;
    clusterId: string | null;
    clusterName: string | null;
    zoneName: string | null;
    cityName: string | null;
    stateName: string | null;
    showAddressSheet: boolean;
    addressSheetType: LocationSheetType;
    activeAddressId: string;
    showGoodsSheet: boolean;
    showVehicleSheet: boolean;
    
    // Goods type from API
    selectedGoodsTypeId: string | null;
    selectedGoodsTypeName: string | null;
    goodsWeight: string;
    goodsPackages: string;
    goodsWorth: string;

    // Vehicle category chosen on home screen
    selectedCategoryId: string | null;
    selectedCategoryName: string | null;

    // Quote result
    distanceKm: number | null;

    // After booking is created
    lastBookingId: string | null;
    lastBookingCode: string | null;

    // Review screen state
    paymentMethod: 'Cash' | 'Zigo Wallet' | 'Business Account';
    couponCode: string | null;
    gstInfo: string | null;
    selectedAddOns: string[]; // IDs of selected add-ons
    isSharedRoute: boolean;
    activeMode: 'business' | 'personal';

    // Actions
    setActiveMode: (mode: 'business' | 'personal') => void;
    setDrops: (drops: LocationEntry[] | ((prev: LocationEntry[]) => LocationEntry[])) => void;
    setPickups: (pickups: LocationEntry[] | ((prev: LocationEntry[]) => LocationEntry[])) => void;
    setGoods: (goods: any[]) => void;
    setSelectedVehicle: (vehicle: any) => void;
    setClusterId: (clusterId: string | null) => void;
    setClusterInfo: (info: { clusterId: string; clusterName: string; zoneName: string; cityName: string; stateName: string }) => void;
    setSelectedGoodsType: (id: string | null, name: string | null) => void;
    setGoodsDetails: (weight: string, packages: string, worth: string) => void;
    setSelectedCategoryId: (id: string | null, name?: string | null) => void;
    setDistanceKm: (km: number | null) => void;
    setLastBooking: (id: string | null, code: string | null) => void;
    setPaymentMethod: (method: 'Cash' | 'Zigo Wallet' | 'Business Account') => void;
    setCouponCode: (code: string | null) => void;
    setGstInfo: (info: string | null) => void;
    toggleAddOn: (id: string) => void;
    setIsSharedRoute: (isShared: boolean) => void;
    resetBooking: () => void;

    setShowAddressSheet: (show: boolean) => void;
    setAddressSheetType: (type: LocationSheetType) => void;
    setActiveAddressId: (id: string) => void;
    setShowGoodsSheet: (show: boolean) => void;
    setShowVehicleSheet: (show: boolean) => void;

    addDrop: () => void;
    addPickup: () => void;
    removeDrop: (id: string) => void;
    removePickup: (id: string) => void;

    // Computed-like helper
    getActiveLocation: () => LocationEntry['location'] | undefined;
}

export const useBookingStore = create<BookingState>((set, get) => ({
    drops: [{ id: 'd1', location: null, details: null }],
    pickups: [{ id: 'p1', location: null, details: null }],
    goods: [],
    selectedVehicle: null,
    clusterId: null,
    clusterName: null,
    zoneName: null,
    cityName: null,
    stateName: null,

    showAddressSheet: false,
    addressSheetType: 'drop',
    activeAddressId: 'd1',
    showGoodsSheet: false,
    showVehicleSheet: false,

    selectedGoodsTypeId: null,
    selectedGoodsTypeName: null,
    goodsWeight: '',
    goodsPackages: '',
    goodsWorth: '',
    selectedCategoryId: null,
    distanceKm: null,
    lastBookingId: null,
    lastBookingCode: null,

    paymentMethod: 'Cash',
    couponCode: null,
    gstInfo: null,
    selectedAddOns: [],
    isSharedRoute: false,
    activeMode: 'business',

    setActiveMode: (mode) => set({ activeMode: mode }),

    setDrops: (dropsUpdater) => set((state) => ({
        drops: typeof dropsUpdater === 'function' ? dropsUpdater(state.drops) : dropsUpdater
    })),

    setPickups: (pickupsUpdater) => set((state) => ({
        pickups: typeof pickupsUpdater === 'function' ? pickupsUpdater(state.pickups) : pickupsUpdater
    })),

    setGoods: (goods) => set({ goods }),
    setSelectedVehicle: (vehicle) => set({ selectedVehicle: vehicle }),
    setClusterId: (clusterId) => set({ clusterId }),
    setClusterInfo: (info) => set({
        clusterId: info.clusterId,
        clusterName: info.clusterName,
        zoneName: info.zoneName,
        cityName: info.cityName,
        stateName: info.stateName,
    }),
    setSelectedGoodsType: (id, name) => set({ selectedGoodsTypeId: id, selectedGoodsTypeName: name }),
    setGoodsDetails: (weight, packages, worth) => set({ goodsWeight: weight, goodsPackages: packages, goodsWorth: worth }),
    setSelectedCategoryId: (id, name = null) => set({ selectedCategoryId: id, selectedCategoryName: name }),
    setDistanceKm: (km) => set({ distanceKm: km }),
    setLastBooking: (id, code) => set({ lastBookingId: id, lastBookingCode: code }),
    setPaymentMethod: (method) => set({ paymentMethod: method }),
    setCouponCode: (code) => set({ couponCode: code }),
    setGstInfo: (info) => set({ gstInfo: info }),
    toggleAddOn: (id) => set((state) => ({
        selectedAddOns: state.selectedAddOns.includes(id)
            ? state.selectedAddOns.filter(aid => aid !== id)
            : [...state.selectedAddOns, id]
    })),
    setIsSharedRoute: (isShared) => set({ isSharedRoute: isShared }),
    resetBooking: () => set({
        drops: [{ id: 'd1', location: null, details: null }],
        pickups: [{ id: 'p1', location: null, details: null }],
        goods: [],
        selectedVehicle: null,
        clusterId: null,
        clusterName: null,
        zoneName: null,
        cityName: null,
        stateName: null,
        selectedGoodsTypeId: null,
        selectedGoodsTypeName: null,
        goodsWeight: '',
        goodsPackages: '',
        goodsWorth: '',
        selectedCategoryId: null,
        distanceKm: null,
        lastBookingId: null,
        lastBookingCode: null,
        paymentMethod: 'Cash',
        couponCode: null,
        gstInfo: null,
        selectedAddOns: [],
        isSharedRoute: false,
    }),

    setShowAddressSheet: (show) => set({ showAddressSheet: show }),
    setAddressSheetType: (type) => set({ addressSheetType: type }),
    setActiveAddressId: (id) => set({ activeAddressId: id }),
    setShowGoodsSheet: (show) => set({ showGoodsSheet: show }),
    setShowVehicleSheet: (show) => set({ showVehicleSheet: show }),

    addDrop: () => set((state) => ({
        drops: [...state.drops, { id: `d${Date.now()}`, location: null, details: null }]
    })),

    addPickup: () => set((state) => ({
        pickups: [...state.pickups, { id: `p${Date.now()}`, location: null, details: null }]
    })),

    removeDrop: (id) => set((state) => ({
        drops: state.drops.length > 1 ? state.drops.filter(d => d.id !== id) : state.drops
    })),
    removePickup: (id) => set((state) => ({
        pickups: state.pickups.length > 1 ? state.pickups.filter(p => p.id !== id) : state.pickups
    })),

    getActiveLocation: () => {
        const { addressSheetType, activeAddressId, drops, pickups } = get();
        if (addressSheetType === 'drop') {
            return drops.find(d => d.id === activeAddressId)?.location;
        }
        return pickups.find(p => p.id === activeAddressId)?.location;
    }
}));
