import * as THREE from 'three';
import { W, H, PAL, loadFonts, text, audio, midi, save, drawSwapnil, MINI } from './os.js';
import { buildConsole, buildCart, studio } from './body.js';
import { THEMES } from './themes.js';
import { Guitar, STRINGS } from './guitar.js';
import home from './home.js';
import riff from './carts/riff.js';
import lift from './carts/lift.js';
import ship from './carts/ship.js';
import cable from './carts/cable.js';

const $ = id => document.getElementById(id), stage = $('stage'), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
const lerp = (a, b, k) => a + (b - a) * k, ease = k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
await Promise.all([loadFonts(), ...['700 20px "Familjen Grotesk"', '40px Yellowtail'].map(f => Promise.race([document.fonts.load(f), new Promise(r => setTimeout(r, 2500))]).catch(() => {}))]);

/* ---------- playable strings behind the console ---------- */
const sc = $('strings'), sg = sc.getContext('2d'), strings = [40, 45, 50, 55, 59, 64].map((n, i) => ({ n, w: 4.2 - i * .55, a: 0, at: .5, t: 0 }));
let sdirty = true, theme = THEMES[0];
const neck = document.createElement('canvas');
function pluckString(s, at, k = 1) { s.a = 9 * k; s.at = at; s.t = 0; sdirty = true; audio.pluck(midi(s.n + 12 + theme.tune), { gain: (theme.drive > .5 ? .15 : .22) * k, dur: 2, drive: theme.drive }); }
/** The fretboard is painted once per size and look; only the strings redraw. */
function paintNeck() {
  const w = innerWidth, h = innerHeight, N = theme.neck; neck.width = sc.width; neck.height = sc.height; const q = neck.getContext('2d'); q.setTransform(sc.width / w, 0, 0, sc.height / h, 0, 0); q.fillStyle = N.wood; q.fillRect(0, 0, w, h);
  let r = 7; const R = () => (r = r * 16807 % 2147483647) / 2147483647;
  if (!N.plain) for (let i = 0; i < h * 1.5; i++) { const y = R() * h, x = R() * w * 1.3 - w * .15, l = 60 + R() * w * .6, d = (R() - .5) * 10; q.strokeStyle = R() > .42 ? N.dark : N.light; q.globalAlpha = .08 + R() * .3; q.lineWidth = .5 + R() * 1.6; q.beginPath(); q.moveTo(x, y); q.bezierCurveTo(x + l * .3, y + d, x + l * .7, y - d, x + l, y + d * .4); q.stroke(); }
  q.globalAlpha = 1; const fw = Math.max(230, w / 3.2);
  for (let x = w / 2 - fw * 3; x < w + fw; x += fw) for (const y of [.3, .67]) { q.fillStyle = N.dark; q.beginPath(); q.arc(x, h * y + 1.5, 16, 0, 7); q.fill(); q.fillStyle = N.inlay; q.beginPath(); q.arc(x, h * y, 15, 0, 7); q.fill(); }
  for (let x = w / 2 - fw * 3.5; x < w + fw; x += fw) { q.fillStyle = N.dark; q.fillRect(x - 5, 0, 13, h); q.fillStyle = N.fret; q.fillRect(x - 3, 0, 6, h); q.fillStyle = '#ffffff66'; q.fillRect(x - 1.5, 0, 1.5, h); q.fillStyle = '#00000055'; q.fillRect(x + 1.5, 0, 1.5, h); }
}
function drawStrings(dt) {
  if (!sdirty) return; sdirty = false;
  const w = innerWidth, h = innerHeight; sg.setTransform(1, 0, 0, 1, 0, 0); sg.drawImage(neck, 0, 0); sg.setTransform(sc.width / w, 0, 0, sc.height / h, 0, 0);
  strings.forEach((s, i) => {
    s.t += dt; s.a *= Math.exp(-dt * 2.6); if (s.a > .15) sdirty = true; else s.a = 0;
    const y = s.y = h * (.17 + i * .125), d = Math.sin(s.t * 75) * s.a;
    for (const [o, c, lw] of [[s.w + 5, '#0000006b', s.w], [0, i < 3 ? '#c9b48f' : '#cfd3d2', s.w], [-s.w * .25, '#ffffff70', s.w * .3]]) { sg.strokeStyle = c; sg.lineWidth = lw; sg.beginPath(); sg.moveTo(-5, y + o); sg.quadraticCurveTo(w * s.at, y + o + d * 2, w + 5, y + o); sg.stroke(); }
  });
}

