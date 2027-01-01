import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { AuthShell } from '../AuthShell';
import { RegisterForm } from '../forms';

export const metadata: Metadata = { title: 'Register' };

export default async function RegisterPage() {
  if (await getUser()) redirect('/dashboard');
  return (
    <AuthShell title="Apna account banao 🚀" sub="2 minute ka kaam. Approve hote hi saare lessons, Class Mode, projects aur templates khul jaayenge.">
      <RegisterForm />
      <p className="mt-6 text-center text-sm text-muted">Pehle se account hai? <a href="/login" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">Login karo</a></p>
    </AuthShell>
  );
}
