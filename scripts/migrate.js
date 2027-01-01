// Build ke time database tables bana/update karta hai (prisma migrate deploy).
require('dotenv').config({ quiet: true });
// DATABASE_URL na ho to skip (jaise local build bina DB ke).
const { execSync } = require('child_process');
if (!process.env.DATABASE_URL) {
  console.log('ℹ️  DATABASE_URL nahi mila — migrations skip. (Hostinger par env variable set karo)');
  process.exit(0);
}
try {
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });
} catch (e) {
  console.error('❌ Database migration fail hua. DATABASE_URL (user, password, database name) check karo.');
  process.exit(1);
}
