// Ship it Friday: 5:58 pm, on call, bugs crawling towards PROD.
import { W, H, PAL, text, wrap, drawSwapnil, audio, midi, save } from '../os.js';

const FLOOR = 157, PLAY = 50, PROD = 194, MINX = 14, MAXX = 182;
const VENTS = [26, 72, 118, 164];
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function disc(g, c, x, y, rx, ry) { // ellipse by rows
  x = Math.round(x); y = Math.round(y); rx = Math.max(1, Math.round(rx)); ry = Math.max(1, Math.round(ry));
  g.fillStyle = c;
  for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - (j * j) / ((ry + 0.5) ** 2))); g.fillRect(x - w, y + j, w * 2 + 1, 1); }
}

const KIND = {
  bug:    { c: PAL.coral, d: '#c24a3a', dmg: 6, sp: 22, pop: ['fixed', 'closed', 'typo', 'was DNS', 'merged'],
    log: ['Bug: just a bug. Whack it.', 'Bug: worked on my machine', 'Bug: it was DNS again', 'Bug: missing semicolon'] },
  heisen: { c: '#b79cf0', d: '#7f63c4', dmg: 8, sp: 19, pop: ['found you', 'reproduced!', 'observed'],
    log: ['Heisenbug: hides. Swing anyway!', 'Heisenbug: cannot reproduce', 'Heisenbug: gone when you look'] },
  race:   { c: PAL.mint, d: '#5fae93', dmg: 6, sp: 21, pop: ['in order', 'locked', 'synced'],
    log: ['Race condition: hit both, quick', 'Race condition: second! first!', 'Race condition: add a sleep(1)'] },
  leak:   { c: PAL.sky, d: '#3a8fb5', dmg: 6, sp: 11, pop: ['freed!', 'plugged', 'collected'],
    log: ['Memory leak: grows until hit', 'Memory leak: just add more RAM', 'Memory leak: closed as "cache"'] },
};
const CHAT = [ // time, message, bugs it causes
  [4.5, 'quick question', 0], [12.5, 'small change', 2], [20.5, 'is it done?', 0], [28, 'can we hop on a call?', 0],
  [34.5, 'tiny thing, super urgent', 1], [41, 'one more small change', 3], [46.5, 'is it done now?', 0],
];
const STEPS = [ // seconds, progress at the end, status
  [0.9, 41, 'compiling hopes'], [0.8, 68, 'skipping flaky tests'], [0.7, 68, 'asking nicely'], [0.5, 61, 'wait, what'],
  [0.7, 93, 'do not refresh'], [0.6, 99, 'almost'], [2.1, 99, 'still almost'],
];
const TIERS = [
  { min: 90, title: 'SHIPPED', say: 'zero drama', c: PAL.mint, mood: 'happy', pose: 'cheer', talk: [
    'Deployed on a Friday. I am the night. I am also on call.', 'Prod is up. I will act like this was the plan all along.',
    'Laptop closed. If it breaks now, it is a Monday feature.', 'Clean deploy. Suspicious. I will be awake until 3.'] },
  { min: 65, title: 'MOSTLY SHIPPED', say: 'known issues: some', c: PAL.gold, mood: 'smug', pose: 'shrug', talk: [
    'Those are not bugs. Those are release notes.', 'It is up. Please nobody click anything until Monday.',
    'Some bugs got in. They are early adopters.', 'Mostly fine. That is the backend way of saying fine.'] },
  { min: 35, title: 'ROLLED BACK', say: 'nobody saw that', c: PAL.coral, mood: 'sad', pose: 'shrug', talk: [
    'Rolling back is also shipping. Just in reverse.', 'We never spoke of this deploy. What deploy?',
    'Good news: yesterday\'s version is live again.', 'I blame the frontend. They cannot hear me from here.'] },
  { min: -1, title: 'PROD IS DOWN', say: 'weekend: cancelled', c: '#ff6b74', mood: 'shock', pose: 'flop', talk: [
    'Uptime is a mindset. Mine is currently buffering.', 'The bugs have root now. They seem organised.',
    'Batman never had to write a postmortem.', 'Have we tried turning the business off and on?'] },
];

