import { apiRequest } from './apiService';
import { useAuthStore } from '../store/useAuthStore';

export interface ApiResponse<T> {
    success: boolean;
    statusCode: number;
    message: string;
    data: T;
}

export interface LoginResponse {
    accessToken: string;
    refreshToken: string;
    accessTokenExpiresAt?: string;
    userId?: string;
    phoneNumber?: string;
    role?: string;
}

/**
 * Auth API Service
 */
export const authApi = {
    /**
     * Sends OTP to the provided phone number
     */
    sendOtp: (phone: string) => 
        apiRequest<{ message: string; expiresAt: string }>('/auth/send-otp', {
            method: 'POST',
            body: { phoneNumber: phone }
        }),
    
    /**
     * Verifies the OTP for the provided phone number
     */
    verifyOtp: (phone: string, otp: string) =>
        apiRequest<LoginResponse>('/auth/verify-otp', {
            method: 'POST',
            body: { 
                phoneNumber: phone, 
                otpCode: otp 
            }
        }),

    /**
     * Refreshes an expired access token using the refresh token
     */
    refresh: (refreshToken: string) =>
        apiRequest<LoginResponse>('/auth/refresh', {
            method: 'POST',
            body: { refreshToken }
        }),

    /**
     * Gets the current user info from the JWT
     */
    me: () =>
        apiRequest<{ userId: string; phoneNumber: string; role: string }>('/auth/me', {
            method: 'GET'
        }),

    /**
     * Logs out the user and invalidates the session
     */
    logout: () => 
        apiRequest<null>('/Auth/logout', {
            method: 'POST',
            body: { refreshToken: useAuthStore.getState().refreshToken }
        }),
};
