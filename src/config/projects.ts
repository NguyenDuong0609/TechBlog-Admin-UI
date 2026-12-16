import "server-only";
import {
  getDefaultProjectModules,
  getEligibleProjectModules,
  getModulePermission,
  getModuleFromPath as getModuleKeyFromPath,
} from "@/config/modules.meta";

export type ProjectId = "techblog" | "furniture";

export interface ProjectDefinition {
  id: ProjectId;
  name: string;
  home: string;
  modules: readonly string[];
  apiPrefix: string;
}

export interface ProjectConfig extends ProjectDefinition {
  apiUrl: string;
}

export const PROJECTS = {
  techblog: {
    id: "techblog",
    name: "TechBlog",
    home: "/admin/dashboard",
    modules: getDefaultProjectModules("techblog"),
    apiPrefix: "/api/v1",
  },
  furniture: {
    id: "furniture",
    name: "Furniture",
    home: "/admin/dashboard",
    modules: getDefaultProjectModules("furniture"),
    apiPrefix: "/api/v1",
  },
} satisfies Record<ProjectId, ProjectDefinition>;

export const PROJECT_LIST = Object.values(PROJECTS).map(
  ({ id, name, home }) => ({ id, name, home }),
);
export const DEFAULT_PROJECT_ID: ProjectId = "techblog";

export function isProjectId(value: unknown): value is ProjectId {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(PROJECTS, value)
  );
}

export function getProject(id: unknown): ProjectConfig {
  if (!isProjectId(id)) {
    throw new Error(`Unknown project: ${String(id)}`);
  }

  return {
    ...PROJECTS[id],
    apiUrl: getProjectApiUrl(id),
  };
}

export function getProjectApiUrl(projectId: ProjectId): string {
  if (projectId === "techblog") {
    return (
      process.env.TECHBLOG_API_URL ||
      process.env.API_INTERNAL_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:3000"
    );
  }
  return process.env.FURNITURE_API_URL || "http://localhost:3000";
}

export function getProjectHome(
  projectId: ProjectId,
  modules: readonly string[],
): string | null {
  const projectHomeModule = getModuleKeyFromPath(PROJECTS[projectId].home);
  if (projectHomeModule && modules.includes(projectHomeModule)) {
    return PROJECTS[projectId].home;
  }
  const firstModule = modules[0];
  return firstModule ? `/admin/${firstModule}` : null;
}

export function getModuleFromPath(pathname: string): string | null {
  return getModuleKeyFromPath(pathname);
}

export function getAdminModulePermissions(projectId: ProjectId): string[] {
  return getEligibleProjectModules(projectId).flatMap((key) => {
    const permission = getModulePermission(key);
    return permission ? [permission] : [];
  });
}

export const PROJECT_AUTH_ADAPTERS = {
  techblog: {
    loginPath: "/auth/sign-in",
    signUpPath: "/auth/sign-up",
    refreshPath: "/auth/refresh",
    logoutPath: "/auth/logout",
    currentUserPath: "/users/me",
    passwordResetRequestPath: "/auth/password-reset/request",
    passwordResetConfirmPath: "/auth/password-reset/confirm",
    mapLoginResponse: mapTechBlogTokens,
    mapRefreshResponse: mapTechBlogTokens,
    mapUserResponse: mapTechBlogUser,
  },
  furniture: {
    loginPath: "/auth/login",
    signUpPath: "/auth/register",
    refreshPath: "/auth/refresh-token",
    logoutPath: "/auth/logout",
    currentUserPath: "/auth/profile",
    passwordResetRequestPath: "/auth/forgot-password",
    passwordResetConfirmPath: "/auth/reset-password",
    mapLoginResponse: mapFurnitureTokens,
    mapRefreshResponse: mapFurnitureTokens,
    mapUserResponse: mapFurnitureUser,
  },
} satisfies Record<ProjectId, ProjectAuthAdapter>;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface ProjectUser {
  id: string;
  email: string;
  role: unknown;
  permissions: string[];
  [key: string]: unknown;
}

