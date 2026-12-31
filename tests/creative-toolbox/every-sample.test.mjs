// Opens every page in catalog/examples, waits, then presses each visible button once. Nothing may raise an error.
// A first look only: it does not prove a sample is right, just that it starts and survives being used.
// Works in Chromium and, with firefox.cjs, in Firefox. Same setup as browser.test.mjs.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), EXAMPLES = path.join(ROOT, 'catalog/examples');
let chromium;
try { chromium = createRequire(path.join(process.env.PLAYWRIGHT_DIR || ROOT, 'x.js'))('playwright').chromium; }
catch (error) { if (process.env.PRAXIS_REQUIRE_BROWSER) throw error; }
const skip = chromium ? false : 'Playwright is not installed';
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.wasm': 'application/wasm'};
const pages = fs.readdirSync(EXAMPLES, {recursive: true}).map(f => f.split(path.sep).join('/')).filter(f => f.endsWith('.html')).sort();
let server, origin, browser;
before(async () => {
  if (skip) return;
  server = http.createServer((q, s) => {
    const file = path.join(EXAMPLES, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (file.endsWith('favicon.ico')) return s.writeHead(204).end();
    if (!file.startsWith(EXAMPLES + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return s.writeHead(404).end();
    s.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'}).end(fs.readFileSync(file));
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
});
after(async () => { await browser?.close(); server?.close(); });

test('there are samples to open', () => assert.ok(pages.length >= 51));
for (const file of pages) test(file, {skip, timeout: 120000}, async () => {
  const context = await browser.newContext({viewport: {width: 900, height: 640}}), page = await context.newPage(), faults = [];
  try {
    page.on('pageerror', e => faults.push('error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') faults.push('console: ' + m.text()); });
    page.on('response', r => { if (r.status() >= 400) faults.push(r.status() + ' ' + r.url()); });
    await page.goto(`${origin}/${file}`); await page.waitForTimeout(2000);
    if (process.env.PRAXIS_SHOTS) { fs.mkdirSync(process.env.PRAXIS_SHOTS, {recursive: true}); await page.screenshot({path: path.join(process.env.PRAXIS_SHOTS, file.replace(/\W+/g, '-') + '.png'), timeout: 15000}).catch(() => {}); } // a picture to look at, not a check
    const pressed = await page.evaluate(async () => {
      let n = 0;
      for (const b of [...document.querySelectorAll('button')].slice(0, 20)) if (b.isConnected && !b.disabled && b.checkVisibility()) { b.click(); n++; await new Promise(r => setTimeout(r, 60)); }
      return n;
    });
    await page.waitForTimeout(500);
    assert.deepEqual(faults, [], `after pressing ${pressed} buttons`);
  } finally { await context.close(); }
});
