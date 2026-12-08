import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { getDefaultProjectModules } from "../src/config/modules.meta";
import { invalidateProjectModules } from "../src/lib/server/project-modules";
import {
  handleApiProxy,
  isProjectModuleAllowed,
} from "../src/lib/proxy-handler";
import type { AdminSession } from "../src/lib/session";

const techBlogSession: AdminSession = {
  projectId: "techblog",
  accessToken: "tech-access",
  refreshToken: "tech-refresh",
};

beforeEach(() => {
  invalidateProjectModules();
});

function withManifest(
  projectId: "techblog" | "furniture",
  apiFetcher: typeof fetch,
): typeof fetch {
  return async (input, init) => {
    if (String(input).endsWith("/admin/manifest")) {
      return Response.json({
        project: projectId,
        modules: getDefaultProjectModules(projectId),
      });
    }
    return apiFetcher(input, init);
  };
}

test("proxy requires a session and does not call an upstream API without one", async () => {
  let calls = 0;
  const result = await handleApiProxy(
    new Request("http://admin.test/api/proxy/posts"),
    ["posts"],
    null,
    async () => {
      calls += 1;
      return Response.json({});
    },
  );

  assert.equal(result.response.status, 401);
  assert.equal(calls, 0);
});

test("proxy selects the backend from the session and forwards only bearer auth", async () => {
  let calledUrl = "";
  let calledInit: RequestInit | undefined;
  const request = new Request("http://admin.test/api/proxy/posts?page=2", {
    headers: { Cookie: "admin_session=secret", "X-Private": "do-not-forward" },
  });

  const result = await handleApiProxy(
    request,
    ["posts"],
    techBlogSession,
    withManifest("techblog", async (input, init) => {
      calledUrl = String(input);
      calledInit = init;
      return Response.json({ data: [] });
    }),
  );

  assert.equal(calledUrl, "http://localhost:3000/api/v1/posts?page=2");
  assert.equal(
    new Headers(calledInit?.headers).get("authorization"),
    "Bearer tech-access",
  );
  assert.equal(new Headers(calledInit?.headers).get("cookie"), null);
  assert.equal(new Headers(calledInit?.headers).get("x-private"), null);
  assert.equal(result.response.status, 200);
});

test("project module guard prevents requests to a different project's API", async () => {
  let apiCalls = 0;
  const result = await handleApiProxy(
    new Request("http://admin.test/api/proxy/orders"),
    ["orders"],
    techBlogSession,
    withManifest("techblog", async () => {
      apiCalls += 1;
      return Response.json({});
    }),
  );

  assert.equal(isProjectModuleAllowed("techblog", ["orders"]), false);
  assert.equal(isProjectModuleAllowed("furniture", ["orders"]), true);
  assert.equal(result.response.status, 404);
  assert.equal(apiCalls, 0);
});

test("proxy enforces the active manifest before calling a module API", async () => {
  let apiCalls = 0;
  const result = await handleApiProxy(
    new Request("http://admin.test/api/proxy/posts"),
    ["posts"],
    techBlogSession,
    async (input) => {
      if (String(input).endsWith("/admin/manifest")) {
        return Response.json({
          project: "techblog",
          modules: ["categories"],
        });
      }
      apiCalls += 1;
      return Response.json({});
    },
  );

  assert.equal(result.response.status, 404);
  assert.equal(apiCalls, 0);
});

test("proxy maps API namespaces from the module catalog", () => {
  for (const path of [
    "series",
    "tags",
    "comments",
    "flash-cards-state",
    "topics",
    "settings",
  ]) {
    assert.equal(isProjectModuleAllowed("techblog", [path]), true, path);
    assert.equal(isProjectModuleAllowed("furniture", [path]), false, path);
  }
  for (const path of [
    ["admin", "content-sources"],
    ["admin", "user-roles"],
    ["admin", "permissions"],
    ["admin", "audit"],
    ["admin", "posts"],
    ["admin", "tags"],
    ["admin", "topics"],
    ["admin", "comments"],
    ["admin", "settings"],
  ]) {
    assert.equal(
      isProjectModuleAllowed("techblog", path),
      true,
      path.join("/"),
    );
    assert.equal(
      isProjectModuleAllowed("furniture", path),
      false,
      path.join("/"),
    );
  }
  assert.equal(isProjectModuleAllowed("furniture", ["admin", "categories"]), true);
  assert.equal(isProjectModuleAllowed("furniture", ["health"]), true);
});

test("proxy routes furniture requests only to the furniture backend", async () => {
  let calledUrl = "";
  const result = await handleApiProxy(
    new Request("http://admin.test/api/proxy/orders"),
    ["orders"],
    {
      projectId: "furniture",
      accessToken: "furniture-access",
      refreshToken: "furniture-refresh",
    },
    withManifest("furniture", async (input) => {
      calledUrl = String(input);
      return Response.json({ data: [] });
    }),
  );

  assert.equal(calledUrl, "http://localhost:3000/api/v1/orders");
  assert.equal(result.response.status, 200);
});

