import { apiRequest } from './apiService';

export interface ApiResponse<T> {
    success: boolean;
    statusCode: number;
    message: string;
    data: T;
}

export interface LoginResponse {
    accessToken: string;
    refreshToken: string;
}

/**
 * Auth API Service
 */
export const authApi = {
    /**
     * Sends OTP to the provided phone number
     */
    sendOtp: (phone: string) => 
        apiRequest<ApiResponse<string>>('/auth/customer/send-otp', {
            method: 'POST',
            body: { PhoneNumber: phone }
        }),
    
    /**
     * Verifies the OTP for the provided phone number
     */
    verifyOtp: (phone: string, otp: string) =>
        apiRequest<LoginResponse>('/auth/verify-otp', {
            method: 'POST',
            body: { 
                PhoneNumber: phone, 
                Otp: otp 
            }
        }),

    /**
     * Logs out the user and invalidates the session
     */
    logout: () => 
        apiRequest<ApiResponse<null>>('/auth/logout', {
            method: 'POST'
        }),
};
