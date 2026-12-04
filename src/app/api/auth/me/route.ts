import { NextResponse } from "next/server";
import { clearSession, getSession, setSession } from "@/lib/session";
import { fetchProjectUser } from "@/lib/project-auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    await clearSession();
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const result = await fetchProjectUser(session);
  if (!result.user || !result.session) {
    await clearSession();
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  if (result.session.accessToken !== session.accessToken) {
    await setSession(result.session);
  }

  return NextResponse.json({ data: result.user });
}
