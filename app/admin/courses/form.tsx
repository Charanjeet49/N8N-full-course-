'use client';
import { noReset } from '@/components/useNoResetForm';
import { useActionState } from 'react';
import { saveCourse } from '../actions';

type C = { id?: string; slug?: string; title?: string; tagline?: string | null; description?: string | null; price?: string | null; sortOrder?: number; published?: boolean; isDefault?: boolean; freePaths?: string[]; freeFiles?: string[] };

export function CourseForm({ c = {} }: { c?: C }) {
  const [s, act, pending] = useActionState(saveCourse, undefined);
  return (
    <form onSubmit={noReset(act)} className="grid gap-4">
      {c.id && <input type="hidden" name="id" value={c.id} />}
      {s?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{s.error}</p>}
      {s?.ok && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{s.ok}</p>}
      <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
        <div><label className="a-label">Slug (URL)</label><input name="slug" defaultValue={c.slug} readOnly={!!c.id} required className="a-input" placeholder="chatgpt-pro" /></div>
        <div><label className="a-label">Title</label><input name="title" defaultValue={c.title} required className="a-input" /></div>
      </div>
      <div><label className="a-label">Tagline</label><input name="tagline" defaultValue={c.tagline || ''} className="a-input" /></div>
      <div><label className="a-label">Description</label><textarea name="description" rows={3} defaultValue={c.description || ''} className="a-input" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="a-label">Price (display)</label><input name="price" defaultValue={c.price || ''} className="a-input" placeholder="₹9,999" /></div>
        <div><label className="a-label">Order</label><input name="sortOrder" type="number" defaultValue={c.sortOrder ?? 0} className="a-input" /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="a-label">Free pages (ek line mein ek, * chalta hai)</label><textarea name="freePaths" rows={7} defaultValue={(c.freePaths || ['/', '/day/1']).join('\n')} className="a-input font-mono text-xs" /></div>
        <div><label className="a-label">Free files</label><textarea name="freeFiles" rows={7} defaultValue={(c.freeFiles || ['pdf/day-01-*']).join('\n')} className="a-input font-mono text-xs" /></div>
      </div>
      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={c.published ?? true} className="size-4 accent-brand-600" /> Published (students ko dikhe)</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="isDefault" defaultChecked={c.isDefault} className="size-4 accent-brand-600" /> Default course (site root par)</label>
      </div>
      <button className="a-btn a-btn-primary justify-self-start" disabled={pending}>{pending ? 'Saving…' : 'Save course'}</button>
    </form>
  );
}
