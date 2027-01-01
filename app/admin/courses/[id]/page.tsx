import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { CourseForm } from '../form';

export const metadata = { title: 'Edit course' };

export default async function EditCourse({ params }: { params: Promise<{ id: string }> }) {
  const c = await db.course.findUnique({ where: { id: (await params).id } });
  if (!c) notFound();
  return (
    <div className="max-w-3xl"><a href="/admin/courses" className="text-sm text-muted">← Courses</a><h1 className="mt-2 text-3xl font-extrabold">✏️ {c.title}</h1>
      <div className="a-card mt-6 p-6"><CourseForm c={{ ...c, freePaths: c.freePaths as string[], freeFiles: c.freeFiles as string[] }} /></div></div>
  );
}
