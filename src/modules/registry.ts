import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Database,
  FileText,
  FolderOpen,
  Globe,
  History,
  Layers,
  LayoutDashboard,
  Lightbulb,
  MessageSquare,
  Settings,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Tags,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  getModuleKeyForPath,
  MODULE_ROUTES,
  PROJECT_MODULES,
  type ModuleKey,
  type ProjectId,
} from "./project-modules";

export interface AdminModule {
  key: ModuleKey;
  label: string;
  href: string;
  icon: LucideIcon;
  group: string;
  permission?: string;
  badge?: string | number;
}

export const MODULES: Record<ModuleKey, AdminModule> = {
  dashboard: {
    key: "dashboard",
    label: "Dashboard",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
    group: "Main",
    permission: "dashboard:read",
  },
  posts: {
    key: "posts",
    label: "Posts",
    href: "/admin/posts",
    icon: FileText,
    group: "Publishing",
    permission: "posts:read",
  },
  series: {
    key: "series",
    label: "Series",
    href: MODULE_ROUTES.series[0],
    icon: Layers,
    group: "Publishing",
    permission: "series:read",
  },
  categories: {
    key: "categories",
    label: "Categories",
    href: "/admin/categories",
    icon: FolderOpen,
    group: "Publishing",
    permission: "categories:read",
  },
  tags: {
    key: "tags",
    label: "Tags",
    href: MODULE_ROUTES.tags[0],
    icon: Tags,
    group: "Publishing",
    permission: "tags:read",
  },
  comments: {
    key: "comments",
    label: "Comments",
    href: MODULE_ROUTES.comments[0],
    icon: MessageSquare,
    group: "Publishing",
    permission: "comments:read",
  },
  "content-sources": {
    key: "content-sources",
    label: "Content Sources",
    href: MODULE_ROUTES["content-sources"][0],
    icon: Database,
    group: "Publishing",
    permission: "content-sources:read",
  },
  "flash-cards": {
    key: "flash-cards",
    label: "Flash Card Review",
    href: MODULE_ROUTES["flash-cards"][0],
    icon: BookOpen,
    group: "Publishing",
    permission: "flash-cards:read",
  },
  topics: {
    key: "topics",
    label: "Topics",
    href: MODULE_ROUTES.topics[0],
    icon: Lightbulb,
    group: "Publishing",
    permission: "topics:read",
  },
  analytics: {
    key: "analytics",
    label: "Analytics",
    href: MODULE_ROUTES.analytics[0],
    icon: BarChart3,
    group: "Insights",
    permission: "analytics:read",
  },
  "content-quality": {
    key: "content-quality",
    label: "Content Quality",
    href: MODULE_ROUTES["content-quality"][0],
    icon: Award,
    group: "Insights",
    permission: "content-quality:read",
  },
  seo: {
    key: "seo",
    label: "SEO Audit",
    href: MODULE_ROUTES.seo[0],
    icon: Globe,
    group: "Insights",
    permission: "seo:read",
  },
  users: {
    key: "users",
    label: "Users",
    href: "/admin/users",
    icon: Users,
    group: "Platform",
    permission: "users:read",
  },
  notifications: {
    key: "notifications",
    label: "Notifications",
    href: "/admin/notifications",
    icon: Bell,
    group: "Platform",
    permission: "notifications:read",
  },
  profile: {
    key: "profile",
    label: "Profile",
    href: MODULE_ROUTES.profile[0],
    icon: User,
    group: "Platform",
    permission: "profile:read",
  },
  settings: {
    key: "settings",
    label: "Settings",
    href: MODULE_ROUTES.settings[0],
    icon: Settings,
    group: "Platform",
    permission: "settings:read",
  },
  "system-settings": {
    key: "system-settings",
    label: "System",
    href: MODULE_ROUTES["system-settings"][0],
    icon: SlidersHorizontal,
    group: "Platform",
    permission: "system-settings:read",
  },
  rbac: {
    key: "rbac",
    label: "Access Control",
    href: MODULE_ROUTES.rbac[0],
    icon: ShieldCheck,
    group: "Platform",
    permission: "rbac:read",
  },
  audit: {
    key: "audit",
    label: "Audit Logs",
    href: MODULE_ROUTES.audit[0],
    icon: History,
    group: "Platform",
    permission: "audit:read",
  },
  products: {
    key: "products",
    label: "Products",
    href: "/admin/products",
    icon: ShoppingBag,
    group: "Commerce",
    permission: "products:read",
  },
  orders: {
    key: "orders",
    label: "Orders",
    href: "/admin/orders",
    icon: ShoppingBag,
    group: "Commerce",
    permission: "orders:read",
  },
  reports: {
    key: "reports",
    label: "Reports",
    href: "/admin/reports",
    icon: BarChart3,
    group: "Insights",
    permission: "reports:read",
  },
  customers: {
    key: "customers",
    label: "Customers",
    href: "/admin/customers",
    icon: Users,
    group: "Commerce",
    permission: "customers:read",
  },
};

export interface MenuGroup {
  title: string;
  items: AdminModule[];
}

export function getMenu(
  projectId: ProjectId,
  permissions: readonly string[] = [],
): MenuGroup[] {
  const allowed = PROJECT_MODULES[projectId]
    .map((key) => MODULES[key])
    .filter((item) => hasModulePermission(item.key, permissions));
  const groups = new Map<string, AdminModule[]>();

  for (const item of allowed) {
    const items = groups.get(item.group) ?? [];
    items.push(item);
    groups.set(item.group, items);
  }

  return Array.from(groups, ([title, items]) => ({ title, items }));
}

export function getModuleForPath(pathname: string): ModuleKey | null {
  return getModuleKeyForPath(pathname);
}

export function isProjectModule(
  projectId: ProjectId,
  moduleKey: ModuleKey,
): boolean {
  const modules: readonly string[] = PROJECT_MODULES[projectId];
  return modules.includes(moduleKey);
}

export function canAccessModule(
  projectId: ProjectId,
  moduleKey: ModuleKey,
  permissions: readonly string[] = [],
): boolean {
  return (
    isProjectModule(projectId, moduleKey) &&
    hasModulePermission(moduleKey, permissions)
  );
}

export function hasModulePermission(
  moduleKey: ModuleKey,
  permissions: readonly string[] = [],
): boolean {
  const permission = MODULES[moduleKey].permission;
  return !permission || permissions.includes("*") || permissions.includes(permission);
}
