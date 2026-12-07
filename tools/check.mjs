#!/usr/bin/env node
/* Static checks for the published site. No dependencies, runs in CI and locally. */
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const pages = ['index.html', 'app.html', 'kitchen.html', 'admin.html'];
const scripts = ['i18n.js', 'data.js', 'store.js', 'app.js', 'kitchen.js', 'admin.js', 'landing.js', 'qr.js'];

let fails = 0;
const ok = (cond, label, extra) => {
  if (cond) { console.log('ok   ' + label); return; }
  fails++;
  console.log('FAIL ' + label + (extra ? ' :: ' + extra : ''));
};

/* 1. every page carries the same strict policy */
for (const p of pages) {
  const html = read(p);
  const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
  ok(!!m, p + ': CSP meta present');
  if (!m) continue;
  const csp = m[1];
  ok(csp.includes("default-src 'none'"), p + ": CSP default-src 'none'");
  ok(!/unsafe-inline|unsafe-eval/.test(csp), p + ': CSP has no unsafe-inline or unsafe-eval');
  ok(csp.includes("script-src 'self'"), p + ": CSP script-src 'self'");
  ok(csp.includes("img-src 'self' data:"), p + ": CSP img-src 'self' data:");
  ok(/connect-src 'none'/.test(csp), p + ": CSP connect-src 'none' (no network calls)");
  ok(/form-action 'none'/.test(csp), p + ": CSP form-action 'none'");
}

/* 2. no inline code or handlers, no javascript: URLs */
for (const p of pages) {
  const html = read(p);
  ok(!/<script(?![^>]*\bsrc=)/i.test(html), p + ': no inline <script>');
  ok(!/\son[a-z]+\s*=\s*"/i.test(html), p + ': no inline event handlers');
  ok(!/javascript:/i.test(html), p + ': no javascript: URLs');
  ok(!/<style[\s>]/i.test(html), p + ': no inline <style>');
  ok(!/\sstyle="/i.test(html), p + ': no style attributes (CSP would block them)');
}

/* 3. outbound links are isolated, every local reference exists */
for (const p of pages) {
  const html = read(p);
  const tags = html.match(/<a\b[^>]*>/g) || [];
  for (const tag of tags) {
    if (/target="_blank"/.test(tag)) {
      ok(/rel="noopener/.test(tag), p + ': target=_blank carries rel=noopener');
    }
  }
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
  for (const ref of refs) {
    if (/^(https?:)?\/\//.test(ref) || /^(#|mailto:|tel:|data:)/.test(ref)) continue;
    const clean = ref.split(/[?#]/)[0];
    if (!clean) continue;
    ok(existsSync(join(root, clean)), p + ': reference resolves -> ' + clean);
  }
}

/* 4. the dictionary is complete in both directions */
const i18n = read('i18n.js');
const enAt = i18n.indexOf('    en: {');
const arBlock = i18n.slice(0, enAt);
const enBlock = i18n.slice(enAt);
const keys = (block) => [...block.matchAll(/^\s{6}([a-z0-9_]+):/gm)].map((m) => m[1]);
const ar = keys(arBlock), en = keys(enBlock);
const missingEn = ar.filter((k) => !en.includes(k));
const missingAr = en.filter((k) => !ar.includes(k));
ok(missingEn.length === 0, 'i18n: every Arabic key has an English one', missingEn.join(','));
ok(missingAr.length === 0, 'i18n: every English key has an Arabic one', missingAr.join(','));
ok(ar.length > 110, 'i18n: dictionary size ' + ar.length + ' keys');

/* 5. menu data is complete and every photo is on disk */
const rawSeed = read('data.js');
const seed = JSON.parse(rawSeed.slice(rawSeed.indexOf('{', rawSeed.indexOf('window.SMITH_SEED')), rawSeed.lastIndexOf('}') + 1));
ok(seed.cats.length >= 15, 'data: ' + seed.cats.length + ' menu sections');
ok(seed.items.length >= 150, 'data: ' + seed.items.length + ' menu items');
ok(seed.items.every((i) => typeof i.price === 'number' && i.price > 0), 'data: every item has a price');
ok(seed.items.every((i) => i.ar && i.en), 'data: every item has an Arabic and an English name');
ok(seed.items.every((i) => seed.cats.some((c) => c.id === i.cat)), 'data: every item belongs to a section');
const photos = seed.items.filter((i) => i.img);
ok(photos.length > 40, 'data: ' + photos.length + ' item photos');
for (const it of photos) ok(existsSync(join(root, it.img)), 'data: photo exists -> ' + it.img);
ok(seed.tables.length >= 6, 'data: ' + seed.tables.length + ' tables');

/* 6. wording: nothing a visitor reads says demo, trial or placeholder */
const shipped = [...pages, 'README.txt'].filter((f) => existsSync(join(root, f)));
const bannedAr = ['تجريبي', 'ديمو', 'مؤقت', 'صوركم هنا', 'قريبا'];
for (const f of shipped) {
  const text = read(f);
  for (const word of bannedAr) ok(!text.includes(word), f + ': no "' + word + '"');
}
const bannedEn = /\b(demo|trial version|placeholder|lorem ipsum|coming soon|dummy text)\b/i;
for (const [label, block] of [['arabic', arBlock], ['english', enBlock]]) {
  const hit = block.match(bannedEn);
  ok(!hit, 'i18n ' + label + ' copy: no demo wording', hit ? hit[0] : '');
}

/* 7. weight: the whole thing must stay quick on a phone */
let total = 0;
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name === '.git' || name === 'node_modules') continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full);
    else total += st.size;
  }
})(root);
ok(total < 12 * 1024 * 1024, 'size: ' + (total / 1048576).toFixed(1) + ' MB total (budget 12 MB)');

console.log('\n' + (fails ? fails + ' check(s) failed' : 'all checks passed'));
process.exit(fails ? 1 : 0);