/* bug sprite; (x,y) is the ground under it */
function drawBug(g, b, x, y, t, o = {}) {
  const K = KIND[b.k]; let c = o.ice ? '#a9e4ff' : K.c, d = o.ice ? PAL.sky : K.d;
  const big = b.k === 'leak' ? b.size : 0, up = o.dazed;
  let rx = 9 + big * 7, ry = 6 + big * 7;
  const wob = Math.sin(t * (b.k === 'leak' ? 5 : 13)); rx += b.sq * 4 + (b.k === 'leak' ? wob : 0); ry -= b.sq * 4 + (b.k === 'leak' ? wob * 0.7 : 0);
  const bob = up || o.ice ? 0 : Math.abs(Math.round(wob * 1.3)), cy = Math.round(y - 3 - ry - bob); x = Math.round(x);
  if (o.ghost) { // unobservable: only a dotted outline and a question mark
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + t; R(g, i & 1 ? K.c : K.d, x + Math.cos(a) * 9, cy + Math.sin(a) * 6, 1, 1); }
    text(g, '?', x - 3, cy - 9, { color: K.c }); return;
  }
  R(g, 'rgba(15,6,24,.55)', x - rx + 1, y - 1, rx * 2 - 1, 2);
  // legs
  for (let i = -1; i <= 1; i++) {
    const k = o.ice ? 0 : Math.round(Math.sin(t * 16 + i * 2) * 2), lx = x + i * Math.round(rx * 0.6);
    if (up) { R(g, d, lx + k, cy - ry - 4, 2, 5); } else { R(g, PAL.ink, lx - 1 + k, y - 5, 4, 5); R(g, d, lx + k, y - 5, 2, 4); }
  }
  disc(g, PAL.ink, x, cy, rx + 1, ry + 1); disc(g, d, x, cy, rx, ry); disc(g, c, x, cy - 1, rx - 1, ry - 1);
  R(g, '#fff', x - rx * 0.55, cy - ry * 0.65, 3, 1); R(g, '#fff', x - rx * 0.7, cy - ry * 0.65 + 1, 1, 2);
  if (b.k === 'bug') { R(g, d, x - 6, cy + 1, 2, 2); R(g, d, x - 2, cy - 3, 2, 2); R(g, d, x - 3, cy + 3, 2, 1); }
  if (!up) { // antennae
    const s = Math.round(wob);
    R(g, PAL.ink, x + 3, cy - ry - 4, 1, 4); R(g, PAL.ink, x + 7, cy - ry - 3, 1, 4);
    R(g, c, x + 2 + s, cy - ry - 6, 2, 2); R(g, c, x + 7 + s, cy - ry - 5, 2, 2);
  }
  // face looks right, towards PROD
  const ex = x + Math.round(rx * 0.15), ey = cy - 4 - Math.round(big * 3);
  if (up) { for (const a of [0, 6]) { R(g, PAL.ink, ex - 2 + a, ey + 2, 3, 1); R(g, PAL.ink, ex - 1 + a, ey + 1, 1, 3); } }
  else {
    for (const a of [0, 5]) { R(g, '#fff', ex - 1 + a, ey, 4, 5); R(g, PAL.ink, ex + 1 + a, ey + 2, 2, 2); }
    if (b.k === 'heisen') { R(g, PAL.ink, ex - 2, ey - 1, 10, 1); R(g, PAL.ink, ex - 2, ey, 1, 5); R(g, PAL.ink, ex + 3, ey, 1, 5); R(g, PAL.ink, ex + 8, ey, 1, 5); R(g, PAL.ink, ex - 2, ey + 5, 11, 1); }
    if (b.k === 'leak' && b.size > 0.55) R(g, PAL.ink, ex + 1, ey + 7, 5, 3); else R(g, PAL.ink, ex + 2, ey + 6, 3, 1);
  }
  if (b.k === 'race') { R(g, PAL.red, x - rx + 1, cy - 4, rx, 2); disc(g, PAL.cream, x - 4, cy + 1, 3, 3); R(g, PAL.ink, x - 4, cy - 1, 1, 4); if (b.n) R(g, PAL.ink, x - 6, cy - 1, 1, 4); }
  if (o.ice) { R(g, '#fff', x - rx, cy - ry - 1, 4, 1); R(g, '#fff', x + rx - 4, cy + ry, 4, 1); R(g, '#fff', x + rx - 2, cy - ry + 1, 1, 4); }
}
function drawCup(g, x, y, fill, t) {
  R(g, PAL.ink, x - 1, y - 1, 13, 12); R(g, PAL.cream, x + 9, y + 2, 4, 1); R(g, PAL.cream, x + 12, y + 2, 1, 5); R(g, PAL.cream, x + 9, y + 6, 4, 1);
  R(g, '#5a4652', x, y, 9, 10); const h = Math.round(9 * fill); R(g, fill >= 1 ? '#d98545' : '#94552f', x + 1, y + 9 - h, 7, h);
  R(g, PAL.cream, x, y, 1, 10); R(g, PAL.cream, x + 8, y, 1, 10); R(g, PAL.cream, x, y + 9, 9, 1);
  if (fill >= 1) for (let i = 0; i < 2; i++) R(g, PAL.cream, x + 2 + i * 4 + Math.round(Math.sin(t * 5 + i)), y - 3, 1, 2);
}
function drawManager(g, x, y, talk) { // 20×20
  R(g, PAL.teal, x, y, 20, 20); R(g, PAL.cream, x + 3, y + 15, 14, 5); R(g, PAL.red, x + 9, y + 15, 3, 5);
  R(g, '#e8b48c', x + 4, y + 3, 12, 12); R(g, '#8d8397', x + 3, y + 6, 2, 5); R(g, '#8d8397', x + 15, y + 6, 2, 5); R(g, '#8d8397', x + 5, y + 2, 6, 1);
  R(g, PAL.ink, x + 6, y + 7, 2, 2); R(g, PAL.ink, x + 12, y + 7, 2, 2); R(g, '#8d8397', x + 7, y + 11, 7, 1); R(g, talk ? PAL.wine : PAL.ink, x + 8, y + 12, 5, talk ? 2 : 1);
}
function laptop(g, x, y, mode) {
  if (mode === 'flat') { R(g, PAL.ink, x - 10, y - 3, 21, 6); R(g, '#d8d2de', x - 9, y - 2, 19, 2); R(g, PAL.grey, x - 9, y, 19, 2); return; }
  R(g, PAL.ink, x - 9, y - 7, 18, 13); R(g, '#d8d2de', x - 8, y - 6, 16, 11); R(g, PAL.grey, x - 8, y + 3, 16, 2); R(g, PAL.gold, x - 2, y - 3, 4, 4);
}

