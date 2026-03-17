export type LocationInfo = {
    name: string;
    address: string;
    lat: number;
    lng: number;
} | null;

export type AddressInfo = {
    house: string;
    name: string;
    mobile: string;
    saveAs: string;
} | null;

export type LocationEntry = {
    id: string;
    location: LocationInfo;
    details: AddressInfo;
};

export type LocationSheetType = 'pickup' | 'drop';
