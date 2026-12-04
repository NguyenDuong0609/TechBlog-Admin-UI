import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import {
  getProject,
  isProjectId,
  PROJECT_AUTH_ADAPTERS,
} from "../src/config/projects";
import { decodeSession, encodeSession } from "../src/lib/session";
import {
  canAccessModule,
  getMenu,
  getModuleForPath,
} from "../src/modules/registry";
import { verifySessionCookie } from "../middleware";
import { PROJECT_MODULES } from "../src/modules/project-modules";

process.env.SESSION_SECRET = "test-session-secret-with-at-least-32-characters";

test("project registry only accepts configured project IDs", () => {
  assert.equal(isProjectId("techblog"), true);
  assert.equal(isProjectId("furniture"), true);
  assert.equal(isProjectId("unknown"), false);
  assert.equal(isProjectId(null), false);
});

test("getProject returns isolated module sets", () => {
  assert.deepEqual(getProject("techblog").modules, [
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
  ]);
  assert.deepEqual(getProject("furniture").modules, [
    "dashboard",
    "products",
    "orders",
    "reports",
    "customers",
  ]);
  assert.throws(() => getProject("unknown"), /Unknown project/);
});

test("TechBlog Admin receives module permissions alongside API permissions", () => {
  const mapUser = PROJECT_AUTH_ADAPTERS.techblog.mapUserResponse;
  assert.ok(mapUser);
  const user = mapUser({
    id: "admin-id",
    email: "admin@example.com",
    role: { role: "Admin", permissions: [{ code: "flash-cards:read" }] },
    permissions: ["flash-cards:read"],
  });

  assert.deepEqual(user?.permissions, [
    "flash-cards:read",
    "dashboard:read",
    "posts:read",
    "series:read",
    "categories:read",
    "tags:read",
    "comments:read",
    "content-sources:read",
    "topics:read",
    "analytics:read",
    "content-quality:read",
    "seo:read",
    "users:read",
    "notifications:read",
    "profile:read",
    "settings:read",
    "system-settings:read",
    "rbac:read",
    "audit:read",
  ]);
  assert.deepEqual(
    getMenu("techblog", user?.permissions)
      .flatMap((group) => group.items.map((item) => item.key)),
    PROJECT_MODULES.techblog,
  );
});

test("Furniture Admin receives only Furniture module permissions", () => {
  const user = PROJECT_AUTH_ADAPTERS.furniture.mapUserResponse({
    id: "furniture-admin",
    email: "admin@example.com",
    role: "Admin",
    permissions: ["legacy:read"],
  });

  assert.deepEqual(
    getMenu("furniture", user?.permissions)
      .flatMap((group) => group.items.map((item) => item.key))
      .sort(),
    [...PROJECT_MODULES.furniture].sort(),
  );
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

test("getMenu only includes project modules and allowed permissions", () => {
  const techBlogMenu = getMenu("techblog", ["posts:read"]);
  assert.deepEqual(
    techBlogMenu.flatMap((group) => group.items.map((item) => item.key)),
    ["posts"],
  );
  assert.deepEqual(
    getMenu("furniture", ["orders:read"])
      .flatMap((group) => group.items.map((item) => item.key)),
    ["orders"],
  );
});

test("module guard rejects foreign-project and unpermitted routes", () => {
  const ordersModule = getModuleForPath("/admin/orders/123");
  assert.equal(ordersModule, "orders");
  assert.equal(canAccessModule("techblog", "orders", ["orders:read"]), false);
  assert.equal(canAccessModule("furniture", "orders", []), false);
  assert.equal(canAccessModule("furniture", "orders", ["orders:read"]), true);
  assert.equal(getModuleForPath("/admin/unknown"), null);
  assert.equal(getModuleForPath("/admin/shadcn-posts"), "posts");
  assert.equal(getModuleForPath("/admin/tags/42"), "tags");
  assert.equal(canAccessModule("furniture", "tags", ["tags:read"]), false);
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
  const signature = createHmac("sha256", process.env.SESSION_SECRET!)
    .update(payload)
    .digest("base64url");
  assert.equal(decodeSession(`${payload}.${signature}`), null);
});

test("middleware accepts the signed session format and rejects tampering", async () => {
  const cookie = encodeSession({
    projectId: "furniture",
    accessToken: "access-token",
    refreshToken: "refresh-token",
  });

  assert.equal(await verifySessionCookie(cookie, process.env.SESSION_SECRET), "furniture");
  assert.equal(
    await verifySessionCookie(`${cookie.slice(0, -1)}x`, process.env.SESSION_SECRET),
    null,
  );
});
