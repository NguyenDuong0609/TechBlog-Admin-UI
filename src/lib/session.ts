import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { isProjectId, type ProjectId } from "@/config/projects";

export const SESSION_COOKIE_NAME = "admin_session";
export const PROJECT_COOKIE_NAME = "admin_project";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;
const PROJECT_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const CSRF_COOKIE_NAMES = ["csrf_token", "XSRF-TOKEN"];

export interface AdminSession {
  projectId: ProjectId;
  accessToken: string;
  refreshToken: string;
}

function getSessionSecret(): string {
  const secret =
    process.env.ADMIN_SESSION_SECRET || process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "ADMIN_SESSION_SECRET (or legacy SESSION_SECRET) must be configured with at least 32 characters",
    );
  }
  return secret;
}

export function encodeSession(session: AdminSession): string {
  if (
    !isProjectId(session.projectId) ||
    !session.accessToken ||
    !session.refreshToken
  ) {
    throw new Error("Cannot encode an invalid admin session");
  }

  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  const signature = sign(payload);
  return `${payload}.${signature}`;
}

export function encodeProjectSelection(projectId: ProjectId): string {
  if (!isProjectId(projectId)) {
    throw new Error("Cannot encode an invalid project selection");
  }

  const payload = Buffer.from(JSON.stringify({ projectId })).toString(
    "base64url",
  );
  return `${payload}.${sign(payload)}`;
}

export function decodeProjectSelection(
  value: string | undefined,
): ProjectId | null {
  if (!value) return null;
  const [payload, signature, ...rest] = value.split(".");
  if (!payload || !signature || rest.length > 0) return null;

  let expectedSignature: Buffer;
  try {
    expectedSignature = Buffer.from(sign(payload), "base64url");
  } catch {
    return null;
  }

  const actualSignature = Buffer.from(signature, "base64url");
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    return isRecord(parsed) && isProjectId(parsed.projectId)
      ? parsed.projectId
      : null;
  } catch {
    return null;
  }
}

export function decodeSession(value: string | undefined): AdminSession | null {
  if (!value) return null;
  const [payload, signature, ...rest] = value.split(".");
  if (!payload || !signature || rest.length > 0) return null;

  let expectedSignature: Buffer;
  try {
    expectedSignature = Buffer.from(sign(payload), "base64url");
  } catch {
    return null;
  }

  const actualSignature = Buffer.from(signature, "base64url");
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    if (
      !isRecord(parsed) ||
      !isProjectId(parsed.projectId) ||
      typeof parsed.accessToken !== "string" ||
      typeof parsed.refreshToken !== "string" ||
      !parsed.accessToken ||
      !parsed.refreshToken
    ) {
      return null;
    }

    return {
      projectId: parsed.projectId,
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  return decodeSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}

export async function getProjectSelection(): Promise<ProjectId | null> {
  const cookieStore = await cookies();
  return decodeProjectSelection(cookieStore.get(PROJECT_COOKIE_NAME)?.value);
}

export async function setSession(session: AdminSession): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, encodeSession(session), {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  cookieStore.set(PROJECT_COOKIE_NAME, encodeProjectSelection(session.projectId), {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: PROJECT_MAX_AGE_SECONDS,
  });
}

export async function setProjectSelection(projectId: ProjectId): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(PROJECT_COOKIE_NAME, encodeProjectSelection(projectId), {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: PROJECT_MAX_AGE_SECONDS,
  });
}

export async function clearCsrfCookies(): Promise<void> {
  const cookieStore = await cookies();
  for (const name of CSRF_COOKIE_NAMES) {
    cookieStore.set(name, "", {
      httpOnly: false,
      secure: isSecureCookie(),
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  for (const name of [SESSION_COOKIE_NAME, PROJECT_COOKIE_NAME]) {
    cookieStore.set(name, "", {
      httpOnly: true,
      secure: isSecureCookie(),
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }
}

function sign(payload: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
}

function isSecureCookie(): boolean {
  return (
    process.env.ADMIN_COOKIE_SECURE === "true" ||
    (process.env.ADMIN_COOKIE_SECURE !== "false" &&
      process.env.NODE_ENV === "production")
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
