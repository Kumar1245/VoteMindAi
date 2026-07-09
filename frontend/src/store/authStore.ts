import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { LoginResponse } from '@/types';

interface AuthState {
  user: LoginResponse['user'] | null;
  accessToken: string | null;
  setSession: (session: LoginResponse) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      setSession: ({ user, accessToken }) => {
        window.localStorage.setItem('votemind.accessToken', accessToken);
        set({ user, accessToken });
      },
      clearSession: () => {
        window.localStorage.removeItem('votemind.accessToken');
        set({ user: null, accessToken: null });
      },
    }),
    {
      name: 'votemind.session',
      partialize: (state) => ({ user: state.user, accessToken: state.accessToken }),
    },
  ),
);
