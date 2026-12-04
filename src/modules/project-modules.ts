export const PROJECT_MODULES = {
  techblog: [
    "dashboard",
    "posts",
    "series",
    "categories",
    "tags",
    "comments",
    "content-sources",
    "flash-cards",
    "topics",
    "analytics",
    "content-quality",
    "seo",
    "users",
    "notifications",
    "profile",
    "settings",
    "system-settings",
    "rbac",
    "audit",
  ],
  furniture: ["dashboard", "products", "orders", "reports", "customers"],
} as const;

export type ProjectId = keyof typeof PROJECT_MODULES;
export type ModuleKey = (typeof PROJECT_MODULES)[ProjectId][number];

export const MODULE_ROUTES: Record<ModuleKey, readonly string[]> = {
  dashboard: ["/admin/dashboard"],
  posts: ["/admin/posts", "/admin/shadcn-posts"],
  series: ["/admin/series"],
  categories: ["/admin/categories"],
  tags: ["/admin/tags"],
  comments: ["/admin/comments"],
  "content-sources": ["/admin/content-sources"],
  "flash-cards": ["/admin/flash-cards"],
  topics: ["/admin/topics"],
  analytics: ["/admin/analytics"],
  "content-quality": ["/admin/content-quality"],
  seo: ["/admin/seo"],
  users: ["/admin/users"],
  notifications: ["/admin/notifications"],
  profile: ["/admin/profile"],
  settings: ["/admin/settings"],
  "system-settings": ["/admin/system-settings"],
  rbac: ["/admin/rbac"],
  audit: ["/admin/audit"],
  products: ["/admin/products"],
  orders: ["/admin/orders"],
  reports: ["/admin/reports"],
  customers: ["/admin/customers"],
};

export function getModuleKeyForPath(pathname: string): ModuleKey | null {
  for (const moduleKey of Object.keys(MODULE_ROUTES) as ModuleKey[]) {
    const matches = MODULE_ROUTES[moduleKey].some(
      (route) => pathname === route || pathname.startsWith(`${route}/`),
    );
    if (matches) return moduleKey;
  }
  return null;
}
