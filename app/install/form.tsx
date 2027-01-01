'use client';
import { noReset } from '@/components/useNoResetForm';
import { useActionState } from 'react';
import { installAction } from './actions';

export function InstallForm() {
  const [s, act, pending] = useActionState(installAction, undefined);
  return (
    <form onSubmit={noReset(act)} className="grid gap-4">
      {s?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{s.error}</p>}
      <div><label className="a-label">Install key (Hostinger env INSTALL_KEY)</label><input name="key" type="password" required className="a-input" /></div>
      <div><label className="a-label">Aapka naam</label><input name="name" required className="a-input" /></div>
      <div><label className="a-label">Admin email</label><input name="email" type="email" required className="a-input" /></div>
      <div><label className="a-label">Admin password (min 10)</label><input name="password" type="password" minLength={10} required className="a-input" /></div>
      <button className="a-btn a-btn-primary h-11" disabled={pending}>{pending ? 'Setup ho raha hai…' : 'Install karo →'}</button>
    </form>
  );
}
