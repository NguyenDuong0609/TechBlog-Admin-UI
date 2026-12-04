import {
  getDefaultProjectModules,
  getModuleDef,
  getModulePermission,
  MODULE_CATALOG,
  MODULE_GROUPS,
} from "@/config/modules.meta";
import type { ProjectId } from "@/config/projects";
import { getModuleIcon } from "@/config/module-icons";

export interface MenuItem {
  key: string;
  label: string;
  icon: ReturnType<typeof getModuleIcon>;
  href: string;
  group: string;
  order: number;
  badge?: string | number;
  children?: MenuItem[];
}

export interface MenuGroup {
  title: string;
  items: MenuItem[];
}

export function buildMenuGroups(
  modules: readonly string[],
  permissions?: readonly string[],
): MenuGroup[] {
  const enabledModules = new Set(modules);
  const items = Object.keys(MODULE_CATALOG)
    .flatMap((key) => {
      const definition = getModuleDef(key);
      if (!definition || !enabledModules.has(key) || definition.menu === false) {
        return [];
      }
      const permission = getModulePermission(key);
      if (
        permissions !== undefined &&
        permission !== null &&
        !permissions.includes("*") &&
        !permissions.includes(permission)
      ) {
        return [];
      }
      return [
        {
          groupOrder: MODULE_GROUPS[definition.group].order,
          item: {
            key,
            label: definition.label,
            icon: getModuleIcon(key),
            href: `/admin/${key}`,
            group: MODULE_GROUPS[definition.group].title,
            order: definition.order,
          },
        },
      ];
    })
    .sort(
      (left, right) =>
        left.groupOrder - right.groupOrder ||
        left.item.order - right.item.order ||
        left.item.key.localeCompare(right.item.key),
    );
  const groups = new Map<string, MenuItem[]>();

  for (const { item } of items) {
    const groupItems = groups.get(item.group) ?? [];
    groupItems.push(item);
    groups.set(item.group, groupItems);
  }

  return Array.from(groups, ([title, groupItems]) => ({
    title,
    items: groupItems,
  }));
}

export function getMenuGroupsForProject(
  projectId: ProjectId,
  permissions: readonly string[] = ["*"],
): MenuGroup[] {
  return buildMenuGroups(getDefaultProjectModules(projectId), permissions);
}

export const adminMenuGroups = getMenuGroupsForProject("techblog");
export const furnitureMenuGroups = getMenuGroupsForProject("furniture");
export const adminMenu = adminMenuGroups.flatMap((group) => group.items);

export type { LucideIcon } from "lucide-react";
