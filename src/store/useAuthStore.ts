import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  setAuth: (token: string, refreshToken: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      setAuth: (token, refreshToken) => set({ 
        token, 
        refreshToken, 
        isAuthenticated: true 
      }),
      logout: () => set({ 
        token: null, 
        refreshToken: null, 
        isAuthenticated: false 
      }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => {
        // Simple in-memory fallback if AsyncStorage fails
        const memoryStorage: Record<string, string> = {};
        
        const safeAsyncStorage = {
          getItem: async (name: string) => {
            try {
              return await AsyncStorage.getItem(name);
            } catch (e) {
              return memoryStorage[name] || null;
            }
          },
          setItem: async (name: string, value: string) => {
            try {
              await AsyncStorage.setItem(name, value);
            } catch (e) {
              memoryStorage[name] = value;
            }
          },
          removeItem: async (name: string) => {
            try {
              await AsyncStorage.removeItem(name);
            } catch (e) {
              delete memoryStorage[name];
            }
          },
        };
        return safeAsyncStorage;
      }),
    }
  )
);
