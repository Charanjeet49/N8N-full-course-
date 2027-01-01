// Seed: default course (n8n) + pehla admin.  Chalao:  npm run db:seed
//   ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME env se (ya neeche defaults sirf local ke liye)
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../lib/generated/prisma/client.ts';
import { N8N_COURSE } from '../lib/defaults.ts';

const u = new URL(process.env.DATABASE_URL!);
const db = new PrismaClient({ adapter: new PrismaMariaDb({ host: u.hostname, port: Number(u.port || 3306), user: decodeURIComponent(u.username), password: decodeURIComponent(u.password), database: u.pathname.slice(1) }) });


async function main() {
  await db.course.upsert({ where: { slug: N8N_COURSE.slug }, create: N8N_COURSE, update: {} });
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