test("proxy refreshes once after 401 and retries with the new access token", async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const result = await handleApiProxy(
    new Request("http://admin.test/api/proxy/posts"),
    ["posts"],
    techBlogSession,
    withManifest("techblog", async (input, init) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.endsWith("/auth/refresh")) {
        return Response.json({
          data: { access_token: "new-access", refresh_token: "new-refresh" },
        });
      }
      if (calls.length === 1)
        return Response.json({ message: "expired" }, { status: 401 });
      return Response.json({ data: [{ id: "post-1" }] });
    }),
  );

  assert.equal(calls.length, 3);
  assert.equal(calls[0].url, "http://localhost:3000/api/v1/posts");
  assert.equal(calls[1].url, "http://localhost:3000/api/v1/auth/refresh");
  assert.equal(
    new Headers(calls[1].init?.headers).get("authorization"),
    "Bearer tech-refresh",
  );
  assert.equal(
    new Headers(calls[2].init?.headers).get("authorization"),
    "Bearer new-access",
  );
  assert.deepEqual(result.session, {
    projectId: "techblog",
    accessToken: "new-access",
    refreshToken: "new-refresh",
  });
  assert.equal(result.response.status, 200);
});

test("Furniture refresh uses its versioned endpoint and refresh-token body", async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const result = await handleApiProxy(
    new Request("http://admin.test/api/proxy/orders"),
    ["orders"],
    {
      projectId: "furniture",
      accessToken: "expired-access",
      refreshToken: "furniture-refresh",
    },
    withManifest("furniture", async (input, init) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.endsWith("/auth/refresh-token")) {
        return Response.json({
          accessToken: "fresh-access",
          refreshToken: "fresh-refresh",
        });
      }
      if (url.endsWith("/orders") && calls.length === 1) {
        return Response.json({ message: "expired" }, { status: 401 });
      }
      return Response.json({ data: [] });
    }),
  );

  assert.equal(calls.length, 3);
  assert.equal(
    calls[1].url,
    "http://localhost:3000/api/v1/auth/refresh-token",
  );
  assert.equal(
    new Headers(calls[1].init?.headers).get("content-type"),
    "application/json",
  );
  assert.deepEqual(JSON.parse(String(calls[1].init?.body)), {
    refreshToken: "furniture-refresh",
  });
  assert.equal(
    new Headers(calls[2].init?.headers).get("authorization"),
    "Bearer fresh-access",
  );
  assert.equal(result.response.status, 200);
});

test("proxy clears the session and does not retry when refresh fails", async () => {
  let calls = 0;
  const result = await handleApiProxy(
    new Request("http://admin.test/api/proxy/posts"),
    ["posts"],
    techBlogSession,
    withManifest("techblog", async (input) => {
      calls += 1;
      return String(input).endsWith("/auth/refresh")
        ? Response.json({ message: "refresh expired" }, { status: 401 })
        : Response.json({ message: "access expired" }, { status: 401 });
    }),
  );

  assert.equal(calls, 2);
  assert.equal(result.response.status, 401);
  assert.equal(result.clearSession, true);
});

test("parallel expired requests share a single refresh operation", async () => {
  let refreshCalls = 0;
  const fetcher: typeof fetch = withManifest(
    "techblog",
    async (input, init) => {
      const url = String(input);
      if (url.endsWith("/auth/refresh")) {
        refreshCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 10));
        return Response.json({
          data: {
            access_token: "shared-access",
            refresh_token: "shared-refresh",
          },
        });
      }
      if (url.endsWith("/posts")) {
        return new Headers(init?.headers).get("authorization") ===
          "Bearer tech-access"
          ? Response.json({}, { status: 401 })
          : Response.json({ data: [] });
      }
      return Response.json({}, { status: 404 });
    },
  );

  await Promise.all([
    handleApiProxy(
      new Request("http://admin.test/api/proxy/posts"),
      ["posts"],
      techBlogSession,
      fetcher,
    ),
    handleApiProxy(
      new Request("http://admin.test/api/proxy/posts"),
      ["posts"],
      techBlogSession,
      fetcher,
    ),
  ]);

  assert.equal(refreshCalls, 1);
});

test("proxy preserves multipart content type and body without forwarding cookies", async () => {
  let forwardedHeaders = new Headers();
  let forwardedBody: ArrayBuffer | undefined;
  const formData = new FormData();
  formData.append("file", new Blob(["image-data"]), "avatar.png");
  const request = new Request("http://admin.test/api/proxy/media/upload", {
    method: "POST",
    headers: { Cookie: "admin_session=secret" },
    body: formData,
  });

  await handleApiProxy(
    request,
    ["media", "upload"],
    techBlogSession,
    withManifest("techblog", async (_input, init) => {
      forwardedHeaders = new Headers(init?.headers);
      if (init?.body instanceof ArrayBuffer) forwardedBody = init.body;
      return Response.json({ data: { id: "media-1" } });
    }),
  );

  assert.match(
    forwardedHeaders.get("content-type") || "",
    /^multipart\/form-data; boundary=/,
  );
  assert.equal(forwardedHeaders.get("cookie"), null);
  assert.ok(forwardedBody && forwardedBody.byteLength > 0);
});
