import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { apiClient } from './api-client';

interface AuthState {
  token: string | null;
  apiEndpoint: string | null;
  isAuthenticated: boolean;
  setToken: (token: string | null) => void;
  setApiEndpoint: (endpoint: string | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      apiEndpoint: null,
      isAuthenticated: false,
      setToken: (token) => {
        apiClient.setToken(token);
        set({ token, isAuthenticated: !!token });
      },
      setApiEndpoint: (endpoint) => {
        if (endpoint) {
          localStorage.setItem('fm_api_endpoint', endpoint);
          apiClient.setBaseURL(endpoint);
        }
        set({ apiEndpoint: endpoint });
      },
      logout: () => {
        apiClient.setToken(null);
        set({ token: null, isAuthenticated: false });
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => (typeof window !== 'undefined' ? localStorage : undefined) as any),
      onRehydrateStorage: () => (state) => {
        if (state?.token) {
          apiClient.setToken(state.token);
        }
        if (state?.apiEndpoint) {
          apiClient.setBaseURL(state.apiEndpoint);
        }
      },
    }
  )
);
