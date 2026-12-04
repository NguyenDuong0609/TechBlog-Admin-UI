import { useAuthStore } from "@/store/auth.store";

export function projectQueryKey(parts: readonly unknown[]): readonly unknown[] {
  const projectId = useAuthStore.getState().projectId ?? "unauthenticated";
  return [projectId, ...parts];
}
