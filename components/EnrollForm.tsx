'use client';
import { useState } from 'react';

export function EnrollForm({ plans }: { plans: string[] }) {
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle');
  const [msg, setMsg] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState('sending');
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const r = await fetch('/api/enroll', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok && j.ok) setState('ok'); else { setState('err'); setMsg(j.error || 'Kuch galat hua, dobara try karo.'); }
  }
  if (state === 'ok') return <div className="py-8 text-center"><div className="text-5xl">🎉</div><b className="mt-3 block text-lg">Seat request mil gayi!</b><p className="mt-1 text-sm text-muted">Team 24 ghante mein call karegi. Tab tak <a href="/register" className="font-semibold text-brand-700 underline">free account</a> bana lo.</p></div>;
  return (
    <form onSubmit={submit} className="grid gap-4">
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="a-label">Naam</label><input name="name" required minLength={2} className="a-input" placeholder="Aapka naam" /></div>
        <div><label className="a-label">Phone</label><input name="phone" required inputMode="tel" className="a-input" placeholder="98xxxxxxxx" /></div>
      </div>
      <div><label className="a-label">Email</label><input name="email" type="email" required className="a-input" placeholder="aap@example.com" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="a-label">Plan</label><select name="plan" className="a-input">{plans.map((p) => <option key={p}>{p}</option>)}</select></div>
        <div><label className="a-label">Aap kaun ho?</label><select name="profile" className="a-input">{['Student', 'Working professional', 'Freelancer', 'Business owner', 'Agency'].map((p) => <option key={p}>{p}</option>)}</select></div>
      </div>
      <div><label className="a-label">Goal (optional)</label><textarea name="goal" rows={3} className="a-input" placeholder="Kya automate karna chahte ho?" /></div>
      {state === 'err' && <p className="text-sm text-red-600">{msg}</p>}
      <button className="a-btn a-btn-primary h-11" disabled={state === 'sending'}>{state === 'sending' ? 'Bhej rahe hain…' : 'Seat reserve karo →'}</button>
    </form>
  );
}
