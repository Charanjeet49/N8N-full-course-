import { redirect } from 'next/navigation';

export default async function CourseRoot({ params }: { params: Promise<{ course: string }> }) {
  redirect(`/courses/${(await params).course}`);
}
