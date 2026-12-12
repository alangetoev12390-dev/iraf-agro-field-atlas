import { useState } from "react";
import type { Role } from "../../security/policy";
import { staffRoleLabels, filterStaff, canEditStaff, type StaffRow, type StaffEdit } from "./staff-model";

type Props = {
  employees: readonly StaffRow[];
  ownerId: string;
  onChange?: (id: string, edit: StaffEdit) => Promise<StaffRow>;
};

// Unpublished view. Supply rows only from an authorized server loader.
// UI checks are not authorization; server must independently validate every mutation.
export function StaffAdminPanel({ employees, ownerId, onChange }: Props) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [pending, setPending] = useState<{ row: StaffRow; edit: StaffEdit } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [updated, setUpdated] = useState<Record<string, StaffRow>>({});
  const rows = employees.map((row) => updated[row.userId] ?? row);
  const visible = filterStaff(rows, search, status);
  async function confirmChange() {
    if (!pending || !onChange || busy || !canEditStaff(pending.row, ownerId, pending.edit)) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await onChange(pending.row.userId, pending.edit);
      if (result.userId !== pending.row.userId || result.role === "owner") throw new Error("Invalid response");
      setUpdated((old) => ({ ...old, [result.userId]: result }));
      setPending(null);
      setMessage("Изменение сохранено сервером. Предыдущие сессии сотрудника отозваны.");
    } catch {
      setMessage("Не удалось подтвердить сохранение. Обновите список перед повторной попыткой.");
      setPending(null);
    } finally { setBusy(false); }
  }
  const locked = !onChange || busy || pending !== null;
  return (
    <section aria-labelledby="staff-title" className="space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">ИРАФ-АГРО · Безопасность</p>
        <h1 id="staff-title" className="mt-1 text-2xl font-semibold">Сотрудники и права доступа</h1>
        <p className="text-sm text-muted-foreground">Управление доступом только для собственника.</p>
      </header>
      {!onChange && <p role="status" className="rounded-lg border bg-secondary p-3 text-sm">Предпросмотр: серверные операции отключены.</p>}
      <div className="grid grid-cols-3 gap-2">
        {[[ "Всего в списке", rows.length ],[ "Активные", rows.filter((r) => r.active).length ],[ "Отключены", rows.filter((r) => !r.active).length ]].map(([label,value]) =>
          <div key={label} className="rounded-xl border bg-card p-3"><div className="text-xs text-muted-foreground">{label}</div><div className="mt-1 text-xl font-semibold text-primary">{value}</div></div>
        )}
      </div>
      <div className="flex flex-wrap gap-3">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">Поиск сотрудника
          <input className="rounded-lg border bg-card px-3 py-2" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Имя или роль" />
        </label>
        <label className="flex flex-col gap-1 text-sm">Статус
          <select className="rounded-lg border bg-card px-3 py-2" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="all">Все</option><option value="active">Активные</option><option value="inactive">Отключены</option>
          </select>
        </label>
      </div>
      <div className="divide-y rounded-xl border bg-card">
        {visible.length === 0 && <p className="p-4 text-sm text-muted-foreground">Сотрудники не найдены.</p>}
        {visible.map((row) => {
          const editable = row.role !== "owner" && row.userId !== ownerId;
          return <article key={row.userId} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0"><p className="break-words font-medium">{row.displayName}</p><p className="text-xs text-muted-foreground">{row.active ? "Активен" : "Доступ отключён"}{!editable ? " · защищённая запись" : ""}</p></div>
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label={"Роль: " + row.displayName} className="max-w-full rounded-lg border bg-background px-2 py-2 text-sm" value={row.role} disabled={locked || !editable} onChange={(e) => {
                const edit: StaffEdit = { kind: "role", role: e.target.value as Exclude<Role,"owner"> };
                if (canEditStaff(row, ownerId, edit)) setPending({ row, edit });
              }}>
                {Object.entries(staffRoleLabels).filter(([role]) => role !== "owner" || row.role === "owner").map(([role,label]) => <option key={role} value={role}>{label}</option>)}
              </select>
              <button type="button" className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50" disabled={locked || !editable} onClick={() => setPending({row, edit:{kind:"active", active:!row.active}})}>{row.active ? "Отключить" : "Включить"}</button>
            </div>
          </article>;
        })}
      </div>
      {pending && <section aria-labelledby="staff-confirm" className="rounded-xl border border-accent bg-card p-4">
        <h2 id="staff-confirm" className="font-semibold">Подтвердите изменение доступа</h2>
        <p className="mt-2 text-sm">{pending.row.displayName}: {pending.edit.kind === "role" ? staffRoleLabels[pending.edit.role] : pending.edit.active ? "включить доступ" : "отключить доступ"}. Текущие сессии будут отозваны.</p>
        <div className="mt-3 flex gap-2">
          <button type="button" disabled={busy} onClick={() => setPending(null)} className="rounded-lg border px-3 py-2">Отмена</button>
          <button type="button" disabled={busy} onClick={confirmChange} className="rounded-lg bg-primary px-3 py-2 text-primary-foreground disabled:opacity-50">{busy ? "Сохранение…" : "Подтвердить"}</button>
        </div>
      </section>}
      <p role="status" className="text-sm text-muted-foreground">{message}</p>
    </section>
  );
}