/* ---------- three ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: stage, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { $('wait').textContent = 'This console needs WebGL, which is off in this browser. The links still work.'; panel('links'); throw e; }
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 100); scene.environment = studio(renderer);
const key = new THREE.DirectionalLight('#fff1dc', 1.3); key.position.set(-4, 8, 9); scene.add(key);
const lcdCanvas = document.createElement('canvas'); lcdCanvas.width = W; lcdCanvas.height = H;
const g = lcdCanvas.getContext('2d'); g.imageSmoothingEnabled = false;
const tex = new THREE.CanvasTexture(lcdCanvas); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
const con = buildConsole(tex), rig = new THREE.Group(); rig.add(con.root); scene.add(rig);
{ const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), r = q.createRadialGradient(64, 64, 10, 64, 64, 64); r.addColorStop(0, 'rgba(8,3,2,.75)'); r.addColorStop(.55, 'rgba(8,3,2,.45)'); r.addColorStop(1, 'rgba(8,3,2,0)'); q.fillStyle = r; q.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(13, 17), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.position.set(.5, -.7, -3.5); m.renderOrder = -1; scene.add(m); }

/* ---------- cartridges ---------- */
const CARTS = [riff, lift, ship, cable].map(cart => {
  const { group, canvas } = buildCart(cart), b = document.createElement('button'), i = document.createElement('i'); group.visible = false; con.root.add(group);
  i.style.background = cart.color; i.append(canvas); b.append(i, cart.title); b.onclick = () => insert(o); $('carts').append(b);
  const o = { cart, group, b }; return o;
});
const PARK = 5.95; // height of a cartridge that is fully in

/* ---------- state ---------- */
const KEYS = ['up', 'down', 'left', 'right', 'a', 'b', 'start'], keyHeld = {}, ptrHeld = {}, padHeld = {}, strHeld = {}, SRC = [keyHeld, ptrHeld, padHeld, strHeld], input = { down: {}, hit: {}, up: {}, whammy: 0 };
const force = new URLSearchParams(location.search).get('hour'); // for testing only
const api = { shake: v => { shake = Math.max(shake, clamp(v, 0, 1)); try { pad?.vibrationActuator?.playEffect('dual-rumble', { duration: 60 + v * 160, strongMagnitude: clamp(v, 0, 1), weakMagnitude: clamp(v * .6, 0, 1) })?.catch?.(() => {}); } catch {} }, flash: () => { flash = 1; }, hour: force == null ? null : +force };
let mode = 'home', now = null, clock = 0, T = 0, game = home.start(api), shake = 0, flash = 0;
let yaw = calm ? 0 : -.5, pitch = calm ? 0 : .16, vy = 0, vp = 0, face = 0, tiltX = 0, tiltY = 0, drag = null, dip = 0, dipV = 0, zoom = 0;
let bar = 0, barV = 0, barKey = 0, barDrag = null, padBar = 0, wheelBar = 0, look = clamp(save.get('look', 0) | 0, 0, THEMES.length - 1), pad = null, queuedEject = false, hintT = 0;
const gtr = new Guitar(); setLook(look); audio.volume = save.get('volume', .7); setKnobs();
function setKnobs() { con.parts.volume.rotation.z = 2.2 - audio.volume * 4.4; con.parts.finish.userData.to = -look * 1.2566; }
function setLook(i, loud) {
  look = (i + THEMES.length) % THEMES.length; theme = THEMES[look]; con.setTheme(look); theme.mini.forEach((c, k) => { MINI[k] = c; }); setKnobs(); paintNeck(); sdirty = true;
  ['--ground', '--deep', '--soft'].forEach((v, k) => root.style.setProperty(v, theme.ui[k]));
  if (loud) { save.set('look', look); (theme.drive > .5 ? [28, 35, 40] : [40, 47, 52, 56, 59, 64]).forEach((n, k) => { audio.pluck(midi(n + 12 + theme.tune), { delay: k * .045, gain: theme.drive ? .16 : .24, dur: 1.9, drive: theme.drive }); strings[k].a = 8; strings[k].t = 0; }); tell(theme.name + '. Turn the guitar knob for the next one.'); if (!calm) { vy += 9; face += 2; } }
}
function tell(t) { $('hint').textContent = t; hintT = 3.5; }
const HINT = touch ? 'Pick a cartridge. Spin it, bend the bar, strum the strings.' : 'Pick a cartridge. Spin it, bend the chrome bar, strum the strings.';
const ui = () => { root.classList.toggle('busy', mode !== 'home'); root.classList.toggle('playing', mode !== 'home'); $('eject').hidden = mode === 'home'; $('looks').hidden = mode !== 'home'; $('keys').hidden = mode === 'home' || touch; $('hint').textContent = HINT; };

