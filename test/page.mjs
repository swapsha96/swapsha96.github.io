// node test/page.mjs out w h 'js; js' ... : each remaining arg is run (window.dbg) then captured
import { boot } from './server.mjs'; import fs from 'fs';
const [, , out, w, h, q, ...steps] = process.argv; fs.mkdirSync('test/out', { recursive: true });
const { page, errors, url, close } = await boot({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: +w < 500 });
await page.goto(url + '/index.html?manual&' + q); await page.waitForFunction('window.dbg', null, { timeout: 30000 }).catch(() => {});
let i = 0; for (const s of steps) { await page.evaluate(s); await page.waitForTimeout(500); await page.screenshot({ path: `test/out/${out}${i++}.png` }); }
console.log(errors.join('\n') || 'no errors'); await close();
