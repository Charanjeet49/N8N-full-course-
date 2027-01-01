'use client';
import { noReset } from '@/components/useNoResetForm';
import { useActionState } from 'react';
import { createStudent } from '../../actions';

export function NewStudentForm({ courses }: { courses: { id: string; title: string }[] }) {
  const [s, act, pending] = useActionState(createStudent, undefined);
  return (
    <form onSubmit={noReset(act)} className="grid gap-4">
      {s?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{s.error}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="a-label">Naam *</label><input name="name" required className="a-input" /></div>
        <div><label className="a-label">Email *</label><input name="email" type="email" required className="a-input" /></div>
        <div><label className="a-label">Phone</label><input name="phone" className="a-input" /></div>
        <div><label className="a-label">City</label><input name="city" className="a-input" /></div>
      </div>
      <div><label className="a-label">Password (khaali chhodo = auto bana dega)</label><input name="password" minLength={8} className="a-input" placeholder="min 8 characters" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="a-label">Course access</label><select name="courseId" defaultValue={courses[0]?.id || ""} className="a-input"><option value="">— abhi nahi —</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></div>
        <div><label className="a-label">Expiry (optional)</label><input type="date" name="expiresAt" className="a-input" /></div>
      </div>
      <button className="a-btn a-btn-primary h-11" disabled={pending}>{pending ? 'Ban raha hai…' : '✓ Student banao (Active)'}</button>
    </form>
  );
}
