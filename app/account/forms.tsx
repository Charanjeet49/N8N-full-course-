'use client';
import { noReset } from '@/components/useNoResetForm';
import { useActionState } from 'react';
import { changePassword, updateProfile, type AState } from './actions';

const Msg = ({ s }: { s: AState }) => s?.error ? <p className="text-sm text-red-600">{s.error}</p> : s?.ok ? <p className="text-sm text-emerald-600">{s.ok}</p> : null;

export function ProfileForm({ name, phone, city, email }: { name: string; phone: string; city: string; email: string }) {
  const [s, act, pending] = useActionState(updateProfile, undefined);
  return (
    <form onSubmit={noReset(act)} className="grid gap-4">
      <div><label className="a-label">Email</label><input value={email} disabled className="a-input opacity-60" /></div>
      <div><label className="a-label">Naam</label><input name="name" defaultValue={name} required className="a-input" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="a-label">Phone</label><input name="phone" defaultValue={phone} className="a-input" /></div>
        <div><label className="a-label">City</label><input name="city" defaultValue={city} className="a-input" /></div>
      </div>
      <Msg s={s} />
      <button className="a-btn a-btn-primary justify-self-start" disabled={pending}>Save</button>
    </form>
  );
}

export function PasswordForm() {
  const [s, act, pending] = useActionState(changePassword, undefined);
  return (
    <form onSubmit={noReset(act)} className="grid gap-4">
      <div><label className="a-label">Purana password</label><input name="current" type="password" required autoComplete="current-password" className="a-input" /></div>
      <div><label className="a-label">Naya password (min 8)</label><input name="password" type="password" required minLength={8} autoComplete="new-password" className="a-input" /></div>
      <Msg s={s} />
      <button className="a-btn a-btn-primary justify-self-start" disabled={pending}>Password badlo</button>
    </form>
  );
}
