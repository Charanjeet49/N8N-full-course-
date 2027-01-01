export const EVENT_LABEL: Record<string, [string, string]> = {
  register: ['🆕', 'ne register kiya'], login: ['🔑', 'login hue'], lesson_complete: ['✅', 'ne complete kiya'], download: ['⬇️', 'ne download kiya'],
  password_change: ['🔒', 'ne password badla'], view: ['👀', 'ne dekha'],
};

export function StatusPill({ status, role }: { status: string; role?: string }) {
  if (role === 'ADMIN') return <span className="a-chip bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">Admin</span>;
  const m: Record<string, string> = { ACTIVE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300', PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300', BLOCKED: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300' };
  const t: Record<string, string> = { ACTIVE: '● Active', PENDING: '⏳ Pending', BLOCKED: '⛔ Blocked' };
  return <span className={`a-chip ${m[status]}`}>{t[status]}</span>;
}
