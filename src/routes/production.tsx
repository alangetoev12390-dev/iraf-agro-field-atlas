import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Kpi, PageHeader, Panel, thCls, tdCls } from "@/components/ui-kit";
import { harvest } from "@/lib/demo-data";

export const Route = createFileRoute("/production")({
  head: () => ({
    meta: [
      { title: "Производство — ИРАФ-АГРО (демо)" },
      { name: "description", content: "Демо-данные по уборке кукурузы, сушке и складу." },
      { property: "og:title", content: "Производство — ИРАФ-АГРО (демо)" },
      { property: "og:description", content: "Уборка, влажность, сушилка, склад — вымышленные цифры." },
    ],
  }),
  component: Production,
});

function Production() {
  const h = harvest.reduce((s, x) => s + x.harvest, 0);
  const sh = harvest.reduce((s, x) => s + x.shipped, 0);
  return (
    <>
      <PageHeader title="Производство" subtitle="Кукуруза на зерно · уборочная кампания (все цифры ДЕМО)" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Убрано, 7 дней" value={`${h} т`} hint="поступление на ток" tone="good" />
        <Kpi label="Средняя влажность" value={`${(harvest.reduce((s, x) => s + x.moisture, 0) / harvest.length).toFixed(1)}%`} hint="при приёмке" tone="warn" />
        <Kpi label="Сушилка" value="78%" hint="загрузка, 42 т/ч" />
        <Kpi label="Остаток на складе" value={`${1850 + h - sh} т`} hint="сухое зерно" />
      </div>
      <Panel title="Поступление и отгрузка зерна, т (ДЕМО)" className="mt-4">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={harvest}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" fontSize={12} /><YAxis fontSize={12} />
              <Tooltip /><Legend />
              <Bar dataKey="harvest" name="Поступление" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="shipped" name="Отгрузка" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <Panel title="Журнал по дням (ДЕМО)" className="mt-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px]">
            <thead className="border-b bg-muted/60"><tr>
              <th className={thCls}>Дата</th><th className={thCls + " text-right"}>Поступило, т</th><th className={thCls + " text-right"}>Влажность, %</th><th className={thCls + " text-right"}>Отгружено, т</th>
            </tr></thead>
            <tbody className="divide-y">
              {harvest.map((x) => (
                <tr key={x.day}><td className={tdCls}>{x.day}.2026</td><td className={tdCls + " text-right tabular-nums"}>{x.harvest}</td>
                  <td className={tdCls + " text-right tabular-nums"}>{x.moisture}</td><td className={tdCls + " text-right tabular-nums"}>{x.shipped}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
