// Temporary fail-closed guard. No identity provider or trusted session exists yet.
// Do not replace this with client-only login or a user-supplied header.
// The hosting layer must also prevent direct access to assets and the origin.
export function accessNotConfigured(): Response {
  return new Response("Доступ закрыт: настройка авторизации не завершена.", {
    status: 503,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, private",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    },
  });
}
