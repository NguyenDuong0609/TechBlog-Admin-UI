import type { ProjectId } from "@/config/projects";

export interface GroupDef {
  title: string;
  order: number;
}

export const MODULE_GROUPS: Record<string, GroupDef> = {
  main: { title: "Main", order: 0 },
  sales: { title: "Sales", order: 1 },
  publishing: { title: "Publishing", order: 2 },
  insights: { title: "Insights", order: 3 },
  platform: { title: "Platform", order: 4 },
};

interface BaseModule {
  label: string;
  group: keyof typeof MODULE_GROUPS;
  order: number;
  menu?: boolean;
  contract?: number;
  defaultFor?: readonly ProjectId[];
  apiPrefixes?: readonly (readonly string[])[];
}

export type ModuleDef =
  | (BaseModule & { scope: "shared" })
  | (BaseModule & { scope: "project"; owners: readonly ProjectId[] });

const ALL_PROJECTS: readonly ProjectId[] = ["techblog", "furniture"];

export const MODULE_CATALOG = {
  dashboard: {
    label: "Dashboard",
    group: "main",
    order: 0,
    scope: "shared",
    defaultFor: ALL_PROJECTS,
    apiPrefixes: [["dashboard"], ["health"], ["admin", "orders"]],
  },
  products: {
    label: "Products",
    group: "sales",
    order: 0,
    scope: "project",
    owners: ["furniture"],
    apiPrefixes: [["products"], ["admin", "products"], ["admin", "brands"], ["reviews"], ["media"]],
  },
  orders: {
    label: "Orders",
    group: "sales",
    order: 1,
    scope: "project",
    owners: ["furniture"],
    apiPrefixes: [["orders"], ["admin", "orders"], ["admin", "payments", "cod"]],
  },
  customers: {
    label: "Customers",
    group: "sales",
    order: 2,
    scope: "project",
    owners: ["furniture"],
    apiPrefixes: [["admin", "users"], ["users"]],
  },
  brands: {
    label: "Brands",
    group: "sales",
    order: 3,
    scope: "project",
    owners: ["furniture"],
    apiPrefixes: [["admin", "brands"], ["brands"], ["media"]],
  },
  coupons: {
    label: "Coupons",
    group: "sales",
    order: 4,
    scope: "project",
    owners: ["furniture"],
    apiPrefixes: [["admin", "coupons"], ["coupons"]],
  },
  "shipping-rules": {
    label: "Shipping Rules",
    group: "sales",
    order: 5,
    scope: "project",
    owners: ["furniture"],
    apiPrefixes: [["admin", "shipping-rules"], ["shipping"]],
  },
  payments: {
    label: "Payments",
    group: "sales",
    order: 6,
    scope: "project",
    owners: ["furniture"],
    apiPrefixes: [["admin", "payments"], ["payments"]],
  },
  posts: {
    label: "Posts",
    group: "publishing",
    order: 0,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["posts"], ["admin", "posts"], ["media"]],
  },
  series: {
    label: "Series",
    group: "publishing",
    order: 1,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["series"]],
  },
  categories: {
    label: "Categories",
    group: "publishing",
    order: 2,
    scope: "shared",
    defaultFor: ALL_PROJECTS,
    contract: 1,
    apiPrefixes: [["categories"], ["admin", "categories"]],
  },
  tags: {
    label: "Tags",
    group: "publishing",
    order: 3,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["tags"], ["admin", "tags"]],
  },
  comments: {
    label: "Comments",
    group: "publishing",
    order: 4,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["comments"], ["admin", "comments"]],
  },
  "content-sources": {
    label: "Content Sources",
    group: "publishing",
    order: 5,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["admin", "content-sources"]],
  },
  "flash-cards": {
    label: "Flash Cards",
    group: "publishing",
    order: 6,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["flash-cards-state"], ["flash-cards"]],
  },
  topics: {
    label: "Topics",
    group: "publishing",
    order: 7,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["topics"], ["admin", "topics"]],
  },
  collections: {
    label: "Collections",
    group: "publishing",
    order: 8,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["collections"], ["media"]],
  },
  chat: {
    label: "Messages",
    group: "publishing",
    order: 9,
    scope: "shared",
    defaultFor: ALL_PROJECTS,
    apiPrefixes: [["chat"], ["admin", "chat"]],
  },
  follows: {
    label: "Follows",
    group: "publishing",
    order: 10,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["users"], ["categories"], ["authors"]],
  },
  "shadcn-posts": {
    label: "Posts (alternate UI)",
    group: "publishing",
    order: 11,
    menu: false,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["posts"], ["admin", "posts"], ["media"]],
  },
  analytics: {
    label: "Analytics",
    group: "insights",
    order: 0,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["dashboard"]],
  },
  "content-quality": {
    label: "Content Quality",
    group: "insights",
    order: 1,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["posts"], ["admin", "posts"]],
  },
  seo: {
    label: "SEO Audit",
    group: "insights",
    order: 2,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["posts"], ["admin", "posts"]],
  },
  reports: {
    label: "Reports",
    group: "insights",
    order: 3,
    scope: "project",
    owners: ["furniture"],
    apiPrefixes: [["reports"], ["admin", "reports"]],
  },
  "message-monitoring": {
    label: "Message Monitor",
    group: "insights",
    order: 4,
    scope: "project",
    owners: ["furniture"],
    apiPrefixes: [["admin", "message-monitoring"]],
  },
  users: {
    label: "Users",
    group: "platform",
    order: 0,
    scope: "shared",
    defaultFor: ALL_PROJECTS,
    contract: 1,
    apiPrefixes: [["users"], ["admin", "users"]],
  },
  notifications: {
    label: "Notifications",
    group: "platform",
    order: 1,
    scope: "shared",
    defaultFor: ALL_PROJECTS,
    contract: 1,
    apiPrefixes: [["notifications"]],
  },
  profile: {
    label: "Profile",
    group: "platform",
    order: 2,
    scope: "shared",
    defaultFor: ALL_PROJECTS,
    contract: 1,
    apiPrefixes: [
      ["users"],
      ["addresses"],
      ["auth", "profile"],
      ["auth", "2fa"],
      ["auth", "email-verification"],
      ["auth", "change-password"],
      ["auth", "logout-all"],
      ["auth", "send-verify-email"],
      ["media"],
    ],
  },
  media: {
    label: "Media Library",
    group: "platform",
    order: 3,
    scope: "shared",
    defaultFor: ALL_PROJECTS,
    apiPrefixes: [["media"]],
  },
  checkin: {
    label: "Daily Check-in",
    group: "platform",
    order: 4,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["checkin"]],
  },
  settings: {
    label: "Settings",
    group: "platform",
    order: 5,
    scope: "shared",
    defaultFor: ["techblog"],
    contract: 1,
    apiPrefixes: [["settings"], ["admin", "settings"]],
  },
  "system-settings": {
    label: "System",
    group: "platform",
    order: 6,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["settings"], ["admin", "settings"]],
  },
  rbac: {
    label: "Access Control",
    group: "platform",
    order: 7,
    scope: "shared",
    defaultFor: ALL_PROJECTS,
    contract: 1,
    apiPrefixes: [
      ["admin", "user-roles"],
      ["admin", "permissions"],
      ["admin", "audit"],
    ],
  },
  audit: {
    label: "Audit Logs",
    group: "platform",
    order: 8,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["admin", "audit"]],
  },
  queues: {
    label: "Queue & Health",
    group: "platform",
    order: 9,
    scope: "project",
    owners: ["techblog"],
    apiPrefixes: [["admin", "queues"], ["health"]],
  },
} satisfies Record<string, ModuleDef>;

