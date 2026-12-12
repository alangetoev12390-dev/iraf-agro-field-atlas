import { ShieldCheck, LockKeyhole, Wheat } from "lucide-react";

// Standalone, unpublished preview. Never collect passwords in the application.
// Only wire onSignIn to a server-generated OIDC authorization flow after review.
export function LoginScreen({ onSignIn }: { onSignIn?: () => void }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-sidebar px-4 py-10 text-sidebar-foreground">
      <section aria-labelledby="login-title" className="w-full max-w-md rounded-2xl border border-sidebar-border bg-card p-6 text-card-foreground shadow-xl sm:p-10">
        <div className="mb-8 flex items-center gap-3">
          <div className="rounded-xl bg-accent p-3 text-accent-foreground"><Wheat aria-hidden="true" className="size-7" /></div>
          <div><p className="font-display text-lg font-semibold text-primary">ИРАФ-АГРО</p><p className="text-sm text-muted-foreground">Система управления предприятием</p></div>
        </div>
        <h1 id="login-title" className="text-2xl font-semibold">Вход в рабочий кабинет</h1>
        <p className="mt-3 text-sm text-muted-foreground">Только для сотрудников с предоставленным доступом. Используйте корпоративную учётную запись.</p>
        <button type="button" disabled={!onSignIn} onClick={onSignIn} className="mt-8 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring disabled:opacity-50">
          <LockKeyhole aria-hidden="true" className="size-5" /> Войти
        </button>
        {!onSignIn && <p role="status" className="mt-3 text-sm text-muted-foreground">Предпросмотр: вход пока не подключён.</p>}
        <div className="mt-8 flex items-start gap-2 border-t pt-5 text-sm text-muted-foreground">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
          <p>Самостоятельная регистрация не предусмотрена. Если доступ отсутствует, обратитесь к администратору предприятия.</p>
        </div>
      </section>
    </main>
  );
}
