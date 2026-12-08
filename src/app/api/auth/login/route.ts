import { NextResponse } from "next/server";
import {
  getProject,
  isProjectId,
  PROJECT_AUTH_ADAPTERS,
} from "@/config/projects";
import { getProjectSelection, setSession } from "@/lib/session";
import { joinProjectApiUrl } from "@/lib/project-auth";

interface LoginBody {
  projectId?: unknown;
  email?: unknown;
  password?: unknown;
  twoFactorCode?: unknown;
}

export async function POST(request: Request) {
  let body: LoginBody;
  try {
    body = (await request.json()) as LoginBody;
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  if (!isProjectId(body.projectId)) {
    return NextResponse.json({ message: "Invalid projectId" }, { status: 400 });
  }
  const selectedProjectId = await getProjectSelection();
  if (!selectedProjectId) {
    return NextResponse.json(
      { message: "Select a site before signing in" },
      { status: 400 },
    );
  }
  if (selectedProjectId !== body.projectId) {
    return NextResponse.json(
      { message: "Login project does not match the selected site" },
      { status: 400 },
    );
  }
  if (
    typeof body.email !== "string" ||
    typeof body.password !== "string" ||
    !body.email.trim() ||
    !body.password
  ) {
    return NextResponse.json(
      { message: "Email and password are required" },
      { status: 400 },
    );
  }
  if (
    body.twoFactorCode !== undefined &&
    typeof body.twoFactorCode !== "string"
  ) {
    return NextResponse.json(
      { message: "twoFactorCode must be a string" },
      { status: 400 },
    );
  }

  const project = getProject(selectedProjectId);
  const adapter = PROJECT_AUTH_ADAPTERS[selectedProjectId];
  const isFurniture = selectedProjectId === "furniture";
  const payload = {
    email: body.email.trim(),
    password: body.password,
    ...(typeof body.twoFactorCode === "string" && body.twoFactorCode
      ? isFurniture
        ? { token: body.twoFactorCode }
        : { twoFactorCode: body.twoFactorCode }
      : {}),
  };

  let upstream: Response;
  try {
    upstream = await fetch(
      joinProjectApiUrl(project, adapter.loginPath),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        cache: "no-store",
        redirect: "manual",
      },
    );
  } catch {
    return NextResponse.json(
      { message: "Unable to reach the selected project's API" },
      { status: 502 },
    );
  }

  const upstreamBody = await readResponseBody(upstream);
  if (!upstream.ok) {
    return new Response(upstreamBody.text, {
      status: upstream.status,
      headers: { "Content-Type": upstreamBody.contentType },
    });
  }

  const data = unwrapResponse(upstreamBody.json);
  if (
    isRecord(data) &&
    (data.requiresTwoFactor === true || data.requires2FA === true)
  ) {
    return NextResponse.json({
      data: {
        requiresTwoFactor: true,
        ...(typeof data.challengeToken === "string"
            ? { challengeToken: data.challengeToken }
            : {}),
      },
    });
  }

  const tokens = adapter.mapLoginResponse(upstreamBody.json);
  if (!tokens) {
    return NextResponse.json(
      { message: "Project API returned an invalid login response" },
      { status: 502 },
    );
  }

  await setSession({
    projectId: selectedProjectId,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
  return NextResponse.json({ data: { ok: true } });
}

async function readResponseBody(response: Response): Promise<{
  text: string;
  json: unknown;
  contentType: string;
}> {
  const text = await response.text();
  let json: unknown = null;
  try {
    json = text ? (JSON.parse(text) as unknown) : null;
  } catch {
    json = null;
  }
  return {
    text:
      text ||
      JSON.stringify({ message: "Project API returned an empty response" }),
    json,
    contentType: response.headers.get("content-type") || "application/json",
  };
}

function unwrapResponse(payload: unknown): unknown {
  return isRecord(payload) && "data" in payload ? payload.data : payload;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
