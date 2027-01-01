import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContentView, contentTitle } from '@/components/ContentView';
import { normalizeRoute } from '@/lib/content';

type P = { params: Promise<{ course: string; path: string[] }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await params;
  return contentTitle(p.course, normalizeRoute(p.path));
}

export default async function Page({ params }: P) {
  const p = await params;
  if (!/^[a-z0-9-]+$/.test(p.course)) notFound();
  return <ContentView course={p.course} route={normalizeRoute(p.path)} />;
}
