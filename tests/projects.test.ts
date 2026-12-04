import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { getProject, isProjectId } from "../src/config/projects";
import { decodeSession, encodeSession } from "../src/lib/session";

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
    "categories",
    "users",
    "notifications",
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