function room(g, t, S) {
  const chai = S.chai > 0, hot = S.heat || 0;
  R(g, chai ? '#5a3420' : '#24143a', 0, 0, W, H);
  R(g, chai ? '#6b4024' : '#2d1a47', 0, 16, W, 28);
  // wall sign
  R(g, PAL.ink, 54, 20, 143, 19); R(g, PAL.cream, 55, 21, 141, 17); text(g, 'days since outage:', 58, 21, { color: PAL.ink }); text(g, '0', 186, 21, { color: PAL.red });
  // window with moon
  R(g, PAL.ink, 8, 19, 40, 22); R(g, '#0c2440', 10, 21, 36, 18); disc(g, PAL.cream, 36, 27, 3, 3);
  for (const [a, h] of [[10, 6], [16, 10], [22, 5], [28, 8], [38, 7]]) { R(g, '#1c1030', a, 39 - h, 6, h); R(g, PAL.gold, a + 2, 41 - h, 1, 1); R(g, PAL.gold, a + 4, 43 - h, 1, 1); }
  // alarm lamp
  const on = hot > 0.65 && Math.sin(t * 9) > 0; R(g, PAL.ink, 204, 22, 18, 13); R(g, on ? PAL.red : '#6a1c34', 206, 24, 14, 11); if (on) { R(g, '#ff8a8a', 209, 26, 3, 5); R(g, 'rgba(227,38,63,.16)', 0, 16, W, 148); }
  // racks
  for (let i = 0; i < 4; i++) {
    const v = S.warn ? S.warn[i] : 0, x = 4 + i * 46 + (v > 0 ? Math.round(Math.sin(t * 60)) : 0);
    R(g, PAL.ink, x, 44, 44, 104); R(g, chai ? '#7a5032' : '#3b3560', x + 1, 45, 42, 102); R(g, chai ? '#4a2c1c' : '#211a3c', x + 4, 48, 36, 97);
    for (let r = 0; r < 6; r++) {
      const y = 50 + r * 11; R(g, chai ? '#8d6040' : '#4a4474', x + 5, y, 34, 9); R(g, chai ? '#6e4528' : '#373160', x + 5, y + 7, 34, 2);
      for (let k = 0; k < 5; k++) R(g, chai ? '#5a3822' : '#272048', x + 21 + k * 3, y + 2, 1, 4);
      for (let k = 0; k < 3; k++) { const n = Math.sin(t * (3 + k) + i * 7 + r * 3.1 + k * 5); R(g, v > 0 ? PAL.red : n > 0.2 ? (n > 0.92 || hot > 0.6 && k === 1 ? PAL.coral : PAL.mint) : '#1f5a5c', x + 8 + k * 4, y + 3, 2, 2); }
    }
    R(g, v > 0 ? PAL.red : '#58527f', x + 8, 119, 28, 26); R(g, '#0d0618', x + 10, 121, 24, 24); // hatch
    if (v > 0) { R(g, '#fff', x + 17, 131, 3, 3); R(g, '#fff', x + 23, 131, 3, 3); }
  }
  // floor
  R(g, chai ? '#8a5a36' : '#4c3a68', 0, 148, W, 17); R(g, chai ? '#a87046' : '#66508a', 0, 148, W, 1);
  for (let i = 0; i < 9; i++) R(g, chai ? '#744829' : '#3e2e58', i * 28 + 8, 149, 1, 16);
}
function prod(g, t, S) {
  const u = S.up, hurt = S.hurt > 0, x = PROD + (hurt ? Math.round(Math.sin(t * 70) * 2) : 0), y = 72;
  R(g, PAL.ink, x, y, 45, 82); R(g, hurt ? '#fff' : PAL.red, x + 1, y + 1, 43, 80); R(g, hurt ? '#fff' : PAL.wine, x + 1, y + 72, 43, 9); R(g, '#ff7d86', x + 1, y + 1, 43, 2);
  text(g, 'PROD', x + 23, y + 7, { font: 'big', align: 'center', color: hurt ? PAL.red : PAL.cream });
  R(g, PAL.ink, x + 5, y + 19, 35, 27); const f = u > 65 ? PAL.mint : u > 35 ? PAL.gold : PAL.coral; R(g, '#0c2f38', x + 6, y + 20, 33, 25);
  if (hurt || S.dead) { for (const a of [12, 27]) for (let i = 0; i < 5; i++) { R(g, f, x + a + i, y + 25 + i, 1, 1); R(g, f, x + a + 4 - i, y + 25 + i, 1, 1); } }
  else { const bl = t % 3 < 0.12; for (const a of [13, 28]) R(g, f, x + a, y + (bl ? 28 : 25), 4, bl ? 1 : 5); }
  if (u > 65 && !hurt) { R(g, f, x + 17, y + 36, 11, 2); R(g, f, x + 15, y + 34, 2, 2); R(g, f, x + 28, y + 34, 2, 2); }
  else if (u > 35 && !hurt) R(g, f, x + 16, y + 36, 13, 2);
  else { R(g, f, x + 17, y + 35, 11, 2); R(g, f, x + 15, y + 37, 2, 2); R(g, f, x + 28, y + 37, 2, 2); }
  R(g, PAL.ink, x + 5, y + 51, 35, 7); R(g, f, x + 6, y + 52, Math.max(1, 33 * u / 100), 5);
  for (let i = 0; i < 4; i++) R(g, PAL.wine, x + 8 + i * 8, y + 63, 5, 5);
}

