import { createFileRoute, Link } from "@tanstack/react-router";
import { Kpi, PageHeader, Panel, Pill } from "@/components/ui-kit";
import { initialTasks, fields, harvest, finance, TODAY, fmtDate } from "@/lib/demo-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Кабинет руководителя — ИРАФ-АГРО (демо)" },
      { name: "description", content: "Тестовая панель руководителя ИРАФ-АГРО с демо-данными." },
      { property: "og:title", content: "Кабинет руководителя — ИРАФ-АГРО (демо)" },
      { property: "og:description", content: "Прототип управленческой панели с вымышленными данными." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const open = initialTasks.filter((t) => t.status !== "Выполнено");
  const overdue = open.filter((t) => t.due < TODAY);
  const urgent = open.filter((t) => t.priority === "Высокий");
  const area = fields.reduce((s, f) => s + f.area, 0);
  const totalHarvest = harvest.reduce((s, h) => s + h.harvest, 0);
  const last = finance[finance.length - 1]!;
  return (
    <>
      <PageHeader title="Кабинет руководителя" subtitle="Обзор ключевых показателей на условную дату 29.10.2026" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Земельный фонд" value={`${area.toFixed(0)} га`} hint={`${fields.length} условных участков`} />
        <Kpi label="Убрано за неделю" value={`${totalHarvest} т`} hint="кукуруза" tone="good" />
        <Kpi label="Открытые поручения" value={String(open.length)} hint={`${urgent.length} высокого приоритета`} tone="warn" />
        <Kpi label="Просрочено" value={String(overdue.length)} hint="требуют внимания" tone="bad" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Срочные и просроченные задачи" extra={<Link to="/tasks" className="text-sm font-medium text-primary hover:underline">Все поручения →</Link>}>
          <ul className="divide-y">
            {[...overdue, ...urgent.filter((t) => !overdue.includes(t))].map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{t.title}</div>
                  <div className="text-xs text-muted-foreground">{t.assignee} · срок {fmtDate(t.due)}</div>
                </div>
                {t.due < TODAY ? <Pill tone="bad">Просрочено</Pill> : <Pill tone="warn">Срочно</Pill>}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Сводка">
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div><dt className="text-muted-foreground">Влажность зерна (посл.)</dt><dd className="text-lg font-semibold">{harvest[harvest.length - 1]!.moisture}%</dd></div>
            <div><dt className="text-muted-foreground">Отгружено за неделю</dt><dd className="text-lg font-semibold">{harvest.reduce((s, h) => s + h.shipped, 0)} т</dd></div>
            <div><dt className="text-muted-foreground">Доходы, октябрь</dt><dd className="text-lg font-semibold">{last.income} млн ₽</dd></div>
            <div><dt className="text-muted-foreground">Расходы, октябрь</dt><dd className="text-lg font-semibold">{last.expense} млн ₽</dd></div>
          </dl>
          <p className="mt-4 text-xs text-muted-foreground">Все показатели вымышлены и служат только для демонстрации.</p>
        </Panel>
      </div>
    </>
  );
}
