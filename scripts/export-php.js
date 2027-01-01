// ============================================================
//  EXPORT → PHP LMS  (npm run lms)
//  dist-lms/ banata hai: yahi folder Hostinger ke public_html mein upload hota hai.
//    /index.php, /app, /install.php      ← PHP platform (lms/ folder se)
//    /css /js /img                       ← static files
//    /content/<course>/...index.html     ← saare pages (login check ke baad dikhte hain)
//    /storage/<course>/pdf, /workflows   ← downloads (login check ke baad)
//  Naya course: apne generator ka output content/<slug>/ + storage/<slug>/ mein daalo.
// ============================================================
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { renderAll } = require('../engine/site');
const { searchIndex } = require('../engine/search');

const root = path.join(__dirname, '..');
const out = path.join(root, 'dist-lms');
const COURSE = 'n8n';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

// 1) PHP app (config.php, sqlite, lock kabhi export nahi)
const skip = new Set(['DEPLOY.md', 'config.php', 'install.lock']);
fs.cpSync(path.join(root, 'lms'), out, { recursive: true, filter: (src) => !skip.has(path.basename(src)) && !src.endsWith('.sqlite') });

// 2) static assets
for (const dir of ['css', 'js', 'img']) fs.cpSync(path.join(root, 'public', dir), path.join(out, dir), { recursive: true });

// brand colors (login/admin pages ke liye — site pages mein layout khud daalta hai)
const bc = require('../engine/config').brandColors;
fs.writeFileSync(path.join(out, 'css', 'brand.css'), `:root{--pri:${bc.primary};--pri2:${bc.secondary};--acc:${bc.accent};}\n`);

// 3) protected downloads
const store = path.join(out, 'storage', COURSE);
for (const dir of ['pdf', 'workflows']) if (fs.existsSync(path.join(root, 'public', dir))) fs.cpSync(path.join(root, 'public', dir), path.join(store, dir), { recursive: true });
fs.writeFileSync(path.join(out, 'storage', '.htaccess'), 'Require all denied\n');

// 4) pages
const content = path.join(out, 'content', COURSE);
const pages = renderAll();
for (const [route, html] of Object.entries(pages)) {
  if (!html) continue;
  const dir = path.join(content, route);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
}
fs.writeFileSync(path.join(content, 'search.json'), JSON.stringify(searchIndex()));
fs.writeFileSync(path.join(out, 'content', '.htaccess'), 'Require all denied\n');
fs.writeFileSync(path.join(out, 'app', '.htaccess'), 'Require all denied\n');

// 5) zip (upload ke liye ek file)
const zip = path.join(root, 'dist-lms.zip');
fs.rmSync(zip, { force: true });
try {
  execSync(`cd "${out}" && zip -qr "${zip}" . -x "*.DS_Store"`);
} catch {
  execSync(`python3 -c "import shutil; shutil.make_archive('${zip.replace(/\.zip$/, '')}', 'zip', '${out}')"`);
}
console.log(`✅ PHP LMS: ${Object.keys(pages).length} pages → dist-lms/  (+ dist-lms.zip, ${(fs.statSync(zip).size / 1048576).toFixed(1)} MB)`);
