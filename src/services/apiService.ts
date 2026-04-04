import { useAuthStore } from '../store/useAuthStore';
import { AUTH_BASE_URL } from '../constants/apiConfig';

interface RequestOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: any;
    headers?: Record<string, string>;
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
    const url = endpoint.startsWith('http') ? endpoint : `${AUTH_BASE_URL}${cleanEndpoint}`;

    const config: RequestInit = {
        method,
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            ...headers,
        },
    };

    if (body) {
        config.body = JSON.stringify(body);
    }

    try {
        console.log(`[API Service] ${method} ${url}`, body ? JSON.stringify(body) : '');
        const response = await fetch(url, config);
        
        // Read response text first to handle empty bodies safely
        const text = await response.text();
        let data: any = {};
        
        try {
            data = text ? JSON.parse(text) : {};
        } catch (e) {
            console.warn('[API Service] Response was not JSON:', text);
            data = { message: text };
        }
        
        if (!response.ok) {
            console.error(`[API Service] Response Error:`, data);
            
            // Extract the first validation error if they exist for a cle
            // aner UI
            let errorMessage = data.message || `Request failed with status ${response.status}`;
            if (data.errors) {
                const errorValues = Object.values(data.errors);
                if (errorValues.length > 0 && Array.isArray(errorValues[0]) && errorValues[0].length > 0) {
                    errorMessage = errorValues[0][0];
                }
            }
            
            throw new Error(errorMessage);
        }
        
        return data;
    } catch (error: any) {
        console.error(`[API Service] Error on ${method} ${url}:`, error.message);
        throw error;
    }
}
