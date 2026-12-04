export const PROJECT_MODULES = {
  techblog: ["dashboard", "posts", "categories", "users", "notifications"],
  furniture: ["dashboard", "products", "orders", "reports", "customers"],
} as const;

export type ProjectId = keyof typeof PROJECT_MODULES;
export type ModuleKey = (typeof PROJECT_MODULES)[ProjectId][number];
