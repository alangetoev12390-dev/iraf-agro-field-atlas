import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, X } from "lucide-react";
import { DemoBadge, PageHeader, Panel, Pill, inputCls, thCls, tdCls } from "@/components/ui-kit";
import { documents, fmtDate, type Doc } from "@/lib/demo-data";

export const Route = createFileRoute("/documents")({
  head: () => ({
    meta: [
      { title: "Документы — ИРАФ-АГРО (демо)" },
      { name: "description", content: "Демо-каталог договоров, актов, писем и шаблонов." },
      { property: "og:title", content: "Документы — ИРАФ-АГРО (демо)" },
      { property: "og:description", content: "Каталог условных документов." },
    ],
  }),
  component: Documents,
});

const tone = (s: string) => (s === "Просрочено" ? "bad" : s === "На контроле" || s === "На подписании" ? "warn" : s === "Шаблон" ? "muted" : "good");

function Documents() {
  const [type, setType] = useState("Все");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Doc | null>(null);
  const rows = documents.filter((d) => (type === "Все" || d.type === type) && d.title.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title="Документы" subtitle="Каталог условных документов. Реальные файлы не загружаются." />
      <Panel>
        <div className="mb-4 flex flex-col gap-2 md:flex-row">
          <input className={inputCls + " flex-1"} placeholder="Поиск по названию…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={inputCls} value={type} onChange={(e) => setType(e.target.value)}>
            {["Все", "Договор", "Акт", "Письмо", "Шаблон"].map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead className="border-b bg-muted/60"><tr>
              <th className={thCls}>№</th><th className={thCls}>Название</th><th className={thCls}>Тип</th><th className={thCls}>Дата</th>
              <th className={thCls}>Срок контроля</th><th className={thCls}>Статус</th><th className={thCls}></th>
            </tr></thead>
            <tbody className="divide-y">
              {rows.map((d) => (
                <tr key={d.id} className="hover:bg-muted/40">
                  <td className={tdCls + " font-mono"}>{d.id}</td>
                  <td className={tdCls + " font-medium"}>{d.title}</td>
                  <td className={tdCls}>{d.type}</td>
                  <td className={tdCls}>{fmtDate(d.date)}</td>
                  <td className={tdCls}>{fmtDate(d.control)}</td>
                  <td className={tdCls}><Pill tone={tone(d.status)}>{d.status}</Pill></td>
                  <td className={tdCls}>
                    <button onClick={() => setOpen(d)} className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm hover:bg-muted"><Eye className="h-4 w-4" />Открыть</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4" onClick={() => setOpen(null)}>
          <div className="w-full max-w-lg rounded-xl bg-card p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div><DemoBadge /><h3 className="mt-2 text-lg font-semibold">{open.title}</h3></div>
              <button aria-label="Закрыть" onClick={() => setOpen(null)} className="rounded p-1 hover:bg-muted"><X className="h-5 w-5" /></button>
            </div>
            <div className="mt-4 rounded-lg border border-dashed bg-muted/50 p-5 text-sm leading-relaxed text-muted-foreground">
              <p className="font-medium text-foreground">Демонстрационный просмотр</p>
              <p className="mt-2">Тип: {open.type} · от {fmtDate(open.date)} · контроль: {fmtDate(open.control)}</p>
              <p className="mt-2">Здесь мог бы отображаться текст документа. В прототипе реальные файлы отсутствуют, содержимое вымышлено.</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