function insert(o) { if (mode !== 'home') return; audio.unlock(); stage.focus({ preventScroll: true }); now = o; mode = 'insert'; clock = 0; queuedEject = false; face = Math.round(face / 2) * 2; now.clunk = false; now.group.visible = true; game.stop?.(); audio.noise(.25, { freq: 600, gain: .08 }); ui(); }
function eject() { if (mode === 'insert') queuedEject = true; if (mode !== 'play' && mode !== 'boot') return; game?.stop?.(); mode = 'eject'; clock = 0; dipV -= 5; audio.noise(.06, { freq: 900, gain: .4 }); audio.tone(180, .12, { slide: 420, type: 'triangle', gain: .2 }); ui(); }

/* ---------- pressing things ---------- */
function click(k, on) {
  if (on) { audio.noise(.02, { freq: 2600, gain: .16 }); audio.tone(k === 'a' || k === 'b' ? 150 : 110, .035, { type: 'triangle', gain: .13 }); try { navigator.vibrate?.(7); } catch {} } else audio.noise(.015, { freq: 3600, gain: .06 });
}
const any = k => SRC.some(m => m[k]);
const setHeld = (map, k, on) => { if (!!map[k] === on) return; const was = any(k); map[k] = on; const is = any(k); if (was !== is) { if (map !== strHeld) click(k, is); if (is) queued[k] = true; } };
const queued = {}; // a press shorter than one frame still counts
/* keys: what the screen says is what the keyboard does, and anything can be changed */
const DEF = { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], a: ['KeyA', 'KeyZ', 'Space', 'Enter'], b: ['KeyB', 'KeyX', 'Backspace'], start: ['KeyP'], bend: ['KeyV', 'ShiftLeft', 'ShiftRight'], eject: ['Escape'] };
let mine = save.get('keys', {}), MAP = {}, learning = null;
if (!mine || typeof mine !== 'object') mine = {};
const NAME = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc', ShiftLeft: 'Shift', ShiftRight: 'Shift' }, nameOf = c => NAME[c] || String(c).replace(/^(Key|Digit)/, ''), first = k => mine[k] || DEF[k][0];
/** Every key that really works for a control right now, best known first, so nothing is a secret. */
const keysOf = k => [...new Set((mine[k] ? [mine[k]] : DEF[k]).filter(c => MAP[c] === k && c !== 'Enter' && c !== 'Backspace').map(nameOf))];
function remap() {
  MAP = {}; for (const k in DEF) if (!mine[k]) for (const c of DEF[k]) MAP[c] = k; for (const k in DEF) if (mine[k]) MAP[mine[k]] = k;
  document.querySelectorAll('[data-key]').forEach(b => { const k = b.dataset.key; b.textContent = learning === k ? 'Press a key' : nameOf(first(k)); });
  $('keys').replaceChildren(...[['move', 'left', 'up', 'down', 'right'], ['A', 'a'], ['B', 'b'], ['bend', 'bend'], ['eject', 'eject']].map(([label, ...ks]) => {
    const p = document.createElement('span'); ks.forEach(k => keysOf(k).forEach((n, j) => { if (j) p.append('or'); const i = document.createElement('kbd'); i.dataset.lit = k; i.textContent = n; p.append(i); }));
    if (keysOf(ks[0])[0] !== label) p.append(label); return p; }));
  document.querySelectorAll('[data-also]').forEach(e => { const r = keysOf(e.dataset.also).slice(1); e.textContent = r.length ? 'or ' + r.join(', ') : ''; });
}
document.querySelectorAll('[data-key]').forEach(b => { b.onclick = () => { learning = learning === b.dataset.key ? null : b.dataset.key; remap(); }; });
$('reset').onclick = () => { mine = {}; learning = null; save.set('keys', mine); remap(); };
remap();
const paused = () => !!document.querySelector('aside.open');
addEventListener('keydown', e => {
  if (learning) { e.preventDefault(); e.stopImmediatePropagation(); if (e.code && e.key !== 'Escape' && e.key !== 'Tab') { for (const k in mine) if (mine[k] === e.code) delete mine[k]; mine[learning] = e.code; save.set('keys', mine); } learning = null; remap(); return; }
  if (paused()) return; if (e.metaKey || e.ctrlKey || e.altKey) return;
  const onButton = document.activeElement?.closest?.('button,a'); if (onButton && (e.key === 'Enter' || e.key === ' ')) return;
  audio.unlock(); const k = MAP[e.code]; if (!k) return; e.preventDefault(); if (e.repeat) return;
  if (k === 'eject') eject(); else if (k === 'bend') barKey = 1; else setHeld(keyHeld, k, true);
}, true);
addEventListener('keyup', e => { const k = MAP[e.code]; if (k === 'bend') barKey = 0; else if (k && k !== 'eject') setHeld(keyHeld, k, false); });
const letGo = () => { for (const k of KEYS) { setHeld(keyHeld, k, false); setHeld(ptrHeld, k, false); } barKey = 0; barDrag = drag = null; ptrs.clear(); };
addEventListener('blur', letGo);

