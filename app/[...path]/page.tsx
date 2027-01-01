import type { Metadata } from 'next';
import { ContentView, contentTitle } from '@/components/ContentView';
import { defaultCourseSlug } from '@/lib/courses';
import { normalizeRoute } from '@/lib/content';

type P = { params: Promise<{ path: string[] }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  return contentTitle(await defaultCourseSlug(), normalizeRoute((await params).path));
}

export default async function Page({ params }: P) {
  return <ContentView course={await defaultCourseSlug()} route={normalizeRoute((await params).path)} />;
}
