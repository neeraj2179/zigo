import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '../i18n/i18n';

export type Language = 'en' | 'hi';

interface LanguageState {
  currentLanguage: Language;
  setLanguage: (lang: Language) => void;
  isLanguageSelected: boolean;
  initializeLanguage: () => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set, get) => ({
      currentLanguage: 'en',
      isLanguageSelected: false,
      setLanguage: async (lang) => {
        try {
          console.log('Changing language to:', lang);
          await i18n.changeLanguage(lang);
          set({ currentLanguage: lang, isLanguageSelected: true });
          console.log('Language changed successfully');
        } catch (error) {
          console.error('Error changing language:', error);
        }
      },
      initializeLanguage: () => {
        const { currentLanguage } = get();
        console.log('Initializing language:', currentLanguage);
        i18n.changeLanguage(currentLanguage);
      }
    }),
    {
      name: 'language-storage',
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