const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), ptrs = new Map();
function pick(e) { v2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(v2, cam); const h = ray.intersectObjects(con.hits, false)[0]; return h && { k: h.object.userData.k, p: h.object.userData.k === 'pad' ? h.object.worldToLocal(h.point.clone()) : null }; }
const padKeys = p => { const o = {}; if (Math.hypot(p.x, p.y) > .16) { const a = Math.atan2(p.y, p.x) / (Math.PI / 4), s = (Math.round(a) + 8) % 8; if (s % 2 === 0) o[['right', 'up', 'left', 'down'][s / 2]] = 1; else { const q = Math.abs(p.x) > Math.abs(p.y); o[q ? (p.x > 0 ? 'right' : 'left') : (p.y > 0 ? 'up' : 'down')] = 1; } } return o; };
function syncPtr() { const on = {}; for (const p of ptrs.values()) Object.assign(on, p.keys); for (const k of KEYS) setHeld(ptrHeld, k, !!on[k]); }
let lastY = null;
const spots = ['a', 'b', 'start', 'pad'], vv = new THREE.Vector3();
/** In play, a thumb that lands just beside a button still means the button. */
function near(e) { let best = null, bd = 46; for (const m of con.hits) { const k = m.userData.k; if (!spots.includes(k)) continue; m.getWorldPosition(vv).project(cam); const x = (vv.x + 1) / 2 * innerWidth, y = (1 - vv.y) / 2 * innerHeight, px = innerHeight / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.z), r = (k === 'pad' ? 1.4 : k === 'start' ? .5 : .8) * px, d = Math.hypot(e.clientX - x, e.clientY - y) - r; if (d < bd) { bd = d; best = { k, p: k === 'pad' ? { x: e.clientX - x, y: y - e.clientY } : null }; } } return best; }
stage.addEventListener('pointerdown', e => {
  audio.unlock(); stage.focus({ preventScroll: true }); try { stage.setPointerCapture(e.pointerId); } catch {}
  let h = pick(e); if (mode === 'play' && (!h || h.k === 'body')) h = near(e) || h; const P = { keys: {}, k: h?.k, x: e.clientX, y: e.clientY, t: performance.now(), x0: e.clientX, y0: e.clientY }; ptrs.set(e.pointerId, P);
  if (h?.k === 'pad') P.keys = padKeys(h.p); else if (KEYS.includes(h?.k)) P.keys = { [h.k]: 1 };
  else if (h?.k === 'whammy') barDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  else if (h?.k === 'screen' && mode === 'play') { if (e.button === 2) P.keys = { b: 1 }; else P.touchscreen = true; }
  else if (h?.k === 'finish') { click('a', true); setLook(look + 1, true); }
  else if (h?.k === 'volume') { const v = audio.volume > .85 ? 0 : audio.volume > .5 ? 1 : audio.volume > .1 ? .7 : .35; audio.volume = v; save.set('volume', v); setKnobs(); click('a', true); audio.tone(440, .12, { delay: .05 }); tell(v ? `Volume ${Math.round(v * 11)}.` : 'Muted.'); }
  else if (!drag && (mode !== 'play' || !h)) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), empty: !h }; vy = vp = 0; if (!h) strum(e.clientY - 12, e.clientY + 12, e.clientX); }
  syncPtr();
});
function strum(y0, y1, x) { const a = Math.min(y0, y1), b = Math.max(y0, y1); for (const s of strings) if (s.y >= a && s.y < b) pluckString(s, clamp(x / innerWidth, .1, .9), clamp((b - a) / 40, .45, 1)); }
stage.addEventListener('pointermove', e => {
  const P = ptrs.get(e.pointerId);
  if (barDrag?.id === e.pointerId) { const r = innerHeight * .11; bar = clamp((barDrag.x - e.clientX + (e.clientY - barDrag.y)) / r, -1, 1); barV = 0; return; }
  if (drag?.id === e.pointerId && drag.empty) { strum(drag.y, e.clientY, e.clientX); drag.y = e.clientY; return; }
  if (P?.touchscreen) { const dx = e.clientX - P.x, dy = e.clientY - P.y; if (Math.hypot(dx, dy) > 15) { P.keys = { [Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')]: 1 }; P.swiped = true; P.x = e.clientX; P.y = e.clientY; syncPtr(); } return; }
  if (drag?.id === e.pointerId) { const n = performance.now(), dt = Math.max(.008, (n - drag.t) / 1000), dx = (e.clientX - drag.x) * .0085, dy = (e.clientY - drag.y) * .006; yaw += dx; pitch = clamp(pitch + dy, -.85, .85); vy = lerp(vy, dx / dt, .5); vp = clamp(dy / dt, -3, 3); vy = clamp(vy, -15, 15); drag.x = e.clientX; drag.y = e.clientY; drag.t = n; return; }
  if (P && P.k === 'pad') { const h = pick(e); if (h?.k === 'pad') { P.keys = padKeys(h.p); syncPtr(); } return; }
  if (P) return;
  tiltX = e.clientX / innerWidth * 2 - 1; tiltY = e.clientY / innerHeight * 2 - 1;
  const h = pick(e); stage.style.cursor = !h ? 'default' : h.k === 'body' || h.k === 'whammy' ? 'grab' : 'pointer';
  if (!h && lastY != null && mode === 'home') strum(lastY, e.clientY, e.clientX); lastY = e.clientY;
});
const release = e => {
  const P = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); if (P?.touchscreen && !P.swiped && !P.held) { queued.a = true; click('a', true); }
  if (P?.k === 'screen' && mode === 'home' && performance.now() - P.t < 350 && Math.hypot(e.clientX - P.x0, e.clientY - P.y0) < 8) { queued.a = true; click('a', true); } if (barDrag?.id === e.pointerId) { barDrag = null; audio.noise(.03, { freq: 700, gain: .12 }); }
  if (drag?.id === e.pointerId) { const stale = performance.now() - drag.t > 90, wasEmpty = drag.empty; drag = null; if (wasEmpty) return syncPtr(); if (stale) vy = 0; const half = Math.PI; face = Math.round((yaw + clamp(vy, -14, 14) * .22) / half); if (mode !== 'home') face = Math.round(face / 2) * 2; }
  syncPtr();
};
stage.addEventListener('pointerup', release); stage.addEventListener('pointercancel', release); stage.addEventListener('contextmenu', e => e.preventDefault());

stage.addEventListener('wheel', e => { e.preventDefault(); wheelBar = clamp(wheelBar + e.deltaY * .004, -1, 1); }, { passive: false });
function pollPad() {
  let p; try { p = [...(navigator.getGamepads?.() || [])].find(x => x && x.connected); } catch {} if (!!p !== !!pad) $('padstate').textContent = p ? 'Connected. Go.' : 'Plug one in and press any button.'; pad = p; if (!p) return;
  const b = i => !!p.buttons[i]?.pressed, x = p.axes[0] || 0, y = p.axes[1] || 0; if (p.buttons.some(q => q.pressed)) audio.unlock();
  const s = { up: b(12) || y < -.5, down: b(13) || y > .5, left: b(14) || x < -.5, right: b(15) || x > .5, a: b(0), b: b(1) || b(2), start: b(9) }; for (const k of KEYS) setHeld(padHeld, k, !!s[k]);
  const r = p.axes[3] || 0; padBar = Math.abs(r) > .15 ? r : p.buttons[7]?.value || 0; if (b(8)) eject();
}

/* ---------- panels and the real guitar ---------- */
addEventListener('panel', () => { letGo(); if (!paused()) { learning = null; remap(); stage.focus({ preventScroll: true }); } });
$('eject').onclick = () => { eject(); stage.focus({ preventScroll: true }); }; $('looks').onclick = () => { audio.unlock(); setLook(look + 1, true); };
$('lamps').replaceChildren(...STRINGS.map(([n, , k]) => { const s = document.createElement('span'), b = document.createElement('b'); b.textContent = n; s.append(b, { left: '←', right: '→', up: '↑', down: '↓', a: 'A', b: 'B' }[k]); return s; }));
$('jack').onclick = async () => {
  const b = $('jack'), n = $('jacknote'); if (gtr.on) { gtr.stop(); for (const k of KEYS) setHeld(strHeld, k, false); b.textContent = 'Plug in'; n.textContent = 'Unplugged.'; return; }
  n.textContent = 'Asking for your microphone…';
  try { await gtr.start(); b.textContent = 'Unplug'; n.textContent = 'Listening. Pluck an open string and watch it light up. Headphones help, so it hears you and not the game.'; }
  catch (e) { n.textContent = e?.name === 'NotFoundError' ? 'No microphone or audio interface found.' : 'The microphone is not available here. Allow it in the browser, then try again.'; }
};
let lit = -1;
function pollStrings(dt) {
  if (!gtr.on) return; gtr.poll(dt); const s = gtr.tr.string; if (s !== lit) { lit = s; [...$('lamps').children].forEach((e, i) => e.classList.toggle('on', i === s)); if (s >= 0) { strings[s].a = 9; strings[s].t = 0; sdirty = true; } }
  STRINGS.forEach(([, , k], i) => setHeld(strHeld, k, !paused() && i === s)); if (gtr.tr.hits !== pollStrings.n) { pollStrings.n = gtr.tr.hits; if (s >= 0 && !paused()) queued[STRINGS[s][2]] = true; }
}

/* ---------- layout: fit a box of the console into the free part of the window ---------- */
const FRAME = { x: .42, y: -.05, w: 8.7, h: 11.9 }, PLAY = { x: .3, y: .92, w: 8.2, h: 10.0 };
let trayH = 150;
function size() {
  const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(r); renderer.setSize(w, h, false);
  sc.width = w * r; sc.height = h * r; sdirty = true; paintNeck(); trayH = $('tray').offsetHeight; cam.aspect = w / h;
}
function frame() {
  const w = innerWidth, h = innerHeight, z = ease(clamp(zoom, 0, 1)), top = h <= 500 ? 10 : lerp(66, 58, z), short = h <= 500 && w > h * 1.3, bot = lerp(short ? 8 : trayH + 8, short ? 4 : 10, z), side = short ? lerp($('tray').offsetWidth, 0, z) : 0;
  const tall = h > w * 1.35, P = tall ? { ...PLAY, y: .3, h: 12.4 } : PLAY, f = { x: lerp(FRAME.x, P.x, z), y: lerp(FRAME.y, P.y, z), w: lerp(FRAME.w, P.w, z), h: lerp(FRAME.h, P.h, z) };
  const ah = Math.max(120, h - top - bot), px = Math.min(ah / f.h, (w - side - 8) / f.w), dist = h / px / (2 * Math.tan(cam.fov * Math.PI / 360));
  const oy = (top + ah / 2 - h / 2) / px; cam.position.set(f.x + side / 2 / px, f.y + oy, dist + .95); cam.updateProjectionMatrix();
}

/* ---------- screen content ---------- */
function bootScreen(t) {
  g.fillStyle = PAL.ink; g.fillRect(0, 0, W, H); const cols = [PAL.red, PAL.coral, PAL.gold, PAL.mint, PAL.teal, PAL.sky];
  cols.forEach((c, i) => { const k = clamp((t - i * .07) / .3, 0, 1); g.fillStyle = c; g.fillRect(0, 66 + i * 8, Math.round(W * k), 2 + (i % 2)); });
  if (t > .5) { const k = clamp((t - .5) / .18, 0, 1), y = Math.round(lerp(-20, 78, k * k)); g.fillStyle = PAL.ink; g.fillRect(48, y - 6, 144, 28); text(g, 'SWAP 96', 120, y, { font: 'big', scale: 2, align: 'center', color: PAL.cream, shadow: PAL.wine }); }
  if (t > .85) drawSwapnil(g, 120, 168 - Math.round(Math.abs(Math.sin(t * 9)) * 4), { pose: 'cheer', t, mood: 'happy' });
}

/* ---------- loop ---------- */
function tick(dt) {
  T += dt; clock += dt; pollPad(); pollStrings(dt); if (hintT > 0 && (hintT -= dt) <= 0) $('hint').textContent = HINT;
  for (const P of ptrs.values()) if (P.touchscreen && !P.swiped && !P.held && performance.now() - P.t > 80) { P.held = true; P.keys = { a: 1 }; syncPtr(); }
  for (const k of KEYS) { const again = queued[k] && input.down[k] && !strHeld[k] ? false : queued[k], d = any(k) || !!again; input.hit[k] = d && !input.down[k]; input.up[k] = !d && !!input.down[k]; if (strHeld[k] && queued[k]) input.hit[k] = true; if (input.down[k] !== d) document.querySelectorAll(`[data-lit=${k}]`).forEach(e => e.classList.toggle('on', d)); input.down[k] = d; queued[k] = false; }
  // whammy bar: a sprung lever
  if (!barDrag) { const to = barKey ? Math.sin(T * 26) * .35 + .6   : Math.abs(wheelBar) > .02 ? wheelBar : gtr.on && gtr.tr.bend ? gtr.tr.bend : padBar; wheelBar *= Math.exp(-dt * 7); barV += ((to - bar) * 260 - barV * 13) * dt; bar = clamp(bar + barV * dt, -1, 1); if (Math.abs(bar) < .002 && Math.abs(barV) < .02) bar = barV = 0; }
  input.whammy = bar; audio.bend(-bar * .75);
  // cartridge choreography
  if (now) {
    const G = now.group; let k = 0;
    if (mode === 'insert') {
      k = clock / .85; const hx = now === CARTS[0] ? -3 : now === CARTS[1] ? -1 : now === CARTS[2] ? 1 : 3;
      if (k < 1) { const e = ease(clamp(k, 0, 1)); G.position.set(lerp(hx * 1.2, 0, e), lerp(-11, 9.2, e), lerp(3, 0, clamp((k - .55) / .45, 0, 1)) + Math.sin(e * Math.PI) * 2.2 - .12); G.rotation.set(Math.sin(e * Math.PI) * -.5, 0, (1 - e) * -.5 * Math.sign(hx)); G.scale.setScalar(lerp(.75, 1, e)); }
      else { const q = clamp((clock - .95) / .13, 0, 1); G.rotation.set(0, 0, 0); G.scale.setScalar(1); G.position.set(0, lerp(9.2, PARK, q * q), -.12); if (q === 1 && !now.clunk) { now.clunk = true; dipV = -9; shake = .35; flash = 1; audio.noise(.09, { freq: 240, gain: .9, type: 'lowpass' }); audio.noise(.03, { freq: 2200, gain: .4 }); audio.tone(82, .16, { type: 'triangle', gain: .4, slide: 45 }); } if (clock > 1.35) { mode = 'boot'; clock = 0; if (queuedEject) { queuedEject = false; eject(); return; } [52, 59, 64, 68, 71, 76].forEach((n, i) => audio.pluck(midi(n + theme.tune), { delay: i * .07, gain: theme.drive ? .2 : .28, dur: 1.8, drive: i > 3 ? .5 : theme.drive })); } }
    } else if (mode === 'eject') { k = clamp(clock / .7, 0, 1); G.position.set(0, k < .3 ? lerp(PARK, 9, ease(k / .3)) : lerp(9, -14, ((k - .3) / .7) ** 2), k < .3 ? -.12 : -.12 + (k - .3) * 7); G.rotation.set(k > .3 ? (k - .3) * 5 : 0, 0, k > .3 ? (k - .3) * 1.4 : 0); if (k === 1) { G.visible = false; now = null; mode = 'home'; game = home.start(api); ui(); } }
    else G.position.set(0, PARK, -.12);
  }
  if (mode === 'boot' && clock > 1.7) { mode = 'play'; game = now.cart.start(api); g.setTransform(1, 0, 0, 1, 0, 0); input.hit = {}; }
  // screen
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = false;
  if (mode === 'insert' || mode === 'eject') { g.fillStyle = PAL.ink; g.fillRect(0, 0, W, H); if (mode === 'eject' && clock < .16) { g.fillStyle = PAL.cream; g.fillRect(0, 89, W, 2); } } else if (mode === 'boot') bootScreen(clock);
  else { try { if (!paused()) game.update(dt, input); game.draw(g); } catch (e) { console.error(e); if (mode === 'play') eject(); } }
  tex.needsUpdate = true;
  // body physics
  zoom = clamp(zoom + (mode === 'home' || mode === 'eject' ? -dt : mode === 'insert' && clock < .9 ? 0 : dt) * 1.7, 0, 1);
  if (!drag) { const f = face * Math.PI; vy += ((f - yaw) * 62 - vy * 11) * dt; vp += (-pitch * 70 - vp * 12) * dt; yaw += vy * dt; pitch += vp * dt; }
  dipV += (-dip * 420 - dipV * 17) * dt; dip += dipV * dt; shake = Math.max(0, shake - dt * 2.4); flash = Math.max(0, flash - dt * 3);
  const loose = calm ? 0 : lerp(1, .22, zoom), jx = (Math.random() - .5) * shake * .22 * (calm ? .2 : 1), d = input.down, fx = (d.right ? 1 : 0) - (d.left ? 1 : 0), fy = (d.down ? 1 : 0) - (d.up ? 1 : 0);
  rig.position.set(jx, dip * .5 + jx * .7 + Math.sin(T * 1.1) * .09 * loose, 0);
  rig.rotation.set(pitch + tiltY * .1 * loose + Math.sin(T * .9) * .02 * loose - dip * .1 + jx * .08, yaw + tiltX * .17 * loose + Math.sin(T * .7) * .05 * loose, jx * .1 + bar * .02);
  const go = (p, z, k = .45) => p.position.z += (z - p.position.z) * k, Pz = con.parts;
  Pz.pad.rotation.x = lerp(Pz.pad.rotation.x, fy * .12, .5); Pz.pad.rotation.y = lerp(Pz.pad.rotation.y, fx * .12, .5); go(Pz.a, d.a ? .8 : 1.07, d.a ? .75 : .4); go(Pz.b, d.b ? .8 : 1.07, d.b ? .75 : .4); go(Pz.start, d.start ? .82 : .9);
  Pz.whammy.rotation.set(bar * .1, bar * -.12, bar * .24); Pz.finish.rotation.z = lerp(Pz.finish.rotation.z, Pz.finish.userData.to, .2);
  con.lcd.uniforms.bend.value = Math.abs(bar) < .01 ? 0 : bar; con.lcd.uniforms.t.value = T; con.led.material.color.set(mode === 'home' ? '#7a1420' : '#ff3b4e').lerp(new THREE.Color('#ffffff'), flash);
}
let last = 0;
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if (document.hidden) return; tick(dt); frame(); drawStrings(dt); renderer.render(scene, cam); }
addEventListener('resize', size); addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
ui(); size(); setLook(look); $('wait').remove();
if (location.search.includes('manual')) window.dbg = { step(n, dt = 1 / 60) { for (let i = 0; i < n; i++) tick(dt); frame(); drawStrings(dt); renderer.render(scene, cam); }, insert: i => insert(CARTS[i]), eject, face: v => { face = v; yaw = v * Math.PI; vy = 0; }, bar: v => { bar = v; barDrag = { id: -1 }; }, key: (k, on) => setHeld(keyHeld, k, on), look: i => setLook(i), near, get mode() { return mode; }, get game() { return game; }, size };
else requestAnimationFrame(loop);
