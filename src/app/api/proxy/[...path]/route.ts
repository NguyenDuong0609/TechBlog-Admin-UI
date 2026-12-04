import { clearSession, getSession, setSession } from "@/lib/session";
import { handleApiProxy } from "@/lib/proxy-handler";

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

async function handle(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  const session = await getSession();
  if (!session) {
    await clearSession();
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { path } = await context.params;
  const result = await handleApiProxy(request, path, session);
  if (result.clearSession) {
    await clearSession();
  } else if (result.session) {
    await setSession(result.session);
  }
  return result.response;
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
