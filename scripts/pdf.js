// ============================================================
//  NOTES PDF GENERATOR — 25 notes PDFs + 25 one-page cheat sheets + e-book + Business Track
//  Usage:  npm run pdf             (sab)
//          npm run pdf -- 1 5      (sirf Day 1 aur 5)
//          npm run pdf -- biz      (sirf Business Track PDF)
//          npm run pdf -- sheets   (sirf 1-page cheat sheets)
//  PDFs → public/pdf/ (website se download)
//  Needs Playwright + Chromium (sirf PDF banate waqt; website ko nahi chahiye).
// ============================================================
const path = require('path');
const fs = require('fs');
const express = require('express');
const { chromium } = require('playwright');
const { renderNotes, renderBook, pdfName } = require('../engine/notes');
const { totalDays } = require('../engine/config');
const { renderBizPdf, BIZ_PDF } = require('../engine/bizpdf');
const { renderCheatsheet } = require('../engine/cheatsheet');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'storage', 'n8n', 'pdf');
const raw = process.argv.slice(2);
const args = raw.map(Number).filter(Boolean);
const onlyBiz = raw.includes('biz') && !args.length;
const onlySheets = raw.includes('sheets') && !args.length;
const all = Array.from({ length: totalDays }, (_, i) => i + 1);
const list = onlyBiz || onlySheets ? [] : args.length ? args : Array.from({ length: totalDays }, (_, i) => i + 1);
const withBook = !raw.length;
const withBiz = !raw.length || raw.includes('biz');
const sheets = onlySheets || !raw.length ? all : args;

const app = express();
app.get('/notes/:n', (req, res) => res.type('html').send(renderNotes(Number(req.params.n))));
app.get('/sheet/:n', (req, res) => res.type('html').send(renderCheatsheet(Number(req.params.n))));
app.get('/book', (req, res) => res.type('html').send(renderBook()));
app.get('/biz', (req, res) => res.type('html').send(renderBizPdf()));
app.use(express.static(path.join(ROOT, 'public')));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const make = async (url, file) => {
    await page.goto(base + url, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({ path: file, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true });
    console.log(`  ✓ ${path.relative(ROOT, file)}  ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
  };
  for (const n of list) await make(`/notes/${n}`, path.join(OUT, pdfName(n, false)));
  for (const n of sheets) await make(`/sheet/${n}`, path.join(OUT, `day-${String(n).padStart(2, '0')}-cheatsheet.pdf`));
  if (withBook) await make('/book', path.join(OUT, 'n8n-course-complete-notes.pdf'));
  if (withBiz) {
    await make('/biz', path.join(OUT, BIZ_PDF));
  }
  await browser.close(); server.close();
  console.log('✅ PDFs ready');
})().catch((e) => { console.error(e); process.exit(1); });
