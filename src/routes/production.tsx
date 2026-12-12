import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Kpi, PageHeader, Panel, thCls, tdCls } from "@/components/ui-kit";
import { harvest } from "@/lib/demo-data";
import { grainAtMoisture, weightedMoisture } from "@/lib/grain-balance";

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
  const targetMoisture = 14; // DEMO assumption, not an approved real storage target.
  const dryEquivalent = harvest.reduce((sum, row) => sum + grainAtMoisture(row.harvest, row.moisture, targetMoisture), 0);
  const moisture = weightedMoisture(harvest);
  return (
    <>
      <PageHeader title="Производство" subtitle="Кукуруза на зерно · уборочная кампания (все цифры ДЕМО)" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Убрано, 7 дней" value={`${h} т`} hint="поступление на ток" tone="good" />
        <Kpi label="Средняя влажность" value={moisture === null ? "—" : `${moisture.toFixed(1)}%`} hint="средневзвешенная по массе" tone="warn" />
        <Kpi label="Сушилка" value="78%" hint="загрузка, 42 т/ч" />
        <Kpi label="Расчётный остаток" value={`${(1850 + dryEquivalent - sh).toFixed(1)} т`} hint="эквивалент при 14% (демо)" />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Расчётная модель: начальный остаток 1850 т и отгрузка условно при 14%; всё поступление пересчитано к 14% без учёта очистки и потерь. Не фактический остаток склада.</p>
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
