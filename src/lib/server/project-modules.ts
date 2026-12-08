import "server-only";
import { getProject, type ProjectId } from "@/config/projects";
import { parseManifest, resolveModules } from "@/config/modules.meta";
import { joinProjectApiUrl } from "@/lib/project-auth";

interface CacheEntry {
  modules: string[];
  expiresAt: number;
}

interface ProjectModuleCache {
  entries: Map<ProjectId, CacheEntry>;
  inFlight: Map<ProjectId, Promise<string[]>>;
  generations: Map<ProjectId, number>;
}

declare global {
  var projectModuleCache: ProjectModuleCache | undefined;
}

type Fetcher = typeof fetch;
const DEFAULT_TTL_SECONDS = 30;
const MANIFEST_TIMEOUT_MS = 3000;

function getCache(): ProjectModuleCache {
  globalThis.projectModuleCache ??= {
    entries: new Map(),
    inFlight: new Map(),
    generations: new Map(),
  };
  return globalThis.projectModuleCache;
}

function getTtlMilliseconds(): number {
  const configured = Number(process.env.MANIFEST_TTL_SECONDS);
  const seconds =
    Number.isFinite(configured) && configured > 0
      ? configured
      : DEFAULT_TTL_SECONDS;
  return seconds * 1000;
}

export async function getProjectModules(
  projectId: ProjectId,
  fetcher: Fetcher = fetch,
): Promise<string[]> {
  const cache = getCache();
  const now = Date.now();
  const current = cache.entries.get(projectId);
  if (current && current.expiresAt > now) return [...current.modules];

  const pending = cache.inFlight.get(projectId);
  if (pending) return [...(await pending)];

  const generation = cache.generations.get(projectId) ?? 0;
  const refresh = fetchManifest(projectId, fetcher)
    .then((modules) => {
      if ((cache.generations.get(projectId) ?? 0) === generation) {
        cache.entries.set(projectId, {
          modules,
          expiresAt: Date.now() + getTtlMilliseconds(),
        });
      }
      return modules;
    })
    .catch((error: unknown) => {
      console.warn(
        `Unable to load module manifest for ${projectId}; using ${
          current ? "the last cached list" : "default modules"
        }.`,
        error,
      );
      const modules = current?.modules ?? resolveModules(projectId, null);
      if ((cache.generations.get(projectId) ?? 0) === generation) {
        cache.entries.set(projectId, {
          modules,
          expiresAt: Date.now() + getTtlMilliseconds(),
        });
      }
      return modules;
    })
    .finally(() => {
      if (cache.inFlight.get(projectId) === refresh) {
        cache.inFlight.delete(projectId);
      }
    });

  cache.inFlight.set(projectId, refresh);
  return [...(await refresh)];
}

async function fetchManifest(
  projectId: ProjectId,
  fetcher: Fetcher,
): Promise<string[]> {
  const project = getProject(projectId);
  const response = await fetcher(joinProjectApiUrl(project, "admin/manifest"), {
    method: "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(MANIFEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Manifest request returned HTTP ${response.status}`);
  }

  let payload: unknown;
  try {
    payload = (await response.json()) as unknown;
  } catch {
    throw new Error("Manifest response was not valid JSON");
  }
  const manifest = parseManifest(payload, projectId);
  if (!manifest) throw new Error("Manifest response did not match its contract");
  return resolveModules(projectId, manifest);
}

export function invalidateProjectModules(projectId?: ProjectId): void {
  const cache = getCache();
  const projectIds: readonly ProjectId[] = projectId
    ? [projectId]
    : ["techblog", "furniture"];

  for (const id of projectIds) {
    cache.generations.set(id, (cache.generations.get(id) ?? 0) + 1);
    cache.entries.delete(id);
    cache.inFlight.delete(id);
  }
}
