import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { AuthShell } from '../(auth)/AuthShell';
import { InstallForm } from './form';

export const metadata: Metadata = { title: 'Install', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Install() {
  let admins = 0; let dbError = '';
  try { admins = await db.user.count({ where: { role: 'ADMIN' } }); } catch (e) { dbError = e instanceof Error ? e.message : String(e); }
  return (
    <AuthShell title="🛠️ Pehli baar setup" sub="Database connect ho gaya to yahan apna admin account banao. Yeh page sirf ek baar chalta hai.">
      {dbError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          <b>Database connect nahi hua.</b>
          <p className="mt-2">Hostinger → Node.js app → Environment variables mein <code>DATABASE_URL</code> check karo, aur build ke baad <code>npx prisma migrate deploy</code> chala ho.</p>
          <pre className="mt-3 whitespace-pre-wrap text-xs opacity-70">{dbError.slice(0, 300)}</pre>
        </div>
      ) : admins ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800">✅ Install ho chuka hai. <a href="/login" className="font-semibold underline">Login karo</a></div>
      ) : !process.env.INSTALL_KEY ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">Pehle Hostinger mein environment variable <code>INSTALL_KEY</code> (koi bhi lamba secret) set karo, app restart karo, fir yeh page dobara kholo.</div>
      ) : <InstallForm />}
    </AuthShell>
  );
}
