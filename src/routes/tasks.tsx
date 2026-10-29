import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, Panel, Pill, inputCls } from "@/components/ui-kit";
import { initialTasks, statuses, TODAY, fmtDate, type Task, type Priority, type Status } from "@/lib/demo-data";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Поручения — ИРАФ-АГРО (демо)" },
      { name: "description", content: "Демо канбан-доска поручений руководителя." },
      { property: "og:title", content: "Поручения — ИРАФ-АГРО (демо)" },
      { property: "og:description", content: "Канбан-доска с условными задачами." },
    ],
  }),
  component: Tasks,
});

const prTone = { Высокий: "bad", Средний: "warn", Низкий: "muted" } as const;

function Tasks() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [filter, setFilter] = useState<"Все" | Priority>("Все");
  const [form, setForm] = useState({ title: "", priority: "Средний" as Priority, due: "2026-11-10", assignee: "Сотрудник 1" });

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setTasks((t) => [...t, { id: Date.now(), status: "Новое", ...form, title: form.title.trim() }]);
    setForm({ ...form, title: "" });
  };
  const move = (id: number, status: Status) => setTasks((t) => t.map((x) => (x.id === id ? { ...x, status } : x)));
  const visible = tasks.filter((t) => filter === "Все" || t.priority === filter);

  return (
    <>
      <PageHeader title="Поручения" subtitle="Задачи хранятся только в этой вкладке браузера и сбрасываются при перезагрузке. Уведомления не отправляются." />
      <Panel title="Новое поручение" className="mb-4">
        <form onSubmit={add} className="grid gap-2 md:grid-cols-[1fr_auto_auto_auto_auto]">
          <input className={inputCls} placeholder="Что нужно сделать?" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <select className={inputCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
            {["Высокий", "Средний", "Низкий"].map((p) => <option key={p}>{p}</option>)}
          </select>
          <input type="date" className={inputCls} value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} />
          <select className={inputCls} value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })}>
            {[1, 2, 3, 4].map((n) => <option key={n}>Сотрудник {n}</option>)}
          </select>
          <button className="h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Добавить</button>
        </form>
      </Panel>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Приоритет:</span>
        {(["Все", "Высокий", "Средний", "Низкий"] as const).map((p) => (
          <button key={p} onClick={() => setFilter(p)}
            className={"h-9 rounded-full border px-4 text-sm " + (filter === p ? "border-primary bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted")}>{p}</button>
        ))}
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {statuses.map((s) => {
          const col = visible.filter((t) => t.status === s);
          return (
            <div key={s} className="w-72 shrink-0 rounded-xl bg-muted p-3">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold">{s}</h3><span className="text-xs text-muted-foreground">{col.length}</span>
              </div>
              <div className="flex flex-col gap-2">
                {col.map((t) => {
                  const late = t.due < TODAY && t.status !== "Выполнено";
                  return (
                    <div key={t.id} className="rounded-lg border bg-card p-3 shadow-sm">
                      <div className="text-sm font-medium">{t.title}</div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <Pill tone={prTone[t.priority]}>{t.priority}</Pill>
                        <Pill tone={late ? "bad" : "muted"}>{late ? "Просрочено " : "до "}{fmtDate(t.due)}</Pill>
                      </div>
                      <div className="mt-2 text-xs text-muted-foreground">{t.assignee}</div>
                      <select aria-label="Сменить статус" className="mt-2 h-9 w-full rounded-md border bg-background px-2 text-xs" value={t.status} onChange={(e) => move(t.id, e.target.value as Status)}>
                        {statuses.map((x) => <option key={x}>{x}</option>)}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
