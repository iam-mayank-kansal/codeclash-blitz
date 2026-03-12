import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types';

interface AuthState {
  user:    User | null;
  token:   string | null;
  setAuth: (user: User, token: string) => void;
  logout:  () => void;
  isAuthed: boolean;
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user:    null,
      token:   null,
      isAuthed: false,
      hasHydrated: false,

      setHasHydrated(value) {
        set({ hasHydrated: value });
      },

      setAuth(user, token) {
        set({ user, token, isAuthed: true });
      },

      logout() {
        set({ user: null, token: null, isAuthed: false });
      },
    }),
    {
      name: 'codeclash-auth',
      partialize: (s) => ({ user: s.user, token: s.token, isAuthed: s.isAuthed }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
