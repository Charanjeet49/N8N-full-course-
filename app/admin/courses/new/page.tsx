import { CourseForm } from '../form';
export const metadata = { title: 'New course' };
export default function NewCourse() {
  return <div className="max-w-3xl"><a href="/admin/courses" className="text-sm text-muted">← Courses</a><h1 className="mt-2 text-3xl font-extrabold">➕ Naya course</h1><div className="a-card mt-6 p-6"><CourseForm /></div></div>;
}
