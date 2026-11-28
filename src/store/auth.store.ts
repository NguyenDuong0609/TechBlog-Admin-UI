import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/types/api";
import { clearTokens, setTokens } from "@/lib/api/http";

interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    hasHydrated: boolean;
    setHasHydrated: (state: boolean) => void;
    setAuth: (user: User, accessToken: string, refreshToken?: string) => void;
    setUser: (user: User | null) => void;
    logout: () => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            isAuthenticated: false,
            hasHydrated: false,
            setHasHydrated: (state) => set({ hasHydrated: state }),
            setAuth: (user, accessToken, refreshToken) => {
                setTokens(accessToken, refreshToken);
                set({ user, isAuthenticated: true });
            },
            setUser: (user) => set({ user, isAuthenticated: !!user }),
            logout: () => {
                clearTokens();
                set({ user: null, isAuthenticated: false });
            },
        }),
        {
            name: "techblog-auth-storage",
            partialize: (state) => ({
                user: state.user,
                isAuthenticated: state.isAuthenticated,
            }),
            onRehydrateStorage: () => (state) => {
                state?.setHasHydrated(true);
            },
        }
    )
);
