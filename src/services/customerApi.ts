import { apiRequest } from './apiService';

export interface Profile {
    fullName: string;
    email?: string;
}

export interface SavedAddress {
    id: string;
    label: string;
    addressLine: string;
    latitude: number;
    longitude: number;
    isDefault: boolean;
}

export interface AvailableServicesResponse {
    clusterId: string;
    clusterName: string;
    zoneName: string;
    cityName: string;
    stateName: string;
    availableServices?: any[];
}

export const customerApi = {
    createProfile: (profile: Profile) =>
        apiRequest<any>('/customer/profile/create', {
            method: 'POST',
            body: profile
        }),

    getProfile: () =>
        apiRequest<Profile>('/customer/profile/me', {
            method: 'GET'
        }),

    updateProfile: (profile: Profile) =>
        apiRequest<any>('/customer/profile/update', {
            method: 'PUT',
            body: profile
        }),

    getSavedAddresses: () =>
        apiRequest<SavedAddress[]>('/customer/addresses/list', {
            method: 'GET'
        }),

    addAddress: (address: Omit<SavedAddress, 'id'>) =>
        apiRequest<SavedAddress>('/customer/addresses/add', {
            method: 'POST',
            body: address
        }),

    updateAddress: (id: string, address: Partial<Omit<SavedAddress, 'id'>>) =>
        apiRequest<SavedAddress>(`/customer/addresses/${id}/update`, {
            method: 'PUT',
            body: address
        }),

    deleteAddress: (id: string) =>
        apiRequest<null>(`/customer/addresses/${id}/delete`, {
            method: 'DELETE'
        }),

    setDefaultAddress: (id: string) =>
        apiRequest<null>(`/customer/addresses/${id}/set-default`, {
            method: 'PATCH'
        }),

    getAvailableServices: (latitude: number, longitude: number) =>
        apiRequest<AvailableServicesResponse>('/customer/services/available', {
            method: 'POST',
            body: { latitude, longitude }
        }),
};