function start(api) {
  let S, st = 'title', t = 0, stT = 0, mT = 0, step = 0, seenTalk = -1, stopped = false;
  const parts = [], pops = [], stains = [];
  const fresh = () => ({ T: 0, up: 100, sq: 0, combo: 0, comboT: 0, x: 96, face: 1, walk: false, swing: -1, hitDone: null, buf: 0, bugs: [], next: 0.7, warn: [0, 0, 0, 0], queue: [], seen: {}, chai: 0, cup: 1, slow: 1, stop: 0, hurt: 0, heat: 0, chat: -1, chatT: 0, log: 'Keep the bugs away from PROD', logC: PAL.cream, logT: 3, prog: 0, pi: 0, pt: 0, mash: 0, tier: null, vx: 0, land: 0 });
  S = fresh();
  const go = s => { st = s; stT = 0; };
  function burst(x, y, n, cs, sp = 90, o = {}) { for (let i = 0; i < n && parts.length < 240; i++) { const a = rnd(0, 6.28), v = rnd(0.3, 1) * sp; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * (o.up ?? 0.6), l: rnd(0.35, 0.8), c: pick(cs), s: pick(o.s || [1, 2, 3]), gr: o.gr ?? 320 }); } }
  function pop(str, x, y, c = PAL.cream) { if (pops.length > 3) pops.shift(); let top = y; for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; if (Math.abs(p.x - x) < 90 && p.y > top - 13 && p.x < 178) { p.y = top - 13; top = p.y; } } const w = str.length * 3.5 + 3; pops.push({ str, x: clamp(x, w, 190 - w), y, l: 0.9, c }); }
  function log(str, c, d = 3.4) { S.log = str; S.logC = c; S.logT = d; }

  /* --- bugs --- */
  function send(k, v) { const i = v ?? (Math.random() < 0.7 ? pick([0, 1, 2]) : 3); S.warn[i] = 0.55; S.queue.push({ k, i, w: 0.55 }); }
  function born(k, i) {
    const mk = (x, n = 0) => ({ k, x, y: -22, vy: -70, n, st: 'pop', d: 0, sq: 0, size: 0, a: rnd(0, 9), v: rnd(0.92, 1.1), hid: 0, mate: null, foot: 0 });
    const x = VENTS[i]; let a = mk(x);
    if (k === 'race') { const b = mk(Math.min(x + 18, 172), 1); a.x = Math.max(16, x - 16); a.v = b.v = 1; a.mate = b; b.mate = a; S.bugs.push(b); }
    S.bugs.push(a); burst(x, 136, 6, [PAL.grey, '#58527f'], 40);
    audio.tone(k === 'leak' ? 160 : 300, 0.12, { type: 'triangle', slide: k === 'leak' ? 240 : 620, gain: 0.1 });
    const L = KIND[k].log, n = S.seen[k] || 0;
    if (!n || S.logT < 1) log(L[n % L.length], KIND[k].c, n ? 2.6 : 4.2);
    S.seen[k] = n + 1; return a;
  }
  function squash(b, quiet) {
    const K = KIND[b.k]; b.st = 'dead'; S.sq++; S.combo++; S.comboT = 1.6;
    const y = FLOOR - 8 - b.size * 7, n = 16 + Math.round(b.size * 26);
    burst(b.x, y, n, [K.c, K.c, K.d, '#fff'], 110 + b.size * 60);
    for (let i = 0; i < 5; i++) stains.push({ x: b.x + rnd(-12, 12), y: FLOOR + rnd(-3, 4), w: rnd(3, 9), c: K.d, l: 5 });
    if (stains.length > 50) stains.splice(0, stains.length - 50);
    if (!quiet) pop(S.combo > 2 ? pick(K.pop) + ' x' + S.combo : pick(K.pop), b.x, 102 - b.size * 4, K.c);
    S.stop = 0.055 + b.size * 0.06;
    const s = [0, 3, 5, 7, 10, 12, 15, 17][Math.min(7, S.combo - 1)];
    audio.noise(0.1, { freq: 500, gain: 0.4 }); audio.tone(midi(64 + s), 0.14, { slide: midi(76 + s), gain: 0.1 }); audio.tone(120, 0.12, { type: 'sine', slide: 45, gain: 0.35 });
    if (b.size > 0.5) { api.shake(0.35); audio.noise(0.3, { freq: 900, gain: 0.3, type: 'lowpass' }); }
  }
  function whack(b) {
    if (b.k === 'race' && b.mate && b.mate.st !== 'dead' && b.mate.st !== 'gone') {
      if (b.mate.st === 'daze') { const m = b.mate; squash(m, true); squash(b); api.shake(0.25); }
      else { b.st = 'daze'; b.d = 1.9; b.sq = 1; S.stop = 0.04; burst(b.x, FLOOR - 8, 8, [PAL.gold, '#fff'], 70); pop('now the other!', b.x, 102, PAL.gold); audio.tone(midi(71), 0.09); audio.tone(midi(78), 0.12, { delay: 0.08 }); audio.noise(0.06, { freq: 700, gain: 0.3 }); }
    } else squash(b);
  }
  function bite(b) {
    b.st = 'gone'; const dm = KIND[b.k].dmg + b.size * 9; S.up = Math.max(1, S.up - dm); S.hurt = 0.35; S.combo = 0; S.stop = 0.05;
    burst(PROD, FLOOR - 16, 18, [PAL.red, PAL.gold, PAL.coral, '#fff'], 120); api.shake(0.45); api.flash();
    pops.push({ str: '-' + Math.round(dm) + '%', x: 178, y: 116, l: 1, c: '#ff8a8a' });
    audio.tone(220, 0.3, { type: 'sawtooth', slide: 70, gain: 0.16 }); audio.noise(0.25, { freq: 300, gain: 0.4 });
    if (S.logT < 2) log(pick(['PROD: ow', 'PROD: that was load-bearing', 'PROD: I felt that', 'PROD: users have noticed']), '#ff8a8a', 2);
  }
  const reachable = b => b.st === 'walk' || b.st === 'pop' && b.y > -14;

  function music(dt) { // original bass-and-hats loop, faster as the clock runs down
    const k = S.T / PLAY, bpm = lerp(104, 164, k) * (S.chai > 0 ? 0.5 : 1); mT += dt * bpm / 15;
    while (mT >= 1) {
      mT--; const i = step++ % 32, root = [40, 40, 43, 38][Math.floor(step / 32) % 4];
      const n = [0, , , 0, , 7, , 0, 10, , 0, , 12, , 5, ][i % 16];
      if (n !== undefined) audio.pluck(midi(root + n), { dur: 0.22, gain: 0.26, drive: k > 0.5 ? 0.6 : 0 });
      if (i % 4 === 0) audio.tone(95, 0.09, { type: 'sine', slide: 42, gain: 0.26 });
      if (i % 4 === 2 || k > 0.4 && i % 2) audio.noise(0.03, { freq: 7000, gain: 0.05, type: 'highpass' });
      if (i % 8 === 4) audio.noise(0.09, { freq: 1700, gain: 0.11 });
      if (k > 0.65 && i % 8 < 1) audio.tone(midi(root + 36), 0.18, { gain: 0.035, slide: midi(root + 37) });
    }
  }

  function play(dt, input) {
    if (input.hit.a) S.buf = 0.16; else S.buf -= dt;
    if (input.hit.b) {
      if (S.cup >= 1) { S.chai = 3.6; S.cup = 0; pop('chai.', S.x, 100, PAL.gold); burst(S.x, FLOOR - 34, 14, [PAL.cream, PAL.gold], 40, { gr: -40, s: [1, 2] }); audio.tone(520, 0.5, { type: 'sine', slide: 130, gain: 0.2 }); audio.noise(0.4, { freq: 3000, gain: 0.08 }); }
      else if (S.chai <= 0) { audio.tone(110, 0.08, { gain: 0.08 }); if (S.logT < 1.5) log('Chai: still brewing', PAL.gold, 1.2); }
    }
    if (S.stop > 0) { S.stop -= dt; return; }
    S.chai = Math.max(0, S.chai - dt); if (S.chai <= 0) S.cup = Math.min(1, S.cup + dt / 11);
    S.slow = S.chai > 0 ? 0.3 : 1; const w = dt * S.slow, pd = S.chai > 0 ? dt * 0.85 : dt;
    const sec0 = Math.floor(S.T / PLAY * 120); S.T += w; S.heat = S.T / PLAY; const sec = Math.floor(S.T / PLAY * 120);
    if (sec !== sec0 && sec >= 96 && sec % 2 === 0) audio.tone(sec % 4 ? 1500 : 1200, 0.03, { gain: 0.07 });
    music(dt);
    if (S.chai > 0 && Math.random() < dt * 14) parts.push({ x: S.x + rnd(-8, 8), y: FLOOR - 40, vx: rnd(-5, 5), vy: -22, l: 0.7, c: pick([PAL.cream, PAL.gold]), s: 1, gr: 0 });
    // player
    const dir = (input.down.right ? 1 : 0) - (input.down.left ? 1 : 0); S.walk = !!dir;
    S.vx = lerp(S.vx, dir * (S.swing >= 0 ? 85 : 138), Math.min(1, pd * 16)); S.x = clamp(S.x + S.vx * pd, MINX, MAXX);
    if (dir && S.swing < 0) S.face = dir;
    if (S.buf > 0 && S.swing < 0) {
      S.buf = 0; S.swing = 0; S.hitDone = false; S.combo = S.comboT > 0 ? S.combo : 0;
      let best = null; for (const b of S.bugs) if (reachable(b)) { const d = Math.abs(b.x - S.x); if (d < 44 && (!best || d < Math.abs(best.x - S.x))) best = b; }
      if (best && Math.abs(best.x - S.x) > 3) { S.face = Math.sign(best.x - S.x); if (Math.abs(best.x - S.x) > 24) S.x = clamp(S.x + S.face * 7, MINX, MAXX); }
      audio.noise(0.09, { freq: 1500, gain: 0.12 });
    }
    if (S.swing >= 0) {
      S.swing += pd;
      if (S.swing > 0.06 && !S.hitDone) {
        const got = S.bugs.filter(b => { const d = (b.x - S.x) * S.face; return reachable(b) && d > -13 && d < 33 + b.size * 6; }).sort((a, b) => Math.abs(a.x - S.x) - Math.abs(b.x - S.x));
        if (got.length) { S.hitDone = true; let raced = false; for (const b of got) { if (b.st === 'dead' || b.st === 'daze') continue; if (b.k === 'race') { if (raced) continue; raced = true; } whack(b); } }
        else if (S.swing > 0.15) { S.hitDone = true; burst(S.x + S.face * 20, FLOOR, 4, ['#8d78b0'], 35); audio.tone(90, 0.06, { type: 'sine', gain: 0.2 }); }
      }
      if (S.swing > 0.25) S.swing = -1;
    }
    S.comboT -= w;
    // spawning
    for (let i = 0; i < 4; i++) S.warn[i] = Math.max(0, S.warn[i] - w);
    for (const q of S.queue) { q.w -= w; if (q.w <= 0) born(q.k, q.i); } S.queue = S.queue.filter(q => q.w > 0);
    S.next -= w; const alive = S.bugs.length + S.queue.length;
    if (S.next <= 0 && S.T < PLAY - 2 && alive < 9) {
      const T = S.T, h = S.heat; S.next = lerp(2.2, 0.85, h) * rnd(0.85, 1.15);
      if (T > 8 && !S.i1) { S.i1 = 1; send('heisen', 1); S.next = 3; } else if (T > 16 && !S.i2) { S.i2 = 1; send('race', 1); S.next = 3.2; } else if (T > 24 && !S.i3) { S.i3 = 1; send('leak', 1); S.next = 2.6; }
      else { const r = Math.random(); send(T > 24 && r < 0.17 && !S.bugs.some(b => b.k === 'leak') ? 'leak' : T > 16 && r < 0.34 ? 'race' : T > 8 && r < 0.55 ? 'heisen' : 'bug'); }
    }
    // manager
    const c = CHAT[S.chat + 1]; if (c && S.T >= c[0]) { S.chat++; S.chatT = 3.4; for (let i = 0; i < c[2]; i++) send('bug', i); audio.tone(880, 0.07, { type: 'sine', gain: 0.14 }); audio.tone(1175, 0.1, { type: 'sine', gain: 0.14, delay: 0.08 }); }
    // bugs
    for (const b of S.bugs) {
      b.a += w; b.sq = Math.max(0, b.sq - w * 5);
      if (b.st === 'pop') { b.vy += 420 * w; b.y += b.vy * w; if (b.y >= 0) { b.y = 0; b.st = 'walk'; b.sq = 1; } continue; }
      if (b.st === 'daze') { b.d -= w; if (b.d <= 0) { b.st = 'walk'; b.sq = 1; pop('retrying', b.x, 102, PAL.mint); audio.tone(300, 0.1, { slide: 500, gain: 0.07 }); } continue; }
      const near = Math.abs(b.x - S.x) < 36; b.hid = b.k === 'heisen' && near ? 1 : 0;
      if (b.k === 'leak') b.size = Math.min(1.5, b.size + w * 0.16);
      if (b.mate && b.mate.st === 'daze') { b.x += w * 5; continue; } // waits, confused: keeps the pair hittable
      b.x += KIND[b.k].sp * b.v * lerp(1, 1.7, S.heat) * (b.hid ? 0.45 : 1) * w;
      if (b.x > PROD - 4 - b.size * 6) bite(b);
    }
    S.bugs = S.bugs.filter(b => b.st !== 'dead' && b.st !== 'gone');
    if (S.T >= PLAY) { S.T = PLAY; go('freeze'); S.chai = 0; S.queue = []; S.warn = [0, 0, 0, 0]; S.chatT = 0; S.swing = -1; S.walk = false; S.heat = 0; api.flash(); log('6:00 pm. Nobody touch anything.', PAL.sky, 9); audio.tone(1400, 0.6, { type: 'sine', slide: 500, gain: 0.2 }); audio.noise(0.5, { freq: 6000, gain: 0.12, type: 'highpass' }); }
  }

  function finish() {
    S.tier = TIERS.find(q => S.up >= q.min); go('outcome'); const i = TIERS.indexOf(S.tier); S.dead = i === 3; log(S.tier.say, S.tier.c, 99);
    api.flash(); api.shake(i === 3 ? 0.9 : 0.4);
    if (i < 2) { [52, 59, 64, 68, 71].forEach((n, k) => audio.pluck(midi(n - i), { delay: k * 0.05, dur: 1.8, drive: i ? 0 : 0.7 })); burst(PROD + 20, 90, 60, [PAL.gold, PAL.mint, PAL.pink, PAL.sky, PAL.coral], 190, { gr: 130, up: 0.9 }); [76, 80, 83].forEach((n, k) => audio.tone(midi(n), 0.16, { delay: 0.3 + k * 0.1 })); }
    else { [55, 54, 53, 47].forEach((n, k) => audio.tone(midi(n), 0.3, { delay: k * 0.24, type: 'sawtooth', gain: 0.1 })); audio.noise(0.7, { freq: 220, gain: 0.5, type: 'lowpass' }); burst(PROD + 20, 90, 50, [PAL.red, PAL.gold, PAL.grey, PAL.coral], 170); }
    const best = save.get('ship', 0); S.newBest = S.up > best; S.best = Math.max(best, S.up); save.set('ship', S.best);
    let k; do k = Math.floor(Math.random() * S.tier.talk.length); while (k === seenTalk); seenTalk = k; S.talk = S.tier.talk[k];
  }

  function update(dt, input) {
    if (stopped) return; t += dt; stT += dt;
    const pd = dt * (st === 'play' ? S.slow : 1);
    for (const p of parts) { p.l -= pd; p.vy += p.gr * pd; p.x += p.vx * pd; p.y += p.vy * pd; if (p.y > FLOOR + 5 && p.gr > 0) { p.y = FLOOR + 5; p.vy *= -0.35; p.vx *= 0.5; } }
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].l <= 0) parts.splice(i, 1);
    for (const p of pops) { p.l -= dt; p.y -= dt * 14; } while (pops[0] && pops[0].l <= 0) pops.shift();
    for (const s of stains) s.l -= pd; while (stains[0] && stains[0].l <= 0) stains.shift();
    S.hurt = Math.max(0, S.hurt - dt); S.logT -= dt; S.chatT -= dt;
    if (st === 'title') { if ((input.hit.a || input.hit.start)) { S = fresh(); parts.length = pops.length = stains.length = 0; step = 0; go('play'); audio.pluck(midi(40), { drive: 1 }); audio.pluck(midi(47), { drive: 1, delay: 0.06 }); audio.tone(660, 0.12); } }
    else if (st === 'play') play(dt, input);
    else if (st === 'freeze') {
      if (stT > 0.8 && S.bugs.length && stT > 0.8 + (S.ice || 0) * 0.13) { S.ice = (S.ice || 0) + 1; const b = S.bugs.shift(); burst(b.x, FLOOR - 9, 16, ['#fff', PAL.sky, '#a9e4ff'], 90); audio.tone(1800 + S.ice * 120, 0.1, { type: 'triangle', slide: 900 }); audio.noise(0.08, { freq: 5000, gain: 0.15 }); }
      if (stT > 1.9 && !S.bugs.length) { go('ready'); S.beat = 0; log('Your finger. The button. Friday.', PAL.gold, 99); }
    } else if (st === 'ready') {
      const d = 168 - S.x; S.walk = Math.abs(d) > 2; if (S.walk) { S.face = Math.sign(d); S.x += clamp(d, -130 * dt, 130 * dt); } else S.face = 1;
      S.beat -= dt; if (S.beat <= 0) { S.beat = 0.9; audio.tone(70, 0.12, { type: 'sine', slide: 45, gain: 0.4 }); audio.tone(62, 0.12, { type: 'sine', slide: 40, gain: 0.3, delay: 0.17 }); }
      if (input.hit.a && stT > 0.35) { go('deploy'); S.x = 168; S.face = 1; S.walk = false; S.prog = S.pi = S.pt = S.from = 0; log('No going back now', PAL.coral, 99); api.shake(0.5); api.flash(); audio.noise(0.15, { freq: 200, gain: 0.6, type: 'lowpass' }); audio.tone(180, 0.2, { slide: 60, gain: 0.2 }); }
    } else if (st === 'deploy') {
      const q = STEPS[S.pi]; S.pt += dt; const k = Math.min(1, S.pt / q[0]), was = Math.floor(S.prog / 3); S.prog = lerp(S.from, q[1], k);
      if (Math.floor(S.prog / 3) !== was) audio.tone(280 + S.prog * 7, 0.05, { gain: 0.07 });
      S.beat -= dt; if (S.pi === 6 && S.beat <= 0) { S.beat = 0.42; audio.tone(75, 0.1, { type: 'sine', slide: 42, gain: 0.4 }); audio.tone(988, 0.04, { gain: 0.03 }); }
      if (input.hit.a && stT > 0.3) { S.mash = 1.1; audio.tone(140, 0.05, { gain: 0.08 }); } S.mash -= dt;
      if (k >= 1) { S.from = q[1]; S.pt = 0; S.pi++; if (S.pi === 3) audio.tone(400, 0.4, { slide: 200, gain: 0.1 }); if (S.pi >= STEPS.length) finish(); }
    } else if (st === 'outcome') {
      const i = TIERS.indexOf(S.tier);
      if (i === 0 && Math.random() < dt * 30) parts.push({ x: rnd(0, W), y: 14, vx: rnd(-15, 15), vy: rnd(20, 50), l: 1.8, c: pick([PAL.gold, PAL.mint, PAL.pink, PAL.sky]), s: 2, gr: 30 });
      if (i > 1 && Math.random() < dt * 26) parts.push({ x: PROD + rnd(4, 40), y: 74, vx: rnd(-10, 10), vy: rnd(-50, -25), l: rnd(0.5, 1), c: pick(i === 3 ? [PAL.red, PAL.gold, PAL.coral, PAL.grey] : [PAL.grey, '#58527f']), s: pick([2, 3, 4]), gr: -20 });
      if (stT > 2.7 || stT > 0.9 && input.hit.a) { go('result'); parts.length = 0; }
    } else if (st === 'result' && (input.hit.a || input.hit.start) && stT > 0.5) { S = fresh(); parts.length = pops.length = stains.length = 0; step = 0; go('play'); audio.tone(660, 0.12); }
  }

  /* --- drawing --- */
  function hero(g) {
    const f = S.face, flip = f < 0; let pose = S.walk ? 'walk' : 'idle', mood = S.hurt > 0 ? 'shock' : S.chai > 0 ? 'smug' : S.heat > 0.7 ? 'angry' : 'happy', hands = [[-9, -13], [10, -16]], lap = [14, -15, 'carry'];
    if (S.swing >= 0) { const s = S.swing; mood = 'angry'; if (s < 0.05) { hands = [[-3, -40], [6, -42]]; lap = [2, -49, 'carry']; } else if (s < 0.09) { hands = [[8, -34], [14, -32]]; lap = [21, -35, 'carry']; } else { hands = [[9, -11], [14, -9]]; lap = [22, -5, 'flat']; } }
    if (st === 'freeze') { pose = 'idle'; mood = 'shock'; }
    if (st === 'ready' && !S.walk) { hands = [[-9, -13], [16, -26]]; mood = 'strain'; lap = null; }
    if (st === 'deploy') { hands = S.pi === 6 ? [[-8, -36], [8, -36]] : [[-4, -17], [5, -17]]; mood = S.pi === 6 || S.pi === 3 ? 'shock' : 'strain'; lap = null; }
    if (st === 'outcome') { pose = S.tier.pose; mood = S.tier.mood; hands = undefined; lap = null; }
    const jump = st === 'outcome' && S.tier.pose === 'cheer' ? Math.abs(Math.round(Math.sin(stT * 9) * 7)) : 0, x = Math.round(S.x);
    R(g, 'rgba(15,6,24,.5)', x - 10, FLOOR - 1, 20, 2);
    if (S.swing > 0.05 && S.swing < 0.16) for (let i = 0; i < 9; i++) { const a = -1.5 + i * 0.17; R(g, i > 5 ? '#fff' : PAL.cream, x + f * (8 + Math.cos(a) * 24), FLOOR - 18 + Math.sin(a) * 30, 3, 3); }
    drawSwapnil(g, x, FLOOR - jump, { pose, t, mood, hands, flip });
    if (lap) laptop(g, x + f * lap[0], FLOOR + lap[1], lap[2]);
    if (st === 'deploy' && S.pi > 1) for (let i = 0; i < 2; i++) { const k = (t * 1.6 + i / 2) % 1; R(g, PAL.sky, x + (i ? 12 : -13), FLOOR - 36 + k * 14, 2, 3); }
  }
  function hud(g) {
    R(g, PAL.ink, 0, 0, W, 16);
    const s = Math.min(120, Math.floor(S.T / PLAY * 120)), str = (s < 60 ? '5:58:' : s < 120 ? '5:59:' : '6:00:') + String(s % 60).padStart(2, '0'), late = s >= 96;
    text(g, str, 5, 4, { font: 'big', color: late && s % 2 ? PAL.coral : PAL.gold });
    text(g, 'uptime', 72, 0, { color: '#c9b8d8' }); text(g, S.up.toFixed(0) + '%', 118, 4, { font: 'big', color: S.up > 65 ? PAL.mint : S.up > 35 ? PAL.gold : '#ff8a8a' });
    disc(g, PAL.coral, 161, 9, 5, 3); R(g, '#fff', 162, 6, 2, 3); R(g, PAL.ink, 163, 7, 1, 1); text(g, S.sq, 170, 4, { font: 'big' });
    text(g, 'B', 203, 4, { font: 'big', color: S.cup >= 1 ? PAL.gold : PAL.grey }); drawCup(g, 216, 5, S.chai > 0 ? S.chai / 3.6 * 0.99 : S.cup, t);
  }
  function ticker(g, str, c) { R(g, PAL.ink, 0, 165, W, 15); text(g, str, W / 2, 164, { align: 'center', color: c }); }
  function effects(g) {
    for (const p of parts) { const s = p.l < 0.15 ? 1 : p.s; R(g, p.c, p.x, p.y, s, s); }
    for (const p of pops) for (const [a, b, c] of [[-1, 0, PAL.ink], [1, 0, PAL.ink], [0, -1, PAL.ink], [0, 1, PAL.ink], [0, 0, p.c]]) text(g, p.str, Math.round(p.x) + a, Math.round(p.y) + b, { align: 'center', color: c });
  }
  function panel(g, title, c) { R(g, PAL.ink, 12, 42, 170, 66); R(g, c, 14, 44, 166, 62); R(g, '#1a0d2b', 16, 46, 162, 58); text(g, title, 97, 52, { font: 'big', align: 'center', color: c }); }
  function draw(g) {
    if (st === 'title') {
      room(g, t, {});
      R(g, '#1a0d2b', 0, 0, W, 105); R(g, PAL.red, 0, 105, W, 2);
      const j = Math.round(Math.sin(t * 2.5)); text(g, 'SHIP IT', W / 2, 7 + j, { font: 'big', scale: 3, align: 'center', color: PAL.gold, shadow: PAL.wine }); text(g, 'FRIDAY', W / 2, 32 + j, { font: 'big', scale: 3, align: 'center', color: PAL.coral, shadow: PAL.wine });
      text(g, 'Swapnil, lead backend engineer.', W / 2, 59, { align: 'center' }); text(g, 'On call. Friday, 5:58 pm.', W / 2, 73, { align: 'center', color: PAL.mint });
      text(g, 'A whack bugs   B drink chai', W / 2, 88, { align: 'center', color: '#c9b8d8' });
      ['bug', 'heisen', 'race', 'leak'].forEach((k, i) => { const x = [22, 58, 150, 186][i]; drawBug(g, { k, n: 0, size: k === 'leak' ? 0.45 + Math.sin(t * 2) * 0.12 : 0, sq: 0 }, x + (i < 3 ? Math.sin(t * 1.3 + i) * 4 : 0), FLOOR, t + i); });
      drawSwapnil(g, 106, FLOOR, { pose: 'type', t, mood: Math.sin(t) > 0.6 ? 'smug' : 'happy', hands: [[-6, -15], [6, -15]] }); laptop(g, 106, FLOOR - 14, 'carry');
      R(g, PAL.ink, 209, 128, 27, 29); disc(g, PAL.wine, 222, 143, 11, 9); disc(g, PAL.red, 222, 141 + (t % 1.4 < 0.15 ? 2 : 0), 10, 8);
      R(g, PAL.ink, 0, 165, W, 15); if (t % 1 < 0.7) text(g, 'A to start', W / 2, 168, { font: 'big', align: 'center', color: PAL.gold });
      return;
    }
    if (st === 'result') return result(g);
    room(g, t, S);
    for (const s of stains) if (s.l > 1 || (s.l * 8 & 1)) R(g, s.c, s.x, s.y, s.w, 1);
    prod(g, t, S);
    // the wire between a racing pair
    for (const b of S.bugs) if (b.k === 'race' && b.n === 0 && b.mate.st !== 'gone' && b.mate.st !== 'dead') { const m = b.mate, a = Math.min(b.x, m.x), z = Math.max(b.x, m.x), hot = b.st === 'daze' || m.st === 'daze'; for (let x = a; x < z; x += 4) R(g, hot ? (Math.sin(t * 30) > 0 ? '#fff' : PAL.gold) : PAL.mint, x, FLOOR - 21 - Math.sin((x - a) / (z - a) * 3.14) * 6, 2, 2); }
    hero(g);
    for (const b of S.bugs) {
      const o = { ice: st === 'freeze', dazed: b.st === 'daze', ghost: b.hid && st === 'play' }; drawBug(g, b, b.x, FLOOR + 3 + b.y, b.a, o);
      if (o.dazed) { const w = Math.round(16 * b.d / 1.9); R(g, PAL.ink, b.x - 9, FLOOR - 25, 18, 4); R(g, PAL.gold, b.x - 8, FLOOR - 24, w, 2); }
      if (b.k === 'leak' && Math.sin(b.a * 7) > 0.4) R(g, PAL.sky, b.x - 10 - b.size * 7, FLOOR + 2, 4, 1);
    }
    effects(g); hud(g);
    if (S.chai > 0) { R(g, PAL.gold, 0, 16, W * S.chai / 3.6, 2); }
    if (S.chatT > 0 && S.chat >= 0) { // chat toast lives on the wall, above the action
      const k = Math.min(1, (3.4 - S.chatT) * 7, S.chatT * 7), y = Math.round(lerp(-8, 19, k)), m = CHAT[S.chat][1];
      g.save(); g.beginPath(); g.rect(0, 18, W, 26); g.clip(); R(g, PAL.ink, 2, y - 1, 236, 24); R(g, PAL.cream, 3, y, 234, 22); drawManager(g, 4, y + 1, S.chatT > 1.6 && Math.sin(t * 20) > 0); text(g, 'Manager:', 28, y + 3, { color: PAL.teal }); text(g, m, 84, y + 3, { color: PAL.ink }); g.restore();
    }
    ticker(g, S.logT > 0 ? S.log : 'A whack   B chai', S.logT > 0 ? S.logC : '#a894bd');
    if (st === 'freeze') { R(g, PAL.ink, 0, 62, W, 34); R(g, PAL.sky, 0, 64, W, 30); text(g, 'CODE FREEZE', W / 2, 71, { font: 'big', scale: 2, align: 'center', color: PAL.ink }); }
    if (st === 'ready') {
      panel(g, 'DEPLOY ON A FRIDAY?', PAL.gold); const p = stT % 0.9 < 0.14 ? 1 : 0;
      R(g, PAL.wine, 47 - p, 72, 100 + p * 2, 26); R(g, PAL.red, 47 - p, 68 - p, 100 + p * 2, 25); R(g, '#ff7d86', 47 - p, 68 - p, 100 + p * 2, 2); text(g, 'A: SHIP IT', 97, 77 - p, { font: 'big', align: 'center' });
    }
    if (st === 'deploy') {
      const stall = S.pi === 6, c = S.pi === 3 ? PAL.coral : stall && t % 0.4 < 0.2 ? '#fff' : PAL.gold; panel(g, 'DEPLOYING ' + Math.floor(S.prog) + '%', c);
      R(g, PAL.cream, 25, 67, 144, 14); R(g, PAL.ink, 26, 68, 142, 12); for (let i = 0; i < Math.floor(S.prog / 100 * 23.3); i++) R(g, c, 28 + i * 6, 70, 5, 8);
      text(g, S.mash > 0 ? 'harder does not help' : STEPS[S.pi][2] + (stall ? '.'.repeat(1 + Math.floor(S.pt * 2.4) % 3) : ''), 97, 84, { align: 'center' });
    }
    if (st === 'outcome') { R(g, PAL.ink, 0, 58, W, 38); R(g, S.tier.c, 0, 60, W, 34); text(g, S.tier.title, W / 2, 69, { font: 'big', scale: 2, align: 'center', color: PAL.ink }); }
  }
  function result(g) {
    const q = S.tier, k = Math.min(1, stT / 0.5); R(g, '#24143a', 0, 0, W, H); R(g, '#2d1a47', 0, 32, W, 88); R(g, '#4c3a68', 0, 109, W, 11);
    R(g, PAL.ink, 0, 0, W, 32); text(g, q.title, W / 2, 9, { font: 'big', scale: 2, align: 'center', color: q.c });
    R(g, PAL.ink, 8, 38, 142, 78); R(g, '#1a0d2b', 9, 39, 140, 76); R(g, q.c, 9, 39, 2, 76);
    text(g, 'uptime', 17, 39, { color: '#c9b8d8' }); text(g, (S.up * k).toFixed(1) + '%', 17, 56, { font: 'big', scale: 2, color: q.c });
    text(g, 'bugs squashed', 17, 76, { color: '#c9b8d8' }); text(g, Math.round(S.sq * k), 114, 80, { font: 'big' });
    text(g, S.newBest ? 'new best uptime!' : 'best uptime ' + S.best.toFixed(1) + '%', 17, 95, { color: PAL.gold });
    const i = TIERS.indexOf(q); const jump = i ? 0 : Math.abs(Math.round(Math.sin(t * 6) * 5));
    drawSwapnil(g, 184, 114 - jump, { pose: q.pose, mood: q.mood, t }); if (i > 1) drawBug(g, { k: 'bug', size: 0, sq: 0, n: 0 }, 220, 116, t); else drawCup(g, 214, 104, 1, t);
    wrap(S.talk, 226).slice(0, 2).forEach((l, n) => text(g, l, W / 2, 123 + n * 14, { align: 'center' }));
    R(g, PAL.ink, 0, 160, W, 20); if (t % 1 < 0.7) text(g, 'A: again', W / 2, 166, { font: 'big', align: 'center', color: PAL.gold });
  }
  return { update, draw, stop() { stopped = true; },
    get state() { return st; }, get S() { return S; }, born, jump(T) { S.T = T; } }; // last line: test hooks
}

