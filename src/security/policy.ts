// Server-side policy foundation. Only construct Principal from verified identity
// and trusted membership records, never from browser input.
export const COMPANY = "iraf-agro" as const;
export const roles = ["owner", "chief_accountant", "document_clerk", "assistant", "employee"] as const;
export type Role = (typeof roles)[number];
export const actions = [
  "dashboard.read", "land.read", "land.write", "documents.read", "documents.write",
  "finance.read", "finance.write", "production.read", "production.write",
  "tasks.read", "tasks.manage", "tasks.status", "access.manage",
] as const;
export type Action = (typeof actions)[number];
export type Principal = { userId: string; companyId: string; role: Role; active: boolean };
export type Resource = { companyId: string; assigneeId?: string };

const permissions: Record<Role, readonly Action[]> = {
  owner: actions,
  chief_accountant: [
    "dashboard.read", "land.read", "land.write", "documents.read", "documents.write",
    "finance.read", "finance.write", "production.read", "tasks.read", "tasks.manage", "tasks.status",
  ],
  document_clerk: ["land.read", "land.write", "documents.read", "documents.write", "tasks.read", "tasks.status"],
  assistant: ["tasks.read", "tasks.manage", "tasks.status"],
  employee: ["tasks.read", "tasks.status"],
};

export function canAccess(principal: Principal | null, action: Action, resource: Resource): boolean {
  if (!principal || principal.active !== true || !principal.userId ||
    principal.companyId !== COMPANY || resource.companyId !== COMPANY ||
    !roles.includes(principal.role) || !actions.includes(action)) return false;
  if (!permissions[principal.role].includes(action)) return false;
  if ((principal.role === "employee" || principal.role === "document_clerk") &&
      (action === "tasks.read" || action === "tasks.status")) {
    return resource.assigneeId === principal.userId;
  }
  return true;
}
