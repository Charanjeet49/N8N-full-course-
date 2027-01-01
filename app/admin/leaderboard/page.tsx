import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { leaderboardAction } from '../actions';

export const metadata: Metadata = { title: 'Leaderboard' };

export default async function LB() {
  const rows = await db.leaderboardEntry.findMany({ orderBy: { xp: 'desc' }, take: 200 });
  return (
    <>
      <p className="a-kicker">Leaderboard</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight">🏆 Leaderboard moderation</h1>
      <p className="mt-2 text-sm text-muted">Galat / gande naam chhupao ya hatao. Public page: <a href="/leaderboard" className="underline">/leaderboard</a></p>
      <div className="a-card mt-6 overflow-x-auto"><table className="a-table"><thead><tr><th>#</th><th>Naam</th><th>Batch</th><th>XP</th><th>Days</th><th /></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={r.id} className={r.hidden ? 'opacity-40' : ''}><td>{i + 1}</td><td className="font-semibold">{r.name}</td><td>{r.batch}</td><td>{r.xp}</td><td>{r.days}</td>
            <td className="whitespace-nowrap text-right">
              <form action={leaderboardAction} className="inline"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="op" value={r.hidden ? 'show' : 'hide'} /><button className="a-btn a-btn-ghost a-btn-sm">{r.hidden ? 'Dikhao' : 'Chhupao'}</button></form>{' '}
              <form action={leaderboardAction} className="inline"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="op" value="delete" /><button className="a-btn a-btn-ghost a-btn-sm text-red-600">Hatao</button></form>
            </td></tr>
        ))}{!rows.length && <tr><td colSpan={6} className="py-10 text-center text-muted">Abhi koi entry nahi</td></tr>}</tbody></table></div>
    </>
  );
}
