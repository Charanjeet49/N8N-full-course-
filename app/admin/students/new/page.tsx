import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { NewStudentForm } from './form';

export const metadata: Metadata = { title: 'Add student' };

export default async function NewStudent() {
  const courses = await db.course.findMany({ orderBy: { sortOrder: 'asc' }, select: { id: true, title: true } });
  return (
    <div className="max-w-2xl">
      <a href="/admin/students" className="text-sm text-muted">← Students</a>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight">➕ Student add karo</h1>
      <p className="mt-2 text-sm text-muted">Cash / UPI se fees mili? Yahan se seedha active student banao — login details WhatsApp par bhej sakte ho.</p>
      <div className="a-card mt-6 p-6"><NewStudentForm courses={courses} /></div>
    </div>
  );
}
