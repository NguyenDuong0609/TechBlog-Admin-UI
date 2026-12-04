import type { ProjectId } from "@/config/projects";

export interface ProjectSessionState {
  projectId: ProjectId;
  modules: string[];
  home: string | null;
}

export const projectSessionApi = {
  async select(projectId: ProjectId): Promise<ProjectSessionState> {
    return requestProjectSession("POST", { projectId });
  },

  async current(): Promise<ProjectSessionState | null> {
    const response = await fetch("/api/admin-session", {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error("Unable to validate the active project session");
    }
    return parseProjectSession((await response.json()) as unknown);
  },

  async clear(): Promise<void> {
    try {
      await fetch("/api/admin-session", {
        method: "DELETE",
        credentials: "same-origin",
      });
    } catch {
      // Session cleanup must not prevent the client from clearing its state.
    }
  },
};

async function requestProjectSession(
  method: "POST",
  body: { projectId: ProjectId },
): Promise<ProjectSessionState> {
  const response = await fetch("/api/admin-session", {
    method,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = (await response.json()) as unknown;
  if (!response.ok) {
    const message = isRecord(payload) && typeof payload.message === "string"
      ? payload.message
      : "Unable to load the selected project's modules";
    throw new Error(message);
  }
  const session = parseProjectSession(payload);
  if (!session) throw new Error("Invalid project session response");
  return session;
}

function parseProjectSession(value: unknown): ProjectSessionState | null {
  if (
    !isRecord(value) ||
    (value.projectId !== "techblog" && value.projectId !== "furniture") ||
    !Array.isArray(value.modules) ||
    !value.modules.every((module): module is string => typeof module === "string") ||
    (value.home !== null && typeof value.home !== "string")
  ) {
    return null;
  }
  return {
    projectId: value.projectId,
    modules: value.modules,
    home: value.home,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