export type ModuleKey = keyof typeof MODULE_CATALOG;
export interface ManifestModule {
  key: string;
  version?: number;
}

const warnedContractMismatches = new Set<string>();

export function isKnownModule(key: string): key is ModuleKey {
  return Object.prototype.hasOwnProperty.call(MODULE_CATALOG, key);
}

export function getModuleDef(key: string): ModuleDef | null {
  return isKnownModule(key) ? MODULE_CATALOG[key] : null;
}

export function getModuleFromPath(pathname: string): string | null {
  const prefix = "/admin/";
  if (!pathname.startsWith(prefix)) return null;
  const key = pathname.slice(prefix.length).split("/")[0];
  return key && isKnownModule(key) ? key : null;
}

export function parseManifest(
  raw: unknown,
  expectedProject: ProjectId,
): ManifestModule[] | null {
  let payload = raw;
  if (isRecord(payload) && "data" in payload) payload = payload.data;
  if (
    !isRecord(payload) ||
    payload.project !== expectedProject ||
    !Array.isArray(payload.modules) ||
    payload.modules.length === 0
  ) {
    return null;
  }

  const modules: ManifestModule[] = [];
  for (const entry of payload.modules) {
    if (typeof entry === "string" && entry.trim() === entry && entry.length) {
      modules.push({ key: entry });
      continue;
    }
    if (!isRecord(entry) || typeof entry.key !== "string" || !entry.key) {
      return null;
    }
    if (
      "version" in entry &&
      (typeof entry.version !== "number" ||
        !Number.isInteger(entry.version) ||
        entry.version < 0)
    ) {
      return null;
    }
    modules.push({
      key: entry.key,
      ...(typeof entry.version === "number" ? { version: entry.version } : {}),
    });
  }

  return modules.length ? modules : null;
}

