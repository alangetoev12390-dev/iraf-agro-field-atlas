import type { Role } from "../../security/policy";
export type StaffRow = { userId: string; displayName: string; role: Role; active: boolean };
export type StaffEdit = { kind: "role"; role: Exclude<Role, "owner"> } | { kind: "active"; active: boolean };
export const staffRoleLabels: Readonly<Record<Role, string>> = {
  owner: "Собственник", chief_accountant: "Главный бухгалтер", document_clerk: "Документовед",
  assistant: "Помощник", employee: "Сотрудник",
};
export function filterStaff(rows: readonly StaffRow[], search: string, status: "all" | "active" | "inactive"): StaffRow[] {
  const q = search.trim().toLocaleLowerCase("ru");
  return rows.filter((row) =>
    (status === "all" || (status === "active" ? row.active : !row.active)) &&
    (row.displayName.toLocaleLowerCase("ru").includes(q) || staffRoleLabels[row.role].toLocaleLowerCase("ru").includes(q))
  );
}
export function canEditStaff(row: StaffRow, ownerId: string, edit: StaffEdit): boolean {
  if (!ownerId || row.role === "owner" || row.userId.toLowerCase() === ownerId.toLowerCase()) return false;
  if (edit.kind === "active") return typeof edit.active === "boolean" && row.active !== edit.active;
  if (edit.kind === "role") return Object.hasOwn(staffRoleLabels, edit.role) && String(edit.role) !== "owner" && row.role !== edit.role;
  return false;
}
