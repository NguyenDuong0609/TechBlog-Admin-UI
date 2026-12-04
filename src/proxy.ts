import { NextResponse, type NextRequest } from "next/server";
import {
  getModuleFromPath,
  getProjectHome,
  type ProjectId,
} from "@/config/projects";
import { getProjectModules } from "@/lib/server/project-modules";
import { decodeSession, SESSION_COOKIE_NAME } from "@/lib/session";

export async function proxy(request: NextRequest) {
  const session = decodeSession(
    request.cookies.get(SESSION_COOKIE_NAME)?.value,
  );
  if (!session) {
    const login = new URL("/auth/sign-in", request.url);
    login.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }

  const pathname = request.nextUrl.pathname;
  if (pathname === "/admin/forbidden") return NextResponse.next();

  const modules = await getProjectModules(session.projectId);
  const redirectPath = getModuleRedirect(pathname, session.projectId, modules);
  if (redirectPath) {
    return NextResponse.redirect(new URL(redirectPath, request.url));
  }
  return NextResponse.next();
}

export function getModuleRedirect(
  pathname: string,
  projectId: ProjectId,
  modules: readonly string[],
): string | null {
  if (pathname === "/admin/forbidden") return null;
  const home = getProjectHome(projectId, modules);
  if (!home) return "/auth/sign-in";
  const moduleKey = getModuleFromPath(pathname);
  return pathname === "/admin" || !moduleKey || !modules.includes(moduleKey)
    ? home
    : null;
}

export const config = {
  matcher: ["/admin/:path*"],
};
