import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { safeNext } from '@/lib/events';
import { AuthShell } from '../AuthShell';
import { LoginForm } from '../forms';

export const metadata: Metadata = { title: 'Login' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next);
  return (
    <AuthShell title="Welcome back 👋" sub="Apne account mein login karo aur wahin se shuru karo jahan chhoda tha.">
      <LoginForm next={next} />
      <p className="mt-6 text-center text-sm text-muted">Naya account? <a href="/register" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">Register karo</a></p>
    </AuthShell>
  );
}
