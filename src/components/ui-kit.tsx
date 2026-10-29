import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded border border-accent bg-accent/25 px-2 py-0.5 text-[11px] font-bold tracking-wider text-accent-foreground", className)}>
      ДЕМО-ДАННЫЕ
    </span>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <div className="mb-2"><DemoBadge /></div>
        <h1 className="font-display text-2xl font-semibold text-foreground md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Panel({ title, children, className, extra }: { title?: string; children: ReactNode; className?: string; extra?: ReactNode }) {
  return (
    <section className={cn("rounded-xl border bg-card p-4 shadow-sm md:p-5", className)}>
      {title && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-semibold text-foreground">{title}</h2>
          {extra}
        </div>
      )}
      {children}
    </section>
  );
}

export function Kpi({ label, value, hint, tone = "default" }: { label: string; value: string; hint?: string; tone?: "default" | "warn" | "bad" | "good" }) {
  const toneCls = { default: "border-l-primary", warn: "border-l-warning", bad: "border-l-destructive", good: "border-l-success" }[tone];
  return (
    <div className={cn("rounded-xl border border-l-4 bg-card p-4 shadow-sm", toneCls)}>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 font-display text-2xl font-semibold text-foreground">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint} · демо</div>}
    </div>
  );
}

export function Pill({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "warn" | "bad" | "good" | "primary" }) {
  const t = {
    muted: "bg-muted text-muted-foreground",
    warn: "bg-warning/25 text-accent-foreground",
    bad: "bg-destructive/15 text-destructive",
    good: "bg-success/15 text-primary",
    primary: "bg-primary/10 text-primary",
  }[tone];
  return <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", t)}>{children}</span>;
}

export const inputCls = "h-11 rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";
export const thCls = "px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground";
export const tdCls = "px-3 py-3 text-sm";
