import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import {
  getAdminModulePermissions,
  getProject,
  getProjectHome,
  isProjectId,
  PROJECT_AUTH_ADAPTERS,
  PROJECTS,
} from "../src/config/projects";
import { joinProjectApiUrl } from "../src/lib/project-auth";
import { decodeSession, encodeSession } from "../src/lib/session";
import {
  canAccessModule,
  getMenu,
  getModuleForPath,
} from "../src/modules/registry";
import {
  getDefaultProjectModules,
  getModuleDef,
  MODULE_CATALOG,
} from "../src/config/modules.meta";
import { getModuleRedirect } from "../src/proxy";

process.env.ADMIN_SESSION_SECRET =
  "test-admin-session-secret-with-at-least-32-characters";

test("project registry only accepts configured project IDs", () => {
  assert.equal(isProjectId("techblog"), true);
  assert.equal(isProjectId("furniture"), true);
  assert.equal(isProjectId("unknown"), false);
  assert.equal(isProjectId(null), false);
});

test("project fallback modules are derived from the module catalog", () => {
  assert.deepEqual(PROJECTS.techblog.modules, getDefaultProjectModules("techblog"));
  assert.deepEqual(PROJECTS.furniture.modules, getDefaultProjectModules("furniture"));
  assert.deepEqual(getProject("techblog").modules, PROJECTS.techblog.modules);
  assert.deepEqual(getProject("furniture").modules, PROJECTS.furniture.modules);
  assert.equal(getProject("furniture").apiPrefix, "/api/v1");
  assert.equal(PROJECT_AUTH_ADAPTERS.furniture.currentUserPath, "/auth/profile");
  assert.equal(PROJECT_AUTH_ADAPTERS.furniture.refreshPath, "/auth/refresh-token");
  assert.equal(
    joinProjectApiUrl(getProject("furniture"), "/auth/login"),
    `${getProject("furniture").apiUrl}/api/v1/auth/login`,
  );
  assert.throws(() => getProject("unknown"), /Unknown project/);
  assert.ok(Object.keys(MODULE_CATALOG).length > 0);
});

test("TechBlog Admin receives catalog-derived UI permissions", () => {
  const mapUser = PROJECT_AUTH_ADAPTERS.techblog.mapUserResponse;
  assert.ok(mapUser);
  const user = mapUser({
    id: "admin-id",
    email: "admin@example.com",
    role: { role: "Admin", permissions: [{ code: "flash-cards:read" }] },
    permissions: ["flash-cards:read"],
  });

  assert.deepEqual(
    user?.permissions,
    Array.from(
      new Set([
        "flash-cards:read",
        ...getAdminModulePermissions("techblog"),
      ]),
    ),
  );
  assert.deepEqual(
    getMenu("techblog", user?.permissions)
      .flatMap((group) => group.items.map((item) => item.key)),
    getDefaultProjectModules("techblog").filter(
      (key) => getModuleDef(key)?.menu !== false,
    ),
  );
});

test("Furniture Admin receives permissions only for Furniture-eligible modules", () => {
  const user = PROJECT_AUTH_ADAPTERS.furniture.mapUserResponse({
    id: 42,
    email: "admin@example.com",
    roles: [{ id: 1, name: "ADMIN" }],
  });
  const visible = getMenu("furniture", user?.permissions)
    .flatMap((group) => group.items.map((item) => item.key));

  assert.deepEqual(
    visible,
    getDefaultProjectModules("furniture").filter(
      (key) => getModuleDef(key)?.menu !== false,
    ),
  );
  assert.equal(user?.id, "42");
  assert.equal(user?.permissions.includes("posts:read"), false);
});

test("TechBlog non-admin permissions are not expanded", () => {
  const user = PROJECT_AUTH_ADAPTERS.techblog.mapUserResponse({
    id: "author-id",
    email: "author@example.com",
    role: "Author",
    permissions: ["posts:read"],
  });

  assert.deepEqual(user?.permissions, ["posts:read"]);
});

test("menu and route guards use active project modules", () => {
  assert.deepEqual(
    getMenu("techblog", ["posts:read"], ["posts"])
      .flatMap((group) => group.items.map((item) => item.key)),
    ["posts"],
  );
  assert.deepEqual(
    getMenu("furniture", ["orders:read"], ["orders"])
      .flatMap((group) => group.items.map((item) => item.key)),
    ["orders"],
  );

  assert.equal(getModuleForPath("/admin/orders/123"), "orders");
  assert.equal(getModuleForPath("/admin/shadcn-posts"), "shadcn-posts");
  assert.equal(getModuleForPath("/admin/tags/42"), "tags");
  assert.equal(getModuleForPath("/admin/unknown"), null);
  assert.equal(canAccessModule("techblog", "orders", ["orders:read"]), false);
  assert.equal(canAccessModule("furniture", "orders", []), false);
  assert.equal(
    canAccessModule("furniture", "orders", ["orders:read"], ["orders"]),
    true,
  );
  assert.equal(canAccessModule("furniture", "tags", ["tags:read"]), false);
});

test("home routes fall back to the first enabled module", () => {
  assert.equal(getProjectHome("techblog", ["posts"]), "/admin/posts");
  assert.equal(getProjectHome("furniture", ["orders"]), "/admin/orders");
  assert.equal(getProjectHome("furniture", []), null);
  assert.equal(getModuleRedirect("/admin/orders", "techblog", ["posts"]), "/admin/posts");
  assert.equal(getModuleRedirect("/admin/orders", "furniture", ["orders"]), null);
  assert.equal(getModuleRedirect("/admin", "furniture", ["orders"]), "/admin/orders");
  assert.equal(getModuleRedirect("/admin/posts", "furniture", []), "/auth/sign-in");
});

test("signed sessions reject tampering and unknown projects", () => {
  const cookie = encodeSession({
    projectId: "techblog",
    accessToken: "access-token",
    refreshToken: "refresh-token",
  });

  assert.deepEqual(decodeSession(cookie), {
    projectId: "techblog",
    accessToken: "access-token",
    refreshToken: "refresh-token",
  });
  assert.equal(decodeSession(`${cookie.slice(0, -1)}x`), null);

  const payload = Buffer.from(
    JSON.stringify({
      projectId: "unknown",
      accessToken: "access-token",
      refreshToken: "refresh-token",
    }),
  ).toString("base64url");
  const signature = createHmac(
    "sha256",
    process.env.ADMIN_SESSION_SECRET as string,
  )
    .update(payload)
    .digest("base64url");
  assert.equal(decodeSession(`${payload}.${signature}`), null);
});
