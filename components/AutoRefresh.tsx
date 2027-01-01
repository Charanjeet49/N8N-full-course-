'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Page ko har kuch second mein chupchaap refresh karta hai (live data ke liye) */
export function AutoRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') router.refresh(); }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}
