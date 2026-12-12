export const taskStatuses = ["Новое","В работе","Ожидает","На проверке","Выполнено"] as const;
export const taskPriorities = ["Высокий","Средний","Низкий"] as const;
export type TaskStatus = (typeof taskStatuses)[number];
export type TaskPriority = (typeof taskPriorities)[number];
export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function isTaskDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1900-01-01") return false;
  const d = new Date(value + "T00:00:00Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === value;
}
export function isTaskStatus(value: unknown): value is TaskStatus {
  return taskStatuses.some((s) => s === value);
}
export function isTaskPriority(value: unknown): value is TaskPriority {
  return taskPriorities.some((p) => p === value);
}
export type NewTask = { title: string; priority: TaskPriority; due: string; assigneeId: string };
export function parseNewTask(value: unknown): NewTask | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string,unknown>;
  if (Object.keys(v).some((k)=>!["title","priority","due","assigneeId"].includes(k))) return null;
  if (typeof v.title !== "string" || !v.title.trim() || v.title.trim().length>300 ||
      !isTaskPriority(v.priority) || !isTaskDate(v.due) || !isUuid(v.assigneeId)) return null;
  return {title:v.title.trim(),priority:v.priority,due:v.due,assigneeId:v.assigneeId.toLowerCase()};
}
