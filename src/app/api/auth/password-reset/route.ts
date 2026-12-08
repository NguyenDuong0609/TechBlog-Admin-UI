import { NextResponse } from "next/server";
import {
    getProject,
    isProjectId,
    PROJECT_AUTH_ADAPTERS,
} from "@/config/projects";
import { joinProjectApiUrl } from "@/lib/project-auth";

interface PasswordResetBody {
    projectId?: unknown;
    action?: unknown;
    email?: unknown;
    token?: unknown;
    password?: unknown;
}

export async function POST(request: Request) {
    let body: PasswordResetBody;
    try {
        body = (await request.json()) as PasswordResetBody;
    } catch {
        return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
    }
    if (!isProjectId(body.projectId)) {
        return NextResponse.json({ message: "Invalid projectId" }, { status: 400 });
    }

    const project = getProject(body.projectId);
    const adapter = PROJECT_AUTH_ADAPTERS[body.projectId];
    let path: string;
    let payload: Record<string, string>;
    if (body.action === "request" && typeof body.email === "string" && body.email.trim()) {
        path = adapter.passwordResetRequestPath;
        payload = { email: body.email.trim() };
    } else if (
        body.action === "confirm" &&
        typeof body.token === "string" &&
        typeof body.password === "string"
    ) {
        path = adapter.passwordResetConfirmPath;
        payload =
            body.projectId === "furniture"
                ? {
                    token: body.token,
                    newPassword: body.password,
                    confirmPassword: body.password,
                }
                : { token: body.token, password: body.password };
    } else {
        return NextResponse.json(
            { message: "Invalid password reset request" },
            { status: 400 },
        );
    }

    let upstream: Response;
    try {
        upstream = await fetch(joinProjectApiUrl(project, path), {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload),
            cache: "no-store",
            redirect: "manual",
        });
    } catch {
        return NextResponse.json(
            { message: "Unable to reach the selected project's API" },
            { status: 502 },
        );
    }

    return new Response(upstream.body, {
        status: upstream.status,
        headers: {
            "Content-Type": upstream.headers.get("content-type") || "application/json",
        },
    });
}
