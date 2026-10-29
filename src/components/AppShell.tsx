import { Link, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { LayoutDashboard, Map, KanbanSquare, FileText, Wheat, Wallet, Menu, X, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/", label: "Кабинет руководителя", icon: LayoutDashboard },
  { to: "/land", label: "Земельный фонд", icon: Map },
  { to: "/tasks", label: "Поручения", icon: KanbanSquare },
  { to: "/documents", label: "Документы", icon: FileText },
  { to: "/production", label: "Производство", icon: Wheat },
  { to: "/finance", label: "Финансы", icon: Wallet },
] as const;

function NavList({ onNav }: { onNav?: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="flex flex-col gap-1">
      {nav.map((n) => {
        const active = path === n.to;
        return (
          <Link key={n.to} to={n.to} onClick={onNav}
            className={cn("flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors",
              active ? "bg-sidebar-primary text-sidebar-primary-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground")}>
            <n.icon className="h-5 w-5 shrink-0" />
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <div className="mb-6 px-2">
      <div className="font-display text-lg font-bold text-sidebar-primary">ИРАФ-АГРО</div>
      <div className="text-xs text-sidebar-foreground/70">Тестовая панель · прототип</div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar p-4 lg:flex">
        <Brand />
        <NavList />
        <div className="mt-auto rounded-lg border border-sidebar-border p-3 text-xs text-sidebar-foreground/70">
          Все данные вымышлены. Сервер и база данных не подключены.
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-foreground/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-sidebar p-4">
            <button aria-label="Закрыть меню" onClick={() => setOpen(false)} className="mb-2 self-end rounded p-2 text-sidebar-foreground">
              <X className="h-5 w-5" />
            </button>
            <Brand />
            <NavList onNav={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex items-center gap-3 border-b bg-card/95 px-4 py-3 backdrop-blur md:px-6">
          <button aria-label="Открыть меню" onClick={() => setOpen(true)} className="rounded-lg p-2 text-foreground hover:bg-muted lg:hidden">
            <Menu className="h-6 w-6" />
          </button>
          <div className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground md:text-base">
            ООО ИРАФ-АГРО <span className="text-muted-foreground">· Тестовая панель руководителя</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-destructive/40 bg-destructive/10 px-3 py-1 text-xs font-semibold text-destructive">
            <FlaskConical className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Прототип — не для реальной работы</span>
            <span className="sm:hidden">Прототип</span>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
