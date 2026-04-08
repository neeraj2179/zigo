import { create } from 'zustand';
import { LocationEntry, LocationSheetType } from '../types/booking';

interface BookingState {
    drops: LocationEntry[];
    pickups: LocationEntry[];
    goods: any[];
    selectedVehicle: any | null;
    showAddressSheet: boolean;
    addressSheetType: LocationSheetType;
    activeAddressId: string;
    showGoodsSheet: boolean;
    showVehicleSheet: boolean;

    // Actions
    setDrops: (drops: LocationEntry[] | ((prev: LocationEntry[]) => LocationEntry[])) => void;
    setPickups: (pickups: LocationEntry[] | ((prev: LocationEntry[]) => LocationEntry[])) => void;
    setGoods: (goods: any[]) => void;
    setSelectedVehicle: (vehicle: any) => void;

    setShowAddressSheet: (show: boolean) => void;
    setAddressSheetType: (type: LocationSheetType) => void;
    setActiveAddressId: (id: string) => void;
    setShowGoodsSheet: (show: boolean) => void;
    setShowVehicleSheet: (show: boolean) => void;

    addDrop: () => void;
    addPickup: () => void;
    removeDrop: (id: string) => void;

    // Computed-like helper
    getActiveLocation: () => LocationEntry['location'] | undefined;
}

export const useBookingStore = create<BookingState>((set, get) => ({
    drops: [{ id: 'd1', location: null, details: null }],
    pickups: [{ id: 'p1', location: null, details: null }],
    goods: [],
    selectedVehicle: null,

    showAddressSheet: false,
    addressSheetType: 'drop',
    activeAddressId: 'd1',
    showGoodsSheet: false,
    showVehicleSheet: false,

    setDrops: (dropsUpdater) => set((state) => ({
        drops: typeof dropsUpdater === 'function' ? dropsUpdater(state.drops) : dropsUpdater
    })),

    setPickups: (pickupsUpdater) => set((state) => ({
        pickups: typeof pickupsUpdater === 'function' ? pickupsUpdater(state.pickups) : pickupsUpdater
    })),

    setGoods: (goods) => set({ goods }),
    setSelectedVehicle: (vehicle) => set({ selectedVehicle: vehicle }),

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

    getActiveLocation: () => {
        const { addressSheetType, activeAddressId, drops, pickups } = get();
        if (addressSheetType === 'drop') {
            return drops.find(d => d.id === activeAddressId)?.location;
        }
        return pickups.find(p => p.id === activeAddressId)?.location;
    }
}));
