import { useAuthStore } from '../store/useAuthStore';
import { GATEWAY_BASE_URL } from '../constants/apiConfig';

interface RequestOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    body?: any;
    headers?: Record<string, string>;
    silent?: boolean; // If true, suppress console.error for expected failures
}

/** Flag to prevent multiple simultaneous refresh attempts */
let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

/**
 * Attempts to refresh the access token using the stored refresh token.
 * Returns the new access token, or null if refresh failed.
 */
async function attemptTokenRefresh(): Promise<string | null> {
    const { refreshToken, setAuth, logout } = useAuthStore.getState();
    if (!refreshToken) {
        logout();
        return null;
    }

    try {
        console.log('[API Service] Attempting token refresh...');
        const url = `${GATEWAY_BASE_URL}/auth/refresh`;
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify({ refreshToken }),
        });

        const text = await response.text();
        let data: any = {};
        try {
            data = text ? JSON.parse(text) : {};
        } catch {
            data = {};
        }

        if (response.ok && data.data) {
            const tokens = data.data;
            setAuth(tokens.accessToken, tokens.refreshToken);
            console.log('[API Service] Token refreshed successfully');
            return tokens.accessToken;
        }

        // Refresh failed — log out
        console.error('[API Service] Token refresh failed, logging out');
        logout();
        return null;
    } catch (error) {
        console.error('[API Service] Token refresh error:', error);
        useAuthStore.getState().logout();
        return null;
    }
}

/**
 * Gets a fresh token, de-duplicating concurrent refresh requests.
 */
async function getRefreshedToken(): Promise<string | null> {
    if (isRefreshing && refreshPromise) {
        return refreshPromise;
    }
    isRefreshing = true;
    refreshPromise = attemptTokenRefresh().finally(() => {
        isRefreshing = false;
        refreshPromise = null;
    });
    return refreshPromise;
}

/**
 * Generic API request wrapper using fetch
 */
export async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, headers = {} } = options;
    
    // Get token from auth store
    const token = useAuthStore.getState().token;

    // Ensure endpoint starts with / if not a full URL
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = endpoint.startsWith('http') ? endpoint : `${GATEWAY_BASE_URL}${cleanEndpoint}`;

    const buildConfig = (authToken: string | null): RequestInit => ({
        method,
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {}),
            ...headers,
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
    });

    try {
        console.log(`[API Service] ${method} ${url}`, body ? JSON.stringify(body) : '');
        let response = await fetch(url, buildConfig(token));
        
        // Auto-refresh on 401
        if (response.status === 401 && token) {
            console.log('[API Service] Got 401, attempting token refresh...');
            const newToken = await getRefreshedToken();
            if (newToken) {
                // Retry the original request with the new token
                response = await fetch(url, buildConfig(newToken));
            } else {
                // Refresh failed, throw auth error
                throw new Error('Session expired. Please log in again.');
            }
        }

        // Read response text first to handle empty bodies safely
        const text = await response.text();
        let data: any = {};
        
        try {
            data = text ? JSON.parse(text) : {};
        } catch (e) {
            console.warn('[API Service] Response was not JSON:', text);
            data = { message: text };
        }
        
        if (!response.ok || data.success === false) {
            if (!options.silent) {
                console.error(`[API Service] Response Error:`, data);
            }
            
            // Extract the first validation error if they exist for a cleaner UI
            let errorMessage = data.message || `Request failed with status ${response.status}`;
            if (data.errors) {
                const errorValues = Object.values(data.errors);
                if (errorValues.length > 0 && Array.isArray(errorValues[0]) && errorValues[0].length > 0) {
                    errorMessage = errorValues[0][0] as string;
                }
            }
            
            throw new Error(errorMessage);
        }
        
        // Return inner data if wrapped in the standard envelope
        if (data && typeof data === 'object' && 'success' in data && 'data' in data) {
            return data.data;
        }
        
        return data;
    } catch (error: any) {
        console.error(`[API Service] Error on ${method} ${url}:`, error.message);
        throw error;
    }
}
