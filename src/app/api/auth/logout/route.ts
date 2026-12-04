import { NextResponse } from "next/server";
import { getProject, PROJECT_AUTH_ADAPTERS } from "@/config/projects";
import { clearSession, getSession } from "@/lib/session";
import { joinUrl } from "@/lib/project-auth";

export async function POST() {
  const session = await getSession();
  if (session) {
    const project = getProject(session.projectId);
    const adapter = PROJECT_AUTH_ADAPTERS[session.projectId];
    try {
      const response = await fetch(
        joinUrl(project.apiUrl, adapter.logoutPath),
        {
          method: "POST",
          headers: { Authorization: `Bearer ${session.refreshToken}` },
          cache: "no-store",
          redirect: "manual",
        },
      );
      if (!response.ok && response.status !== 401) {
        await clearSession();
        return NextResponse.json(
          { message: "Project API could not revoke the session" },
          { status: 502 },
        );
      }
    } catch {
      await clearSession();
      return NextResponse.json(
        { message: "Signed out locally; project API could not be reached" },
        { status: 502 },
      );
    }
  }

  await clearSession();
  return NextResponse.json({ data: { ok: true } });
}
