import {
  getDefaultProjectModules,
  getModuleDef,
  getModulePermission,
  getModuleFromPath,
  isKnownModule,
  type ModuleKey,
} from "@/config/modules.meta";
import type { ProjectId } from "@/config/projects";
import {
  buildMenuGroups,
  type MenuGroup,
  type MenuItem,
} from "@/lib/constants/menu";

export type AdminModule = MenuItem;
export type { MenuGroup };

export function getMenu(
  projectId: ProjectId,
  permissions: readonly string[] = [],
  modules: readonly string[] = getDefaultProjectModules(projectId),
): MenuGroup[] {
  return buildMenuGroups(modules, permissions);
}

export function getModuleForPath(pathname: string): ModuleKey | null {
  const moduleKey = getModuleFromPath(pathname);
  return moduleKey && isKnownModule(moduleKey) ? moduleKey : null;
}

export function isProjectModule(
  projectId: ProjectId,
  moduleKey: ModuleKey,
  modules: readonly string[] = getDefaultProjectModules(projectId),
): boolean {
  const definition = getModuleDef(moduleKey);
  if (!definition) return false;
  const belongsToProject =
    definition.scope === "shared" || definition.owners.includes(projectId);
  return belongsToProject && modules.includes(moduleKey);
}

export function canAccessModule(
  projectId: ProjectId,
  moduleKey: ModuleKey,
  permissions: readonly string[] = [],
  modules: readonly string[] = getDefaultProjectModules(projectId),
): boolean {
  return (
    isProjectModule(projectId, moduleKey, modules) &&
    hasModulePermission(moduleKey, permissions)
  );
}

export function hasModulePermission(
  moduleKey: ModuleKey,
  permissions: readonly string[] = [],
): boolean {
  const permission = getModulePermission(moduleKey);
  return (
    permission === null ||
    permissions.includes("*") ||
    permissions.includes(permission)
  );
}

export function isKnownAdminModule(key: string): key is ModuleKey {
  return isKnownModule(key);
}
