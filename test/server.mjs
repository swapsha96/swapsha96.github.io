import http from 'http'; import fs from 'fs'; import path from 'path'; import { chromium } from 'playwright-core';
const root = path.resolve(import.meta.dirname, '..');
const type = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.woff2':'font/woff2', '.jpg':'image/jpeg' };
export async function boot(opts = {}) {
  const srv = http.createServer((q, r) => { const f = q.url.startsWith('/bench.html') ? path.join(root, 'test/bench.html') : path.join(root, 'site', decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] || 'text/plain' }); r.end(b || ''); }); });
  await new Promise(r => srv.listen(0, r));
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 720, height: 900 }, ...opts });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + (e.stack || e))); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  const F = { VT323: '@fontsource/vt323/files/vt323-latin-400-normal.woff2', 'Press Start 2P': '@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2', Yellowtail: '@fontsource/yellowtail/files/yellowtail-latin-400-normal.woff2', 'Familjen Grotesk': '@fontsource-variable/familjen-grotesk/files/familjen-grotesk-latin-wght-normal.woff2' };
  await page.route('**fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', headers: { 'access-control-allow-origin': '*' }, body: Object.entries(F).map(([n, f]) => `@font-face{font-family:"${n}";font-weight:${n[0] === 'F' ? '400 700' : 400};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'node_modules', f)).toString('base64')})}`).join('') }));
  await page.route('**cdn.jsdelivr.net/npm/three@*/**', r => { const p = r.request().url().split(/three@[^/]+\//)[1]; r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(root, 'node_modules/three', p.replace('.min.js', '.js'))) }); });
  return { page, errors, url: `http://localhost:${srv.address().port}`, close: async () => { await browser.close(); srv.close(); } };
}
