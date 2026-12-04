import { create } from "zustand";
import type { ProjectId } from "@/modules/project-modules";
import type { User } from "@/types/api";

interface AuthState {
    user: User | null;
    projectId: ProjectId | null;
    isAuthenticated: boolean;
    hasHydrated: boolean;
    setHasHydrated: (state: boolean) => void;
    setAuth: (user: User, projectId: ProjectId) => void;
    setUser: (user: User | null) => void;
    logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    projectId: null,
    isAuthenticated: false,
    hasHydrated: true,
    setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    setAuth: (user, projectId) => set({ user, projectId, isAuthenticated: true }),
    setUser: (user) => set({ user, isAuthenticated: Boolean(user) }),
    logout: () =>
        set({
            user: null,
            projectId: null,
            isAuthenticated: false,
        }),
}));
