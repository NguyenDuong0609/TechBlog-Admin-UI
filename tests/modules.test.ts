import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { getModuleIcon } from "../src/config/module-icons";
import {
  getDefaultProjectModules,
  getModuleDef,
  isKnownModule,
  MODULE_CATALOG,
  MODULE_GROUPS,
  parseManifest,
  resolveModules,
} from "../src/config/modules.meta";
import { PROJECTS } from "../src/config/projects";
import { buildMenuGroups } from "../src/lib/constants/menu";
import {
  getProjectModules,
  invalidateProjectModules,
} from "../src/lib/server/project-modules";

test("catalog entries reference valid groups, project owners, and page routes", () => {
  for (const [key, definition] of Object.entries(MODULE_CATALOG)) {
    assert.ok(!key.includes("/"), `${key} must be a single route segment`);
    assert.ok(definition.group in MODULE_GROUPS, `${key} has a known group`);
    assert.ok(
      existsSync(path.join(process.cwd(), "src", "app", "admin", key, "page.tsx")),
      `${key} has a matching page`,
    );
    if (definition.scope === "project") {
      for (const owner of definition.owners) {
        assert.ok(owner === "techblog" || owner === "furniture");
      }
    }
  }
  for (const project of Object.values(PROJECTS)) {
    for (const moduleKey of project.modules) {
      assert.ok(isKnownModule(moduleKey));
    }
  }
});

test("module helpers recognize only catalog keys", () => {
  assert.equal(isKnownModule("posts"), true);
  assert.equal(isKnownModule("not-a-module"), false);
  assert.equal(getModuleDef("posts")?.label, "Posts");
  assert.equal(getModuleDef("not-a-module"), null);
});

test("manifest parser accepts list and envelope forms and rejects malformed data", () => {
  assert.deepEqual(
    parseManifest(
      { project: "techblog", modules: ["posts", { key: "series", version: 1 }] },
      "techblog",
    ),
    [{ key: "posts" }, { key: "series", version: 1 }],
  );
  assert.deepEqual(
    parseManifest(
      { data: { project: "furniture", modules: [{ key: "products" }] } },
      "furniture",
    ),
    [{ key: "products" }],
  );
  assert.equal(
    parseManifest({ project: "furniture", modules: ["posts"] }, "techblog"),
    null,
  );
  assert.equal(parseManifest({ project: "techblog", modules: [] }, "techblog"), null);
  assert.equal(parseManifest({ project: "techblog", modules: [1] }, "techblog"), null);
  assert.equal(
    parseManifest(
      { project: "techblog", modules: [{ key: "posts", version: -1 }] },
      "techblog",
    ),
    null,
  );
  assert.equal(parseManifest(null, "techblog"), null);
});

test("module resolution filters unknown and foreign modules and sorts by group order", () => {
  assert.deepEqual(resolveModules("techblog", null), PROJECTS.techblog.modules);
  assert.deepEqual(
    resolveModules("furniture", [
      { key: "posts" },
      { key: "products" },
      { key: "categories" },
      { key: "products" },
      { key: "unknown" },
    ]),
    ["products", "categories"],
  );
  assert.deepEqual(
    resolveModules("techblog", [{ key: "categories" }, { key: "posts" }]),
    ["posts", "categories"],
  );
});

test("contract mismatches are omitted and warned only once per project/module", () => {
  const warnings: unknown[][] = [];
  const originalWarn = console.warn;
  console.warn = (...args: unknown[]) => warnings.push(args);
  try {
    const manifest = [{ key: "users", version: 99 }];
    assert.deepEqual(resolveModules("furniture", manifest), []);
    assert.deepEqual(resolveModules("furniture", manifest), []);
    assert.equal(warnings.length, 1);
  } finally {
    console.warn = originalWarn;
  }
});

test("menu groups are ordered and hide menu:false modules", () => {
  const groups = buildMenuGroups(
    ["reports", "shadcn-posts", "posts", "products", "not-known"],
    ["*"],
  );
  assert.deepEqual(groups.map(({ title }) => title), [
    "Sales",
    "Publishing",
    "Insights",
  ]);
  assert.deepEqual(
    groups.flatMap((group) => group.items.map((item) => item.key)),
    ["products", "posts", "reports"],
  );
  assert.ok(getModuleIcon("unregistered-module"));
});

