import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// DATABASE_URL: mysql://USER:PASSWORD@127.0.0.1:3306/DATABASE  (Hostinger → Node.js app → Environment variables)
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'node --experimental-strip-types prisma/seed.ts' },
  datasource: { url: process.env.DATABASE_URL ?? 'mysql://user:pass@127.0.0.1:3306/db' },
});
