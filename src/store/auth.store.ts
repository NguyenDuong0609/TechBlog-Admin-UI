import { create } from "zustand";
import type { ProjectId } from "@/modules/project-modules";
import type { User } from "@/types/api";

interface AuthState {
    user: User | null;
    projectId: ProjectId | null;
    modules: string[];
    home: string | null;
    isAuthenticated: boolean;
    hasHydrated: boolean;
    setHasHydrated: (state: boolean) => void;
    setAuth: (
        user: User,
        projectId: ProjectId,
        modules?: string[],
        home?: string | null,
    ) => void;
    setModules: (modules: string[], home?: string | null) => void;
    setUser: (user: User | null) => void;
    logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    projectId: null,
    modules: [],
    home: null,
    isAuthenticated: false,
    hasHydrated: true,
    setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    setAuth: (user, projectId, modules = [], home = null) =>
        set({ user, projectId, modules, home, isAuthenticated: true }),
    setModules: (modules, home = null) => set({ modules, home }),
    setUser: (user) =>
        set((state) => ({
            user:
                user && !Array.isArray(user.permissions) && state.user?.permissions
                    ? { ...user, permissions: state.user.permissions }
                    : user,
            isAuthenticated: Boolean(user),
        })),
    logout: () =>
        set({
            user: null,
            projectId: null,
            modules: [],
            home: null,
            isAuthenticated: false,
        }),
}));