test("manifest cache is shared within its TTL and refreshes after expiry", async () => {
  const previousTtl = process.env.MANIFEST_TTL_SECONDS;
  process.env.MANIFEST_TTL_SECONDS = "0.03";
  invalidateProjectModules("techblog");
  let fetchCalls = 0;
  let nextModule = "posts";
  const fetcher: typeof fetch = async () => {
    fetchCalls += 1;
    return Response.json({
      project: "techblog",
      modules: [nextModule],
    });
  };
  try {
    assert.deepEqual(await getProjectModules("techblog", fetcher), ["posts"]);
    nextModule = "comments";
    assert.deepEqual(await getProjectModules("techblog", fetcher), ["posts"]);
    assert.equal(fetchCalls, 1);

    await new Promise((resolve) => setTimeout(resolve, 40));
    assert.deepEqual(await getProjectModules("techblog", fetcher), ["comments"]);
    assert.equal(fetchCalls, 2);
  } finally {
    restoreEnv("MANIFEST_TTL_SECONDS", previousTtl);
    invalidateProjectModules("techblog");
  }
});

test("manifest failures use stale data or defaults and concurrent calls share fetch", async () => {
  const previousTtl = process.env.MANIFEST_TTL_SECONDS;
  process.env.MANIFEST_TTL_SECONDS = "0.01";
  invalidateProjectModules("techblog");
  const originalWarn = console.warn;
  console.warn = () => undefined;
  try {
    assert.deepEqual(
      await getProjectModules("techblog", async () => {
        throw new Error("offline");
      }),
      PROJECTS.techblog.modules,
    );

    invalidateProjectModules("techblog");
    const staleFetcher: typeof fetch = async () =>
      Response.json({ project: "techblog", modules: ["posts"] });
    assert.deepEqual(await getProjectModules("techblog", staleFetcher), ["posts"]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.deepEqual(
      await getProjectModules("techblog", async () => {
        throw new Error("offline");
      }),
      ["posts"],
    );

    invalidateProjectModules("techblog");
    let calls = 0;
    const fetcher: typeof fetch = async () => {
      calls += 1;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return Response.json({
        data: { project: "techblog", modules: ["posts"] },
      });
    };
    const results = await Promise.all([
      getProjectModules("techblog", fetcher),
      getProjectModules("techblog", fetcher),
    ]);
    assert.deepEqual(results, [["posts"], ["posts"]]);
    assert.equal(calls, 1);
  } finally {
    console.warn = originalWarn;
    restoreEnv("MANIFEST_TTL_SECONDS", previousTtl);
    invalidateProjectModules("techblog");
  }
});

test("manifest fetch uses the selected backend's server URL without forwarding auth", async () => {
  const previousUrl = process.env.TECHBLOG_API_URL;
  process.env.TECHBLOG_API_URL = "https://techblog-api.test/";
  invalidateProjectModules("techblog");
  let calledUrl = "";
  let calledInit: RequestInit | undefined;
  try {
    await getProjectModules("techblog", async (input, init) => {
      calledUrl = String(input);
      calledInit = init;
      return Response.json({
        project: "techblog",
        modules: ["posts"],
      });
    });

    assert.equal(calledUrl, "https://techblog-api.test/api/v1/admin/manifest");
    assert.equal(calledInit?.method, "GET");
    assert.equal(calledInit?.cache, "no-store");
    assert.equal(new Headers(calledInit?.headers).get("authorization"), null);
    assert.equal(new Headers(calledInit?.headers).get("cookie"), null);
  } finally {
    restoreEnv("TECHBLOG_API_URL", previousUrl);
    invalidateProjectModules("techblog");
  }
});

test("shared catalog modules are eligible for either project", () => {
  const sharedKeys = Object.entries(MODULE_CATALOG)
    .filter(([, definition]) => definition.scope === "shared")
    .map(([key]) => key);
  assert.ok(sharedKeys.includes("users"));
  assert.ok(sharedKeys.every((key) => getDefaultProjectModules("techblog").includes(key) ||
      getDefaultProjectModules("furniture").includes(key)));
});

function restoreEnv(name: string, value: string | undefined): void {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}
