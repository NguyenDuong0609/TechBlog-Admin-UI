import assert from "node:assert/strict";
import test from "node:test";
import {
  decodeProjectSelection,
  encodeProjectSelection,
} from "../src/lib/session";

process.env.ADMIN_SESSION_SECRET = "test-session-secret-with-at-least-32-chars";

test("project selection cookie is signed and validates its project id", () => {
  const cookie = encodeProjectSelection("furniture");
  assert.equal(decodeProjectSelection(cookie), "furniture");
  assert.equal(decodeProjectSelection(`${cookie.slice(0, -1)}x`), null);
  assert.equal(decodeProjectSelection("not-a-signed-cookie"), null);
  assert.equal(decodeProjectSelection(undefined), null);
});
