import { NextResponse, type NextRequest } from "next/server";
import { PROJECT_MODULES, type ProjectId } from "./src/modules/project-modules";

const SESSION_COOKIE_NAME = "admin_session";

const ROUTES: ReadonlyArray<{ prefix: string; module: string }> = [
  { prefix: "/admin/dashboard", module: "dashboard" },
  { prefix: "/admin/posts", module: "posts" },
  { prefix: "/admin/categories", module: "categories" },
  { prefix: "/admin/users", module: "users" },
  { prefix: "/admin/notifications", module: "notifications" },
  { prefix: "/admin/products", module: "products" },
  { prefix: "/admin/orders", module: "orders" },
  { prefix: "/admin/reports", module: "reports" },
  { prefix: "/admin/customers", module: "customers" },
];

export async function middleware(request: NextRequest) {
  const session = await readSession(request);
  if (!session) {
    const login = new URL("/auth/sign-in", request.url);
    login.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }

  const pathname = request.nextUrl.pathname;
  if (pathname === "/admin/forbidden") return NextResponse.next();
  if (pathname === "/admin") {
    return NextResponse.redirect(new URL("/admin/dashboard", request.url));
  }
  const route = ROUTES.find(
    ({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  const modules: readonly string[] = PROJECT_MODULES[session.projectId];
  if (!route || !modules.includes(route.module)) {
    return NextResponse.redirect(new URL("/admin/forbidden", request.url));
  }

  return NextResponse.next();
}

async function readSession(
  request: NextRequest,
): Promise<{ projectId: ProjectId } | null> {
  const value = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const projectId = await verifySessionCookie(value, process.env.SESSION_SECRET);
  return projectId ? { projectId } : null;
}

export async function verifySessionCookie(
  value: string | undefined,
  secret: string | undefined,
): Promise<ProjectId | null> {
  if (!value || !secret || secret.length < 32) return null;
  const [encodedPayload, encodedSignature, ...rest] = value.split(".");
  if (!encodedPayload || !encodedSignature || rest.length > 0) return null;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      toArrayBuffer(decodeBase64Url(encodedSignature)),
      new TextEncoder().encode(encodedPayload),
    );
    if (!valid) return null;

    const payload = JSON.parse(
      new TextDecoder().decode(decodeBase64Url(encodedPayload)),
    ) as { projectId?: unknown };
    if (
      payload.projectId !== "techblog" &&
      payload.projectId !== "furniture"
    ) {
      return null;
    }

    return payload.projectId;
  } catch {
    return null;
  }
}

function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new Uint8Array(bytes.byteLength);
  buffer.set(bytes);
  return buffer.buffer;
}

export const config = {
  matcher: ["/admin/:path*"],
};
