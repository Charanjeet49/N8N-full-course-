'use client';
import { noReset } from '@/components/useNoResetForm';
import { useActionState, useState } from 'react';
import { loginAction, registerAction, type FormState } from './actions';

function Err({ s }: { s: FormState }) {
  if (!s?.error) return null;
  return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">{s.error}</p>;
}

function Password({ name = 'password', auto }: { name?: string; auto: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input name={name} type={show ? 'text' : 'password'} required minLength={auto === 'new-password' ? 8 : 1} autoComplete={auto} className="a-input pr-16" placeholder="••••••••" />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-muted hover:bg-slate-100 dark:hover:bg-white/10">{show ? 'Hide' : 'Show'}</button>
    </div>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [s, act, pending] = useActionState(loginAction, undefined);
  return (
    <form onSubmit={noReset(act)} className="grid gap-4">
      <Err s={s} />
      <input type="hidden" name="next" value={next} />
      <div><label className="a-label" htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="email" className="a-input" placeholder="aap@example.com" /></div>
      <div><label className="a-label">Password</label><Password auto="current-password" /></div>
      <button className="a-btn a-btn-primary mt-2 h-11" disabled={pending}>{pending ? 'Login ho raha hai…' : 'Login →'}</button>
    </form>
  );
}

export function RegisterForm() {
  const [s, act, pending] = useActionState(registerAction, undefined);
  return (
    <form onSubmit={noReset(act)} className="grid gap-4">
      <Err s={s} />
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div><label className="a-label" htmlFor="name">Poora naam</label><input id="name" name="name" required minLength={2} autoComplete="name" className="a-input" placeholder="Rahul Sharma" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="a-label" htmlFor="phone">Phone / WhatsApp</label><input id="phone" name="phone" required inputMode="tel" autoComplete="tel" className="a-input" placeholder="98xxxxxxxx" /></div>
        <div><label className="a-label" htmlFor="city">City</label><input id="city" name="city" autoComplete="address-level2" className="a-input" placeholder="Delhi" /></div>
      </div>
      <div><label className="a-label" htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="email" className="a-input" placeholder="aap@example.com" /></div>
      <div><label className="a-label">Password (min 8)</label><Password auto="new-password" /></div>
      <button className="a-btn a-btn-primary mt-2 h-11" disabled={pending}>{pending ? 'Account ban raha hai…' : 'Account banao →'}</button>
      <p className="text-xs text-muted dark:text-slate-400">Account banne ke baad admin approve karenge — tab poora course khul jaayega. Day 1–2 abhi se free hain.</p>
    </form>
  );
}
