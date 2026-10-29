import { createFileRoute } from "@tanstack/react-router";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Kpi, PageHeader, Panel, thCls, tdCls } from "@/components/ui-kit";
import { finance, expenseItems, operations, rub, fmtDate } from "@/lib/demo-data";

export const Route = createFileRoute("/finance")({
  head: () => ({
    meta: [
      { title: "Финансы — ИРАФ-АГРО (демо)" },
      { name: "description", content: "Демо-доходы, расходы и денежный остаток." },
      { property: "og:title", content: "Финансы — ИРАФ-АГРО (демо)" },
      { property: "og:description", content: "Условные финансовые показатели в рублях." },
    ],
  }),
  component: Finance,
});

function Finance() {
  const inc = finance.reduce((s, x) => s + x.income, 0);
  const exp = finance.reduce((s, x) => s + x.expense, 0);
  const maxItem = Math.max(...expenseItems.map((e) => e.value));
  return (
    <>
      <PageHeader title="Финансы" subtitle="Условные показатели за май–октябрь 2026, млн ₽ (ДЕМО)" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Kpi label="Доходы" value={`${inc.toFixed(1)} млн ₽`} hint="за 6 мес." tone="good" />
        <Kpi label="Расходы" value={`${exp.toFixed(1)} млн ₽`} hint="за 6 мес." tone="warn" />
        <Kpi label="Денежный остаток" value="12,7 млн ₽" hint="на 29.10.2026" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Доходы и расходы, млн ₽ (ДЕМО)" className="lg:col-span-2">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={finance}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" fontSize={12} /><YAxis fontSize={12} /><Tooltip /><Legend />
                <Line dataKey="income" name="Доходы" stroke="var(--chart-1)" strokeWidth={3} />
                <Line dataKey="expense" name="Расходы" stroke="var(--chart-5)" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Расходы по статьям, млн ₽">
          <ul className="space-y-3">
            {expenseItems.map((e) => (
              <li key={e.name}>
                <div className="flex justify-between text-sm"><span>{e.name}</span><span className="font-medium tabular-nums">{e.value}</span></div>
                <div className="mt-1 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${(e.value / maxItem) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <Panel title="Условные операции (ДЕМО)" className="mt-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px]">
            <thead className="border-b bg-muted/60"><tr>
              <th className={thCls}>Дата</th><th className={thCls}>Описание</th><th className={thCls}>Статья</th><th className={thCls + " text-right"}>Сумма</th>
            </tr></thead>
            <tbody className="divide-y">
              {operations.map((o, i) => (
                <tr key={i}><td className={tdCls}>{fmtDate(o.date)}</td><td className={tdCls}>{o.desc}</td><td className={tdCls}>{o.item}</td>
                  <td className={tdCls + " text-right font-medium tabular-nums " + (o.amount > 0 ? "text-primary" : "text-destructive")}>{o.amount > 0 ? "+" : ""}{rub(o.amount)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
