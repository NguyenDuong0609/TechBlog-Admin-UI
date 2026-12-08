import "server-only";
import { createHash } from "node:crypto";
import {
  getProject,
  PROJECT_AUTH_ADAPTERS,
  type AuthTokens,
  type ProjectConfig,
  type ProjectUser,
} from "@/config/projects";
import type { AdminSession } from "@/lib/session";

type Fetcher = typeof fetch;

const refreshInFlight = new Map<string, Promise<AuthTokens | null>>();

export async function refreshProjectSession(
  session: AdminSession,
  fetcher: Fetcher = fetch,
): Promise<AdminSession | null> {
  const key = createHash("sha256")
    .update(`${session.projectId}:${session.refreshToken}`)
    .digest("hex");
  const existing = refreshInFlight.get(key);
  if (existing) {
    const tokens = await existing;
    return tokens ? { ...session, ...tokens } : null;
  }

  const refresh = requestRefresh(session, fetcher);
  refreshInFlight.set(key, refresh);
  try {
    const tokens = await refresh;
    return tokens ? { ...session, ...tokens } : null;
  } finally {
    if (refreshInFlight.get(key) === refresh) refreshInFlight.delete(key);
  }
}

export async function fetchProjectUser(
  session: AdminSession,
  fetcher: Fetcher = fetch,
): Promise<{ user: ProjectUser | null; session: AdminSession | null }> {
  const project = getProject(session.projectId);
  const adapter = PROJECT_AUTH_ADAPTERS[session.projectId];
  let activeSession = session;
  let response = await requestCurrentUser(
    project,
    adapter.currentUserPath,
    activeSession.accessToken,
    fetcher,
  );

  if (response.status === 401) {
    const refreshed = await refreshProjectSession(session, fetcher);
    if (!refreshed) return { user: null, session: null };
    activeSession = refreshed;
    response = await requestCurrentUser(
      project,
      adapter.currentUserPath,
      activeSession.accessToken,
      fetcher,
    );
  }

  if (!response.ok) {
    return {
      user: null,
      session: response.status === 401 ? null : activeSession,
    };
  }

  const payload = await parseJson(response);
  return {
    user: adapter.mapUserResponse(payload),
    session: activeSession,
  };
}

async function requestRefresh(
  session: AdminSession,
  fetcher: Fetcher,
): Promise<AuthTokens | null> {
  const project = getProject(session.projectId);
  const adapter = PROJECT_AUTH_ADAPTERS[session.projectId];
  const isFurniture = session.projectId === "furniture";
  let response: Response;
  try {
    response = await fetcher(
      joinProjectApiUrl(project, adapter.refreshPath),
      {
        method: "POST",
        headers: isFurniture
          ? { "Content-Type": "application/json" }
          : { Authorization: `Bearer ${session.refreshToken}` },
        ...(isFurniture
          ? { body: JSON.stringify({ refreshToken: session.refreshToken }) }
          : {}),
        cache: "no-store",
        redirect: "manual",
      },
    );
  } catch {
    return null;
  }

  if (!response.ok) return null;
  const payload = await parseJson(response);
  return adapter.mapRefreshResponse(payload);
}

async function requestCurrentUser(
  project: ProjectConfig,
  path: string,
  accessToken: string,
  fetcher: Fetcher,
): Promise<Response> {
  return fetcher(joinProjectApiUrl(project, path), {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
    redirect: "manual",
  });
}

async function parseJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export function joinUrl(apiUrl: string, path: string): string {
  return `${apiUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

export function joinProjectApiUrl(
  project: Pick<ProjectConfig, "apiPrefix" | "apiUrl">,
  path: string,
): string {
  const relativePath = [project.apiPrefix, path]
    .map((segment) => segment.replace(/^\/+|\/+$/g, ""))
    .filter(Boolean)
    .join("/");
  return joinUrl(project.apiUrl, relativePath);
}
