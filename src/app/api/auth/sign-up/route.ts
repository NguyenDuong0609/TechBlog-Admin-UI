import { NextResponse } from "next/server";
import {
    getProject,
    isProjectId,
    PROJECT_AUTH_ADAPTERS,
} from "@/config/projects";
import { joinProjectApiUrl } from "@/lib/project-auth";
import { getProjectSelection, setSession } from "@/lib/session";

interface SignUpBody {
    projectId?: unknown;
    first_name?: unknown;
    last_name?: unknown;
    email?: unknown;
    password?: unknown;
    username?: unknown;
}

export async function POST(request: Request) {
    let body: SignUpBody;
    try {
        body = (await request.json()) as SignUpBody;
    } catch {
        return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
    }

    if (!isProjectId(body.projectId)) {
        return NextResponse.json({ message: "Invalid projectId" }, { status: 400 });
    }
    const selectedProjectId = await getProjectSelection();
    if (!selectedProjectId) {
        return NextResponse.json(
            { message: "Select a site before creating an account" },
            { status: 400 },
        );
    }
    if (selectedProjectId !== body.projectId) {
        return NextResponse.json(
            { message: "Sign-up project does not match the selected site" },
            { status: 400 },
        );
    }
    if (
        typeof body.first_name !== "string" ||
        typeof body.last_name !== "string" ||
        typeof body.email !== "string" ||
        typeof body.password !== "string"
    ) {
        return NextResponse.json(
            { message: "Name, email, and password are required" },
            { status: 400 },
        );
    }

    const project = getProject(selectedProjectId);
    const adapter = PROJECT_AUTH_ADAPTERS[selectedProjectId];
    let upstream: Response;
    try {
        upstream = await fetch(
            joinProjectApiUrl(project, adapter.signUpPath),
            {
                method: "POST",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({
                    first_name: body.first_name,
                    last_name: body.last_name,
                    email: body.email,
                    password: body.password,
                    ...(typeof body.username === "string" ? { username: body.username } : {}),
                }),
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

    const text = await upstream.text();
    let payload: unknown;
    try {
        payload = text ? (JSON.parse(text) as unknown) : null;
    } catch {
        payload = null;
    }

    if (!upstream.ok) {
        return new Response(text, {
            status: upstream.status,
            headers: {
                "Content-Type": upstream.headers.get("content-type") || "application/json",
            },
        });
    }

    const tokens = adapter.mapLoginResponse(payload);
    if (!tokens) {
        return NextResponse.json(
            { message: "Project API returned an invalid sign-up response" },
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