export default {
  id: 'ship', title: 'Ship it Friday', color: '#1f8a8c',
  label(g, w, h) {
    R(g, PAL.deep, 0, 0, w, h); for (let i = 0; i < 5; i++) { R(g, '#0a3a46', i * 50, 0, 44, h); for (let r = 0; r < 8; r++) for (let k = 0; k < 3; k++) R(g, (i * 3 + r * 5 + k) % 4 ? PAL.teal : PAL.gold, i * 50 + 6 + k * 9, 100 + r * 11, 5, 4); }
    R(g, PAL.ink, 0, 0, w, 92); R(g, PAL.red, 0, 92, w, 5);
    text(g, 'SHIP IT', w / 2 + 2, 12, { font: 'big', scale: 4, align: 'center', color: PAL.gold }); text(g, 'FRIDAY', w / 2 + 2, 52, { font: 'big', scale: 4, align: 'center', color: PAL.coral });
    R(g, PAL.plum, 0, 184, w, h - 184);
    g.save(); g.imageSmoothingEnabled = false; g.scale(2, 2);
    drawSwapnil(g, 34, 95, { pose: 'cheer', mood: 'angry', hands: [[4, -40], [12, -38]], t: 1 }); laptop(g, 50, 60, 'carry');
    drawBug(g, { k: 'bug', size: 0, sq: 0, n: 0 }, 68, 96, 1); disc(g, PAL.ink, 98, 87, 17, 9); disc(g, PAL.wine, 98, 86, 16, 8); disc(g, PAL.red, 98, 80, 14, 8); R(g, '#ff8a8a', 90, 75, 9, 2);
    g.restore();
  },
  start,
};
