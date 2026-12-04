"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { authApi } from "@/lib/api/auth.api";
import {
  projectSessionApi,
  type ProjectSessionState,
} from "@/lib/api/project-session.api";
import type { ProjectId } from "@/config/projects";
import { canAccessModule, getModuleForPath } from "@/modules/registry";
import { useQueryClient } from "@tanstack/react-query";

const MODULE_REVALIDATION_INTERVAL_MS = 30_000;

export function AuthGuard({
  children,
  projectId,
}: {
  children: React.ReactNode;
  projectId: ProjectId;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    user,
    modules,
    hasHydrated,
    setAuth,
    setModules,
    logout,
  } = useAuthStore();
  const queryClient = useQueryClient();
  const [verifiedProjectId, setVerifiedProjectId] =
    useState<ProjectId | null>(null);
  const checking = !hasHydrated || verifiedProjectId !== projectId;
  const lastModuleCheckAt = useRef(0);

  const validateSession = useCallback(async () => {
    const [userResult, projectSession] = await Promise.all([
      authApi.getMe(),
      projectSessionApi.current(),
    ]);
    if (!projectSession || projectSession.projectId !== projectId) {
      throw new Error("The active project session is invalid");
    }

    if (useAuthStore.getState().projectId !== projectId) {
      queryClient.clear();
    }
    setAuth(
      userResult.data,
      projectId,
      projectSession.modules,
      projectSession.home,
    );
    lastModuleCheckAt.current = Date.now();
    return projectSession;
  }, [projectId, queryClient, setAuth]);

  useEffect(() => {
    if (!hasHydrated) return;
    let cancelled = false;

    validateSession()
      .then(() => {
        if (!cancelled) setVerifiedProjectId(projectId);
      })
      .catch(() => {
        if (!cancelled) {
          setVerifiedProjectId(null);
          queryClient.clear();
          logout();
          router.replace("/auth/sign-in");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hasHydrated, logout, projectId, queryClient, router, validateSession]);

  useEffect(() => {
    if (checking || !user) return;

    const revalidateModules = async () => {
      if (
        Date.now() - lastModuleCheckAt.current <
        MODULE_REVALIDATION_INTERVAL_MS
      ) {
        return;
      }
      lastModuleCheckAt.current = Date.now();
      let projectSession: ProjectSessionState | null;
      try {
        projectSession = await projectSessionApi.current();
      } catch (error) {
        console.warn("Unable to refresh the project's module list", error);
        return;
      }
      if (!projectSession || projectSession.projectId !== projectId) {
        queryClient.clear();
        logout();
        router.replace("/auth/sign-in");
        return;
      }

      setModules(projectSession.modules, projectSession.home);
      const moduleKey = getModuleForPath(pathname);
      if (moduleKey && !projectSession.modules.includes(moduleKey)) {
        router.replace(projectSession.home ?? "/auth/sign-in");
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void revalidateModules();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [
    checking,
    logout,
    pathname,
    projectId,
    queryClient,
    router,
    setModules,
    user,
  ]);

  const moduleKey = getModuleForPath(pathname);
  const isPublicAdminRoute = pathname === "/admin/forbidden";
  const moduleEnabled = Boolean(moduleKey && modules.includes(moduleKey));
  const isAllowed =
    isPublicAdminRoute ||
    (!!user &&
      !!moduleKey &&
      canAccessModule(projectId, moduleKey, user.permissions, modules));

  useEffect(() => {
    if (checking || !pathname.startsWith("/admin") || isAllowed) return;
    if (moduleEnabled) {
      router.replace("/admin/forbidden");
      return;
    }
    router.replace(
      useAuthStore.getState().home ?? "/auth/sign-in",
    );
  }, [checking, isAllowed, moduleEnabled, pathname, router]);

  if (
    !hasHydrated ||
    checking ||
    (pathname.startsWith("/admin") && !isAllowed)
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
          <p className="text-sm font-medium text-slate-500">
            Verifying session...
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
