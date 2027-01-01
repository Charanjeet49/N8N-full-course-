import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.brand} — n8n & AI Automation Courses`, template: `%s | ${SITE.brand}` },
  description: 'Live, project-based AI automation courses in Hinglish. 25-day n8n mastery, 15 real projects, 50+ templates, Class Mode.',
  icons: { icon: SITE.favicon },
};
export const viewport: Viewport = { themeColor: '#4c1d95', width: 'device-width', initialScale: 1 };

const themeScript = `try{if(localStorage.getItem("n8n_theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}document.documentElement.classList.add("js")`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi-Latn" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet" />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