interface ProjectAuthAdapter {
  loginPath: string;
  signUpPath: string;
  refreshPath: string;
  logoutPath: string;
  currentUserPath: string;
  passwordResetRequestPath: string;
  passwordResetConfirmPath: string;
  mapLoginResponse(payload: unknown): AuthTokens | null;
  mapRefreshResponse(payload: unknown): AuthTokens | null;
  mapUserResponse(payload: unknown): ProjectUser | null;
}

function unwrapResponse(payload: unknown): unknown {
  if (!isRecord(payload)) return payload;
  return "data" in payload ? payload.data : payload;
}

function mapTechBlogTokens(payload: unknown): AuthTokens | null {
  const data = unwrapResponse(payload);
  if (!isRecord(data)) return null;
  const accessToken = data.access_token;
  const refreshToken = data.refresh_token;

  return typeof accessToken === "string" && typeof refreshToken === "string"
    ? { accessToken, refreshToken }
    : null;
}

function mapFurnitureTokens(payload: unknown): AuthTokens | null {
  const data = unwrapResponse(payload);
  if (!isRecord(data)) return null;
  const accessToken = data.accessToken ?? data.access_token;
  const refreshToken = data.refreshToken ?? data.refresh_token;

  return typeof accessToken === "string" && typeof refreshToken === "string"
    ? { accessToken, refreshToken }
    : null;
}

function mapTechBlogUser(payload: unknown): ProjectUser | null {
  const data = unwrapResponse(payload);
  if (
    !isRecord(data) ||
    typeof data.id !== "string" ||
    typeof data.email !== "string"
  ) {
    return null;
  }

  return mapUserWithAdminModules(
    "techblog",
    data,
    data.id,
    data.email,
    data.role,
    getPermissions(data),
  );
}

function mapFurnitureUser(payload: unknown): ProjectUser | null {
  const data = unwrapResponse(payload);
  const id = isRecord(data) ? normalizeUserId(data.id) : null;
  if (
    !isRecord(data) ||
    !id ||
    typeof data.email !== "string"
  ) {
    return null;
  }

  return mapUserWithAdminModules(
    "furniture",
    data,
    id,
    data.email,
    data.role ?? getRoleFromRoles(data.roles),
    getPermissions(data),
  );
}

function normalizeUserId(value: unknown): string | null {
  if (typeof value === "string" && value.length > 0) return value;
  return typeof value === "number" && Number.isSafeInteger(value)
    ? String(value)
    : null;
}

function getRoleFromRoles(roles: unknown): unknown {
  if (!Array.isArray(roles)) return null;
  return roles.find((role) => roleName(role) === "admin") ?? roles[0] ?? null;
}

function mapUserWithAdminModules(
  projectId: ProjectId,
  data: Record<string, unknown>,
  id: string,
  email: string,
  role: unknown,
  permissions: string[],
): ProjectUser {
  const resolvedPermissions =
    roleName(role) === "admin"
      ? Array.from(
          new Set([...permissions, ...getAdminModulePermissions(projectId)]),
        )
      : permissions;
  return {
    ...data,
    id,
    email,
    role,
    permissions: resolvedPermissions,
  };
}

function getPermissions(data: Record<string, unknown>): string[] {
  const raw = data.permissions;
  if (Array.isArray(raw)) {
    const permissions = raw.flatMap(readPermissionCode);
    if (permissions.length > 0) return permissions;
  }

  if (isRecord(data.role) && Array.isArray(data.role.permissions)) {
    return data.role.permissions.flatMap(readPermissionCode);
  }

  return [];
}

function readPermissionCode(permission: unknown): string[] {
  if (typeof permission === "string") return [permission];
  return isRecord(permission) && typeof permission.code === "string"
    ? [permission.code]
    : [];
}

function roleName(role: unknown): string {
  if (typeof role === "string") return role.toLowerCase();
  if (isRecord(role)) {
    const name =
      typeof role.name === "string"
        ? role.name
        : typeof role.role === "string"
          ? role.role
          : "";
    return name.toLowerCase();
  }
  return "";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
