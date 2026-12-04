import {
  BarChart3,
  Bell,
  FileText,
  FolderOpen,
  LayoutDashboard,
  ShoppingBag,
  Users,
  type LucideIcon,
} from "lucide-react";
import { PROJECT_MODULES, type ModuleKey, type ProjectId } from "./project-modules";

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
  categories: {
    key: "categories",
    label: "Categories",
    href: "/admin/categories",
    icon: FolderOpen,
    group: "Publishing",
    permission: "categories:read",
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
  const matchedModule = Object.values(MODULES).find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  return matchedModule?.key ?? null;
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
