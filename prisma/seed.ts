// Seed: default course (n8n) + pehla admin.  Chalao:  npm run db:seed
//   ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME env se (ya neeche defaults sirf local ke liye)
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../lib/generated/prisma/client.ts';

const u = new URL(process.env.DATABASE_URL!);
const db = new PrismaClient({ adapter: new PrismaMariaDb({ host: u.hostname, port: Number(u.port || 3306), user: decodeURIComponent(u.username), password: decodeURIComponent(u.password), database: u.pathname.slice(1) }) });

const N8N_FREE = ['/', '/overview', '/setup', '/nodes', '/docs', '/projects', '/templates', '/day/1', '/day/2', '/day/1/class', '/day/2/class', '/leaderboard', '/progress', '/business'];
const N8N_FREE_FILES = ['pdf/day-01-*', 'pdf/day-02-*', 'workflows/day-01-*', 'workflows/day-02-*', 'workflows/sample-*'];

async function main() {
  await db.course.upsert({
    where: { slug: 'n8n' },
    create: { slug: 'n8n', title: 'n8n AI Automation Mastery', tagline: 'Zero se AI Automation Expert — 25 Live Classes mein', price: '₹9,999', isDefault: true, sortOrder: 1, freePaths: N8N_FREE, freeFiles: N8N_FREE_FILES,
      description: '25 din, 2 ghante roz: triggers, data, APIs, Sheets, CRM, AI agents, RAG, WhatsApp bots aur production deploy — har din ek real build.' },
    update: {},
  });
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || '';
  if (email && password) {
    if (password.length < 10) throw new Error('ADMIN_PASSWORD kam se kam 10 characters ka rakho');
    const passwordHash = await bcrypt.hash(password, 12);
    await db.user.upsert({
      where: { email },
      create: { email, name: process.env.ADMIN_NAME || 'Admin', passwordHash, role: 'ADMIN', status: 'ACTIVE', approvedAt: new Date() },
      update: { role: 'ADMIN', status: 'ACTIVE' },
    });
    console.log('✅ Admin ready:', email);
  } else console.log('ℹ️  ADMIN_EMAIL / ADMIN_PASSWORD nahi diye — admin nahi bana (baad mein seed dobara chala sakte ho)');
  console.log('✅ Course ready: n8n');
}

main().finally(() => db.$disconnect());
