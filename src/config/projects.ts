import "server-only";
import { PROJECT_MODULES, type ProjectId } from "@/modules/project-modules";
export type { ProjectId } from "@/modules/project-modules";

export interface ProjectConfig {
  id: ProjectId;
  name: string;
  apiUrl: string;
  modules: readonly string[];
}

export const PROJECTS = {
  techblog: {
    id: "techblog",
    name: "TechBlog",
    apiUrl: process.env.TECHBLOG_API_URL || "http://localhost:3000",
    modules: PROJECT_MODULES.techblog,
  },
  furniture: {
    id: "furniture",
    name: "Furniture",
    apiUrl: process.env.FURNITURE_API_URL || "http://localhost:3002",
    modules: PROJECT_MODULES.furniture,
  },
} satisfies Record<ProjectId, ProjectConfig>;

export function isProjectId(value: unknown): value is ProjectId {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(PROJECTS, value)
  );
}

export function getProject(id: unknown): (typeof PROJECTS)[ProjectId] {
  if (!isProjectId(id)) {
    throw new Error(`Unknown project: ${String(id)}`);
  }

  return PROJECTS[id];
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
    refreshPath: "/auth/refresh",
    logoutPath: "/auth/logout",
    currentUserPath: "/auth/me",
    passwordResetRequestPath: "/auth/password-reset/request",
    passwordResetConfirmPath: "/auth/password-reset/confirm",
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

  const permissions = getPermissions(data);
  const role = data.role;
  if (roleName(role) === "admin") {
    const adminModulePermissions = [
      "dashboard:read",
      "posts:read",
      "categories:read",
      "users:read",
      "notifications:read",
    ];
    return {
      ...data,
      id: data.id,
      email: data.email,
      role,
      permissions: Array.from(
        new Set([...permissions, ...adminModulePermissions]),
      ),
    };
  }

  return { ...data, id: data.id, email: data.email, role, permissions };
}

function mapFurnitureUser(payload: unknown): ProjectUser | null {
  const data = unwrapResponse(payload);
  if (
    !isRecord(data) ||
    typeof data.id !== "string" ||
    typeof data.email !== "string"
  ) {
    return null;
  }

  return {
    ...data,
    id: data.id,
    email: data.email,
    role: data.role,
    permissions: getPermissions(data),
  };
}

function getPermissions(data: Record<string, unknown>): string[] {
  const raw = data.permissions;
  if (Array.isArray(raw)) {
    return raw.filter(
      (permission): permission is string => typeof permission === "string",
    );
  }

  if (isRecord(data.role) && Array.isArray(data.role.permissions)) {
    return data.role.permissions.flatMap((permission) => {
      if (typeof permission === "string") return [permission];
      if (isRecord(permission) && typeof permission.code === "string") {
        return [permission.code];
      }
      return [];
    });
  }

  return [];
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