export function getDefaultProjectModules(projectId: ProjectId): string[] {
  return getOrderedCatalogEntries()
    .filter(([, definition]) => {
      if (definition.scope === "project") {
        return (
          definition.owners.includes(projectId) &&
          (definition.defaultFor?.includes(projectId) ?? true)
        );
      }
      return (definition.defaultFor ?? ALL_PROJECTS).includes(projectId);
    })
    .map(([key]) => key);
}

export function getEligibleProjectModules(projectId: ProjectId): ModuleKey[] {
  return getOrderedCatalogEntries()
    .filter(([, definition]) => isModuleAvailableToProject(definition, projectId))
    .map(([key]) => key);
}

export function getModulePermission(key: string): string | null {
  return isKnownModule(key) ? `${key}:read` : null;
}

export function resolveModules(
  projectId: ProjectId,
  manifest: readonly ManifestModule[] | null,
): string[] {
  const candidates: readonly ManifestModule[] =
    manifest ?? getDefaultProjectModules(projectId).map((key) => ({ key }));
  const resolved = new Set<string>();

  for (const candidate of candidates) {
    const definition = getModuleDef(candidate.key);
    if (!definition || !isModuleAvailableToProject(definition, projectId)) {
      continue;
    }
    if (
      definition.contract !== undefined &&
      candidate.version !== undefined &&
      definition.contract !== candidate.version
    ) {
      const warningKey = `${projectId}:${candidate.key}`;
      if (!warnedContractMismatches.has(warningKey)) {
        warnedContractMismatches.add(warningKey);
        console.warn(
          `Ignoring ${candidate.key} for ${projectId}: manifest contract ${candidate.version} does not match UI contract ${definition.contract}`,
        );
      }
      continue;
    }
    resolved.add(candidate.key);
  }

  return getOrderedCatalogEntries()
    .map(([key]) => key)
    .filter((key) => resolved.has(key));
}

export function getModuleApiPrefixes(key: string): readonly (readonly string[])[] {
  return getModuleDef(key)?.apiPrefixes ?? [];
}

function isModuleAvailableToProject(
  definition: ModuleDef,
  projectId: ProjectId,
): boolean {
  return (
    definition.scope === "shared" || definition.owners.includes(projectId)
  );
}

function getOrderedCatalogEntries(): [ModuleKey, ModuleDef][] {
  return (Object.entries(MODULE_CATALOG) as [ModuleKey, ModuleDef][]).sort(
    ([keyA, definitionA], [keyB, definitionB]) => {
      const groupOrder =
        MODULE_GROUPS[definitionA.group].order -
        MODULE_GROUPS[definitionB.group].order;
      return (
        groupOrder ||
        definitionA.order - definitionB.order ||
        keyA.localeCompare(keyB)
      );
    },
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
