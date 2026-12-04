import { NextResponse } from "next/server";
import {
  getProjectHome,
  isProjectId,
} from "@/config/projects";
import {
  clearCsrfCookies,
  clearSession,
  getProjectSelection,
  getSession,
  setProjectSelection,
} from "@/lib/session";
import { getProjectModules } from "@/lib/server/project-modules";

export async function GET() {
  const session = await getSession();
  const projectId = session?.projectId ?? await getProjectSelection();
  if (!projectId) {
    return NextResponse.json({ projectId: null, modules: [] });
  }

  const modules = await getProjectModules(projectId);
  return NextResponse.json({
    projectId,
    modules,
    home: getProjectHome(projectId, modules),
  });
}

export async function POST(request: Request) {
  let body: { projectId?: unknown };
  try {
    body = (await request.json()) as { projectId?: unknown };
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  if (!isProjectId(body.projectId)) {
    return NextResponse.json({ message: "Invalid projectId" }, { status: 400 });
  }

  await setProjectSelection(body.projectId);
  await clearCsrfCookies();
  const modules = await getProjectModules(body.projectId);
  if (modules.length === 0) {
    return NextResponse.json(
      { message: "The selected project has no available modules" },
      { status: 403 },
    );
  }

  return NextResponse.json({
    projectId: body.projectId,
    modules,
    home: getProjectHome(body.projectId, modules),
  });
}

export async function DELETE() {
  await clearSession();
  return NextResponse.json({ ok: true });
}
