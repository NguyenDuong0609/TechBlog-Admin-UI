import "server-only";
import { getProject, type ProjectId } from "@/config/projects";
import type { ModuleKey } from "@/modules/project-modules";
import type { AdminSession } from "@/lib/session";
import { joinUrl, refreshProjectSession } from "@/lib/project-auth";

type Fetcher = typeof fetch;

export interface ProxyResult {
  response: Response;
  session?: AdminSession;
  clearSession?: boolean;
}

const API_MODULES: Readonly<
  Record<string, ModuleKey | readonly ModuleKey[]>
> = {
  posts: "posts",
  categories: "categories",
  users: ["users", "profile"],
  notifications: "notifications",
  dashboard: "dashboard",
  products: "products",
  orders: "orders",
  reports: "reports",
  customers: "customers",
  series: "series",
  tags: "tags",
  comments: "comments",
  "content-sources": "content-sources",
  "flash-cards-state": "flash-cards",
  topics: "topics",
  settings: ["settings", "system-settings"],
  "user-roles": "rbac",
  permissions: "rbac",
  audit: ["audit", "rbac"],
  media: "profile",
  health: "dashboard",
};

export async function handleApiProxy(
  request: Request,
  pathSegments: readonly string[],
  session: AdminSession | null,
  fetcher: Fetcher = fetch,
): Promise<ProxyResult> {
  if (!session) {
    return { response: jsonResponse({ message: "Unauthorized" }, 401) };
  }

  const project = getProject(session.projectId);
  if (!isProjectModuleAllowed(session.projectId, pathSegments)) {
    return { response: jsonResponse({ message: "Not found" }, 404) };
  }
  if (!pathSegments.length || pathSegments.some(isInvalidPathSegment)) {
    return { response: jsonResponse({ message: "Invalid API path" }, 400) };
  }

  const method = request.method.toUpperCase();
  const body =
    method === "GET" || method === "HEAD"
      ? undefined
      : await request.arrayBuffer();
  const upstreamUrl = buildUpstreamUrl(
    project.apiUrl,
    pathSegments,
    request.url,
  );
  const headers = buildUpstreamHeaders(request.headers, session.accessToken);

  let upstream: Response;
  try {
    upstream = await fetcher(upstreamUrl, {
      method,
      headers,
      ...(body ? { body } : {}),
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return {
      response: jsonResponse(
        { message: "Unable to reach the selected project's API" },
        502,
      ),
    };
  }

  if (upstream.status !== 401) {
    return { response: forwardResponse(upstream) };
  }

  const refreshedSession = await refreshProjectSession(session, fetcher);
  if (!refreshedSession) {
    return {
      response: jsonResponse({ message: "Unauthorized" }, 401),
      clearSession: true,
    };
  }

  let retried: Response;
  try {
    retried = await fetcher(upstreamUrl, {
      method,
      headers: buildUpstreamHeaders(
        request.headers,
        refreshedSession.accessToken,
      ),
      ...(body ? { body } : {}),
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return {
      response: jsonResponse(
        { message: "Unable to reach the selected project's API" },
        502,
      ),
      session: refreshedSession,
    };
  }

  if (retried.status === 401) {
    return {
      response: forwardResponse(retried),
      clearSession: true,
    };
  }

  return { response: forwardResponse(retried), session: refreshedSession };
}

export function isProjectModuleAllowed(
  projectId: ProjectId,
  pathSegments: readonly string[],
): boolean {
  const mappedModules = API_MODULES[pathSegments[0] || ""];
  const moduleKeys: readonly ModuleKey[] =
    typeof mappedModules === "string" ? [mappedModules] : mappedModules ?? [];
  const allowedModules: readonly string[] = getProject(projectId).modules;
  return moduleKeys.some((moduleKey) => allowedModules.includes(moduleKey));
}

function isInvalidPathSegment(segment: string): boolean {
  return (
    !segment || segment === "." || segment === ".." || segment.includes("\\")
  );
}

function buildUpstreamUrl(
  apiUrl: string,
  pathSegments: readonly string[],
  requestUrl: string,
): string {
  const url = new URL(
    joinUrl(apiUrl, pathSegments.map(encodeURIComponent).join("/")),
  );
  url.search = new URL(requestUrl).search;
  return url.toString();
}

function buildUpstreamHeaders(incoming: Headers, accessToken: string): Headers {
  const headers = new Headers({
    Authorization: `Bearer ${accessToken}`,
  });
  const accept = incoming.get("accept");
  const contentType = incoming.get("content-type");
  if (accept) headers.set("accept", accept);
  if (contentType) headers.set("content-type", contentType);
  return headers;
}

function forwardResponse(response: Response): Response {
  const headers = new Headers();
  for (const name of ["content-type", "content-disposition", "cache-control"]) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }

  return new Response(
    response.status === 204 || response.status === 304 ? null : response.body,
    {
      status: response.status,
      statusText: response.statusText,
      headers,
    },
  );
}

function jsonResponse(body: unknown, status: number): Response {
  return Response.json(body, { status });
}
