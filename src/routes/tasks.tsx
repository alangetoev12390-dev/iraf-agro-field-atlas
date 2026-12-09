import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, Panel, inputCls } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { TaskBoard } from "@/components/TaskBoard";
import { Plus } from "lucide-react";
import { initialTasks, type Task, type Priority, type Status } from "@/lib/demo-data";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Поручения — ИРАФ-АГРО (демо)" },
      { name: "description", content: "Демо канбан-доска поручений руководителя." },
      { property: "og:title", content: "Поручения — ИРАФ-АГРО (демо)" },
      { property: "og:description", content: "Канбан-доска с условными задачами." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Tasks,
});

export function Tasks() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [filter, setFilter] = useState<"Все" | Priority>("Все");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ title: "", priority: "Средний" as Priority, due: "2026-11-10", assignee: "Сотрудник 1" });

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setNotice("Введите название поручения.");
      return;
    }
    setTasks((current) => [...current, { id: Math.max(0, ...current.map((task) => task.id)) + 1, status: "Новое", ...form, title: form.title.trim() }]);
    setFilter("Все");
    setNotice(`Добавлено: ${form.title.trim()}`);
    setForm({ ...form, title: "" });
  };
  const move = (id: number, status: Status) => setTasks((current) => current.map((task) => task.id === id ? { ...task, status } : task));
  const visible = tasks.filter((task) => filter === "Все" || task.priority === filter);

  return (
    <>
      <PageHeader title="Поручения" subtitle="Задачи хранятся только в этой вкладке браузера и сбрасываются при перезагрузке. Уведомления не отправляются." />
      <Panel title="Новое поручение" className="mb-4">
        <form onSubmit={add} className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_auto_auto_auto_auto]">
          <label className="flex min-w-0 flex-col gap-1 text-xs font-medium sm:col-span-2 xl:col-span-1">Название
            <input required className={inputCls + " w-full min-w-0"} placeholder="Что нужно сделать?" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-xs font-medium">Приоритет
            <select className={inputCls + " w-full min-w-0"} value={form.priority} onChange={(e) => {
              const priority = (["Высокий", "Средний", "Низкий"] as const).find((p) => p === e.target.value);
              if (priority) setForm({ ...form, priority });
            }}>
              {["Высокий", "Средний", "Низкий"].map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-xs font-medium">Срок
            <input required type="date" className={inputCls + " w-full min-w-0"} value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-xs font-medium">Исполнитель
            <select className={inputCls + " w-full min-w-0"} value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })}>
              {[1, 2, 3, 4].map((n) => <option key={n}>Сотрудник {n}</option>)}
            </select>
          </label>
          <Button type="submit" className="h-11 self-end px-5"><Plus />Добавить</Button>
        </form>
        <p role="status" aria-live="polite" className="mt-2 break-words text-sm text-muted-foreground">{notice}</p>
      </Panel>
      <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Фильтр по приоритету">
        <span className="text-sm text-muted-foreground">Приоритет:</span>
        {(["Все", "Высокий", "Средний", "Низкий"] as const).map((p) => (
          <Button type="button" key={p} aria-pressed={filter === p} onClick={() => setFilter(p)} variant={filter === p ? "default" : "outline"} className="h-11 px-3">{p}</Button>
        ))}
      </div>
      <TaskBoard tasks={visible} onMove={move} />
    </>
  );
}
