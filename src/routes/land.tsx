import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, Panel, Pill, inputCls, thCls, tdCls } from "@/components/ui-kit";
import { fields } from "@/lib/demo-data";

export const Route = createFileRoute("/land")({
  head: () => ({
    meta: [
      { title: "Земельный фонд — ИРАФ-АГРО (демо)" },
      { name: "description", content: "Демо-реестр условных полей с площадями и арендным статусом." },
      { property: "og:title", content: "Земельный фонд — ИРАФ-АГРО (демо)" },
      { property: "og:description", content: "Вымышленный реестр полей." },
    ],
  }),
  component: Land,
});

function Land() {
  const [q, setQ] = useState("");
  const [type, setType] = useState("Все");
  const [lease, setLease] = useState("Все");
  const rows = fields.filter((f) =>
    (type === "Все" || f.type === type) &&
    (lease === "Все" || f.lease === lease) &&
    (f.id + f.name + f.crop).toLowerCase().includes(q.toLowerCase()));
  const total = rows.reduce((s, f) => s + f.area, 0);
  return (
    <>
      <PageHeader title="Земельный фонд" subtitle="Условные участки. Реальные кадастровые номера не используются." />
      <Panel>
        <div className="mb-4 flex flex-col gap-2 md:flex-row">
          <input className={inputCls + " flex-1"} placeholder="Поиск по номеру, названию, культуре…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={inputCls} value={type} onChange={(e) => setType(e.target.value)}>
            {["Все", "Пашня", "Сенокос", "Пастбище"].map((o) => <option key={o}>{o}</option>)}
          </select>
          <select className={inputCls} value={lease} onChange={(e) => setLease(e.target.value)}>
            {["Все", "Собственность", "Аренда", "Аренда (продление)"].map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="border-b bg-muted/60"><tr>
              <th className={thCls}>Номер</th><th className={thCls}>Название</th><th className={thCls + " text-right"}>Площадь, га</th>
              <th className={thCls}>Тип угодий</th><th className={thCls}>Культура</th><th className={thCls}>Статус</th>
            </tr></thead>
            <tbody className="divide-y">
              {rows.map((f) => (
                <tr key={f.id} className="hover:bg-muted/40">
                  <td className={tdCls + " font-mono font-medium"}>{f.id}</td>
                  <td className={tdCls}>{f.name}</td>
                  <td className={tdCls + " text-right tabular-nums"}>{f.area.toLocaleString("ru-RU")}</td>
                  <td className={tdCls}>{f.type}</td>
                  <td className={tdCls}>{f.crop}</td>
                  <td className={tdCls}><Pill tone={f.lease === "Собственность" ? "good" : f.lease === "Аренда" ? "primary" : "warn"}>{f.lease}</Pill></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-sm text-muted-foreground">Ничего не найдено</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="mt-3 text-sm text-muted-foreground">Показано: {rows.length} · Итого {total.toLocaleString("ru-RU")} га (демо)</div>
      </Panel>
    </>
  );
}
