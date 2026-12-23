// node test/cart.mjs <id> '<script>'   -> test/out/<id>.png (label first, then a frame per "!" , 2x, 4 per row)
// script tokens, space separated:  60 = run 60 frames idle · a = tap A (3 frames held, 3 idle) · left:30 = hold left 30 frames
//   left+a:10 = hold both · w0.8:30 = whammy at 0.8 for 30 frames · ! = capture · x20(a 10) = repeat group 20 times
//   js:EXPR = run EXPR in the page, `game` is the running cart (expose test hooks as properties on the returned object if useful)
import fs from 'fs'; import { boot } from './server.mjs';
const [, , id, src = '30 ! a 60 ! 120 !'] = process.argv;
const expand = s => { let p; while (p !== s) { p = s; s = s.replace(/x(\d+)\(([^()]*)\)/g, (_, n, b) => (b + ' ').repeat(+n)); } return s; };
const { page, errors, url, close } = await boot(); await page.goto(url + '/bench.html'); await page.waitForFunction('window.ready'); await page.evaluate(i => load(i), id);
const shots = [await page.evaluate('label()')];
for (const tok of expand(src).trim().split(/\s+/)) {
  if (tok === '!') shots.push(await page.evaluate('shot()'));
  else if (tok.startsWith('js:')) console.log(tok, JSON.stringify(await page.evaluate(tok.slice(3))));
  else if (/^\d+$/.test(tok)) await page.evaluate(n => step(n, []), +tok);
  else { const [k, n] = tok.split(':'); const m = k.match(/^w(-?[\d.]+)$/); if (m) await page.evaluate(([n, w]) => step(n, [], w), [+(n || 10), +m[1]]); else { await page.evaluate(([n, k]) => step(n, k), [+(n || 3), k.split('+')]); if (!n) await page.evaluate(() => step(3, [])); } }
}
await page.setContent(`<body style="margin:0;background:#444;display:grid;grid-template-columns:repeat(4,480px);gap:6px">${shots.map(s => `<img src="${s}" style="width:480px;image-rendering:pixelated">`).join('')}`);
await page.setViewportSize({ width: 1938, height: Math.ceil(shots.length / 4) * 406 }); await page.waitForTimeout(200);
fs.mkdirSync('test/out', { recursive: true }); await page.screenshot({ path: `test/out/${id}.png` }); await close();
console.log(errors.length ? 'ERRORS\n' + errors.join('\n') : 'no errors', `test/out/${id}.png`);
