import "server-only";
import { getProject, type ProjectId } from "@/config/projects";
import {
  getDefaultProjectModules,
  getModuleApiPrefixes,
  isKnownModule,
} from "@/config/modules.meta";
import type { AdminSession } from "@/lib/session";
import {
  joinProjectApiUrl,
  refreshProjectSession,
} from "@/lib/project-auth";
import { getProjectModules } from "@/lib/server/project-modules";

type Fetcher = typeof fetch;

export interface ProxyResult {
  response: Response;
  session?: AdminSession;
  clearSession?: boolean;
}

export async function handleApiProxy(
  request: Request,
  pathSegments: readonly string[],
  session: AdminSession | null,
  fetcher: Fetcher = fetch,
): Promise<ProxyResult> {
  if (!session) {
    return { response: jsonResponse({ message: "Unauthorized" }, 401) };
  }

  if (!pathSegments.length || pathSegments.some(isInvalidPathSegment)) {
    return { response: jsonResponse({ message: "Invalid API path" }, 400) };
  }
  const project = getProject(session.projectId);
  const activeModules = await getProjectModules(session.projectId, fetcher);
  if (
    !isProjectModuleAllowed(session.projectId, pathSegments, activeModules)
  ) {
    return { response: jsonResponse({ message: "Not found" }, 404) };
  }

  const method = request.method.toUpperCase();
  const body =
    method === "GET" || method === "HEAD"
      ? undefined
      : await request.arrayBuffer();
  const upstreamUrl = buildUpstreamUrl(
    project,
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
  activeModules: readonly string[] = getDefaultProjectModules(projectId),
): boolean {
  if (!pathSegments.length) return false;
  if (pathSegments[0] === "health") return activeModules.length > 0;
  return activeModules.some((key) => {
    if (!isKnownModule(key)) return false;
    return getModuleApiPrefixes(key).some(
      (prefix) =>
        prefix.length <= pathSegments.length &&
        prefix.every((segment, index) => pathSegments[index] === segment),
    );
  });
}

function isInvalidPathSegment(segment: string): boolean {
  return (
    !segment || segment === "." || segment === ".." || segment.includes("\\")
  );
}

function buildUpstreamUrl(
  project: ReturnType<typeof getProject>,
  pathSegments: readonly string[],
  requestUrl: string,
): string {
  // Infra endpoints (health, metrics) are intentionally outside the
  // versioned /api/v1 prefix on the backend.
  const upstreamProject =
    pathSegments[0] === "health" || pathSegments[0] === "metrics"
      ? { ...project, apiPrefix: "" }
      : project;
  const url = new URL(
    joinProjectApiUrl(
      upstreamProject,
      pathSegments.map(encodeURIComponent).join("/"),
    ),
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
