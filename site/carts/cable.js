// Cable snake: a guitar cable eats plectrums, plays a tune, and looks for its amp.
import { W, H, PAL, text, wrap, bubble, drawSwapnil, audio, midi, save } from '../os.js';

const C = 12, COLS = 17, ROWS = 13, OY = 24, FW = COLS * C, FH = ROWS * C;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const CABLE = ['#a8303f', '#f0604d', '#ffa27c'], HOT = [PAL.coral, PAL.gold, PAL.cream], DEAD = ['#4b3d52', '#6d5d75', '#8d8397'];
const PICKS = [PAL.gold, PAL.mint, PAL.pink, PAL.sky];
// Original tune in E minor, one note per plectrum, over a four-bar loop.
const TUNE = [64, 67, 71, 69, 74, 71, 67, 69, 71, 76, 74, 71, 69, 67, 62, 64, 67, 69, 71, 74, 76, 79, 76, 74, 71, 74, 69, 71, 67, 62, 66, 64];
const ROOTS = [40, 43, 45, 36], BASS = [0, -1, -1, 0, -1, -1, 12, -1, 0, -1, 7, -1, -1, 12, 7, -1];
const BAND = [[4, 'DRUM', PAL.coral, 'drums are in!'], [9, 'BASS', PAL.mint, 'bass. finally.'], [14, 'LOOP', PAL.gold, 'loop pedal: on.']];
const CRASH = ['tangled. classic.', 'and the cable wins again.', 'this is why wireless exists.', 'who coiled this? oh. me.'];
const JOKES = ['Nobody trips over a wireless solo.', 'I tie better knots in my sleep. And my hair.', 'Batman has a rope for this. I have a knot.', 'It was neatly coiled when I left it. Honest.', 'Five minutes of guitar, one hour of untangling.', 'Turning it off and on again. The cable, not me.'];
const NICE = ['ooh. nice note.', "so that's where.", 'missed that one.', "we're jamming.", 'hair: headbanging.'];
const LOUD = ['LOUDER!', 'sorry, neighbours.', 'my ears! again!', 'this goes to 11.'];

const rnd = n => Math.floor(Math.random() * n), pickOf = a => a[rnd(a.length)];
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
/** Chunky round dot, r 1..n, centred on x,y (diameter 2r+1). */
function dot(g, c, x, y, r) {
  g.fillStyle = c; x = Math.round(x); y = Math.round(y);
  if (r < 2) return g.fillRect(x - r, y - r, 2 * r + 1, 2 * r + 1);
  if (r > 6) { for (let i = -r; i <= r; i++) { const w = Math.floor(Math.sqrt(r * r + r * 0.8 - i * i)); g.fillRect(x - w, y + i, 2 * w + 1, 1); } return; }
  const k = r > 3 ? 2 : 1;
  g.fillRect(x - r, y - r + k, 2 * r + 1, 2 * (r - k) + 1); g.fillRect(x - r + k, y - r, 2 * (r - k) + 1, 2 * r + 1);
  if (k > 1) g.fillRect(x - r + 1, y - r + 1, 2 * r - 1, 2 * r - 1);
}

/* ---------- the cable ---------- */
// A cell is {x,y,a,b}: a = direction it was entered in, b = direction it was left in. u runs 0..1 from edge to edge; corners are quarter arcs.
function along(c, u) {
  const cx = c.x * C + 6, cy = c.y * C + 6, a = c.a, b = c.b || a;
  if (a[0] === b[0] && a[1] === b[1]) return [cx + a[0] * (u - 0.5) * C, cy + a[1] * (u - 0.5) * C];
  const s = Math.sin(u * Math.PI / 2) * 6, k = 6 - Math.cos(u * Math.PI / 2) * 6;
  return [cx - a[0] * 6 + b[0] * k + a[0] * s, cy - a[1] * 6 + b[1] * k + a[1] * s];
}
/** cells[0] is the cell being entered; p 0..1 is how far the plug is from cells[1]'s centre to cells[0]'s. */
function drawCable(g, cells, ghost, p, o = {}) {
  const pts = [], fat = o.heavy ? 1 : 0, col = o.col || CABLE, n = cells.length;
  const run = (c, i, u0, u1) => { for (let k = 0; k < 6; k++) { const u = (k + 0.5) / 6; if (u >= u0 && u <= u1) { const q = along(c, u); q.push(k % 3, i - u); pts.push(q); } } };
  if (ghost && p < 0.5) run(ghost, n, p + 0.5, 1);
  for (let i = n - 1; i >= 0; i--) {
    const u0 = i === n - 1 ? (ghost ? Math.max(0, p - 0.5) : 0.4) : 0;
    run(cells[i], i, u0, i === 0 ? p - 0.5 : i === 1 ? p + 0.5 : 1);
  }
  const bulge = d => (o.bulges || []).some(b => Math.abs(b - d) < 0.7) ? 2 : 0;
  for (const q of pts) dot(g, o.shadow || '#1c0c26', q[0] + 1, q[1] + 3, 4 + fat);
  for (const q of pts) dot(g, PAL.ink, q[0], q[1], 4 + fat + bulge(q[3]));
  for (const q of pts) dot(g, col[q[2]], q[0], q[1], 3 + fat + bulge(q[3]) - (q[2] ? 0 : 1));
  if (pts.length) { dot(g, PAL.ink, pts[0][0], pts[0][1], 4 + fat); dot(g, PAL.gold, pts[0][0], pts[0][1], 2 + fat); }
}
/** Jack plug: ang in radians, look = point its eyes follow, mood dead|happy. */
function drawPlug(g, x, y, ang, o = {}) {
  const c = Math.cos(ang), s = Math.sin(ang), f = o.heavy ? 1 : 0, sq = o.squash || 0;
  const at = (d, e = 0) => [x + c * d - s * e, y + s * d + c * e];
  const seg = (col, a, b, r) => { for (let d = a; d <= b; d++) { const q = at(d); dot(g, col, q[0], q[1], r); } };
  const L = 9 - sq * 5;
  seg(PAL.ink, -6, 1, 6 + f); seg(PAL.ink, 2, L, 3);
  seg('#c97f22', -6, 1, 5 + f); seg(PAL.gold, -5, 0, 4 + f);
  seg(PAL.grey, 2, L, 2); seg(PAL.cream, 2, L, 1); seg(PAL.ink, L - 3, L - 3, 1);
  for (const e of [-3, 3]) {
    const q = at(-1, e).map(Math.round);
    if (o.dead) { R(g, PAL.ink, q[0] - 1, q[1] - 1, 1, 1); R(g, PAL.ink, q[0] + 1, q[1] - 1, 1, 1); R(g, PAL.ink, q[0], q[1], 1, 1); R(g, PAL.ink, q[0] - 1, q[1] + 1, 1, 1); R(g, PAL.ink, q[0] + 1, q[1] + 1, 1, 1); continue; }
    dot(g, '#fff', q[0], q[1], 2);
    const lx = o.look ? o.look[0] - q[0] : c, ly = o.look ? o.look[1] - q[1] : s, m = Math.hypot(lx, ly) || 1;
    R(g, PAL.ink, q[0] + Math.round(lx / m), q[1] + Math.round(ly / m), 2, 2);
  }
}

/* ---------- things on the floor ---------- */
const PW = [5, 9, 9, 9, 9, 7, 7, 5, 3, 1];
function drawPick(g, x, y, col, big = 0) {
  PW.forEach((w, i) => R(g, PAL.ink, x - (w >> 1) - 1 - big, y - 5 + i, w + 2 + 2 * big, 2)); R(g, PAL.ink, x - 2 - big, y - 6, 5 + 2 * big, 1);
  PW.forEach((w, i) => R(g, col, x - (w >> 1) - big, y - 5 + i, w + 2 * big, 1));
  R(g, '#fff', x - 3, y - 4, 2, 3); R(g, '#fff', x - 2, y - 5, 2, 1);
}
function drawChai(g, x, y, t) {
  R(g, PAL.ink, x - 5, y - 4, 11, 11); R(g, '#f4e3c8', x - 4, y - 4, 9, 10); R(g, '#c97a3a', x - 3, y - 2, 7, 7); R(g, '#e59a54', x - 3, y - 2, 7, 2); R(g, '#fff', x - 3, y - 3, 1, 7); R(g, PAL.ink, x - 5, y + 5, 1, 2); R(g, PAL.ink, x + 5, y + 5, 1, 2);
  for (const i of [0, 1]) R(g, PAL.cream, x - 2 + i * 4 + Math.round(Math.sin(t * 5 + i * 2)), y - 7 - (Math.floor(t * 6 + i) % 3), 1, 2);
}
function drawBell(g, x, y) {
  R(g, PAL.ink, x - 7, y - 5, 5, 11); R(g, PAL.ink, x + 3, y - 5, 5, 11); R(g, PAL.ink, x - 3, y - 2, 7, 5);
  R(g, PAL.sky, x - 6, y - 4, 3, 9); R(g, PAL.sky, x + 4, y - 4, 3, 9); R(g, PAL.cream, x - 3, y - 1, 7, 2); R(g, '#fff', x - 6, y - 4, 1, 4); R(g, '#fff', x + 4, y - 4, 1, 4);
}
function drawAmp(g, x, y, t, hit = 0) { // top-left of a 24×24 box
  const j = hit ? Math.round(Math.sin(t * 90) * 2) : 0; x += j; y += hit ? -j : 0;
  R(g, '#1c0c26', x + 1, y + 3, 24, 23); R(g, PAL.ink, x - 1, y - 1, 26, 26); R(g, hit ? PAL.cream : PAL.teal, x, y, 24, 24); R(g, hit ? '#fff' : PAL.mint, x, y, 24, 1);
  R(g, PAL.ink, x + 8, y - 3, 8, 2); R(g, PAL.gold, x + 2, y + 2, 20, 5);
  for (let i = 0; i < 3; i++) R(g, PAL.ink, x + 4 + i * 4, y + 3, 2, 2);
  const on = Math.floor(t * 5) & 1; R(g, on ? PAL.red : PAL.wine, x + 18, y + 3, 3, 3);
  R(g, PAL.ink, x + 2, y + 9, 20, 13);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) R(g, hit ? PAL.gold : '#5d5168', x + 3 + c * 2 + (r & 1), y + 10 + r * 2, 1, 1);
  dot(g, on || hit ? PAL.gold : '#c97f22', x + 12, y + 15, 4); dot(g, PAL.ink, x + 12, y + 15, 2);
}
function floor(g, y0, w, h) {
  R(g, '#371b43', 0, y0, w, h);
  for (let r = 0; r * C < h; r++) { if (r & 1) R(g, '#3c1f49', 0, y0 + r * C, w, C); R(g, '#2d1538', 0, y0 + r * C + 11, w, 1); R(g, '#2d1538', (r * 67) % w, y0 + r * C, 1, C); R(g, '#2d1538', (r * 67 + 113) % w, y0 + r * C, 1, C); }
}
function mess(g, y0) { // flat, dim clutter: never mistakable for a pickup
  R(g, '#23365a', 48, y0 + 36, 108, 84); R(g, '#34507a', 51, y0 + 39, 102, 78); R(g, '#23365a', 54, y0 + 42, 96, 72);
  for (let i = 0; i < 9; i++) { R(g, '#2c4569', 58 + i * 10, y0 + 46, 5, 3); R(g, '#2c4569', 58 + i * 10, y0 + 107, 5, 3); }
  for (let i = 0; i < 21; i++) { R(g, '#34507a', 46, y0 + 37 + i * 4, 2, 2); R(g, '#34507a', 156, y0 + 37 + i * 4, 2, 2); }
  R(g, '#56406a', 14, y0 + 14, 18, 23); for (let i = 0; i < 5; i++) R(g, '#45315a', 17, y0 + 18 + i * 4, 12 - (i % 3) * 3, 1);
  R(g, '#56406a', 170, y0 + 120, 22, 17); for (let i = 0; i < 3; i++) R(g, '#45315a', 173, y0 + 124 + i * 4, 16, 1); R(g, '#45315a', 177, y0 + 122, 2, 4); R(g, '#45315a', 183, y0 + 126, 2, 4);
  R(g, '#4b2d5e', 176, y0 + 18, 7, 13); R(g, '#4b2d5e', 176, y0 + 27, 14, 6); R(g, '#5e3d72', 176, y0 + 18, 7, 3); // the sock
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; R(g, '#51304a', 24 + Math.cos(a) * 8, y0 + 130 + Math.sin(a) * 8, 2, 2); } // chai ring
}
/** Swapnil sitting on a flight case; seat is the y of its top. */
function sit(g, x, seat, o) {
  g.save(); g.beginPath(); g.rect(0, 0, W, seat); g.clip(); drawSwapnil(g, x, seat + 9, o); g.restore();
  R(g, PAL.ink, x - 15, seat - 1, 30, 40); R(g, '#5b4a66', x - 14, seat, 28, 40); R(g, '#77658a', x - 14, seat, 28, 2); R(g, PAL.grey, x - 14, seat, 3, 3); R(g, PAL.grey, x + 11, seat, 3, 3);
  const k = o.kick ? 1 : 0;
  R(g, '#2f4a78', x - 7, seat - 2, 6, 5); R(g, '#20345a', x + 1, seat - 2, 6, 5); R(g, '#2f4a78', x - 6 - k, seat + 3, 4, 10); R(g, '#20345a', x + 2 + k, seat + 3, 4, 10);
  R(g, PAL.cream, x - 8 - k, seat + 13, 6, 3); R(g, PAL.cream, x + 2 + k, seat + 13, 6, 3);
}

/* ---------- title-screen cable: laps the screen edge ---------- */
const LAP = []; { let x = 0, y = 0; for (const [d, n] of [['right', 19], ['down', 14], ['left', 19], ['up', 14]]) for (let i = 0; i < n; i++) { LAP.push([x, y, DIRS[d]]); x += DIRS[d][0]; y += DIRS[d][1]; } }
function lapCable(g, t) {
  const s = t * 8, n = Math.floor(s), p = s - n, N = LAP.length, cells = [];
  for (let i = 0; i <= 30; i++) { const k = (n - i + 40 * N) % N, c = LAP[k]; cells.push({ x: c[0], y: c[1], a: LAP[(k + N - 1) % N][2], b: i ? c[2] : null }); }
  drawCable(g, cells.slice(0, 30), cells[30], p); const h = cells[0], q = cells[1];
  drawPlug(g, (q.x + (h.x - q.x) * p) * C + 6, (q.y + (h.y - q.y) * p) * C + 6, Math.atan2(h.a[1], h.a[0]));
}

function start(api) {
  let S; const best = () => save.get('cable.best', 0);
  let mode = 'title', T = 0, modeT = 0, crashes = rnd(4), joke = rnd(JOKES.length), beat = 0, step = 0, kick = 0;

  /* ----- helpers ----- */
  const taken = (x, y, pad) => S.cells.some(c => c.x === x && c.y === y) || S.items.some(i => x >= i.x && x < i.x + i.w && y >= i.y && y < i.y + i.w)
    || Math.abs(x - S.cells[0].x) + Math.abs(y - S.cells[0].y) < (pad || 3);
  function drop(kind, w = 1) {
    for (let tries = 0; tries < 300; tries++) {
      const x = rnd(COLS - w + 1), y = rnd(ROWS - w + 1); let ok = true;
      for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) if (taken(x + i, y + j, w > 1 ? 5 : 3)) ok = false;
      if (ok) { S.items.push({ kind, x, y, w, t: 0, col: PICKS[S.eaten % 4] }); return true; }
    }
  }
  const say = (s, t = 1.8) => { S.line = s; S.lineT = t; };
  function burst(x, y, n, cols, v = 60) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, k = v * (0.4 + Math.random()); S.fx.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, t: 0.3 + Math.random() * 0.4, c: pickOf(cols), s: 1 + rnd(3) }); } if (S.fx.length > 260) S.fx.splice(0, S.fx.length - 260); }
  const pop = (x, y, s, c) => S.pops.push({ x: Math.max(16, Math.min(FW - 18, x)), y: Math.max(OY + 10, y), s, c, t: 0.9 });
  const headXY = () => { const h = S.cells[0]; return [(h.x - h.a[0] * (1 - S.p)) * C + 6, (h.y - h.a[1] * (1 - S.p)) * C + 6]; };
  function begin() {
    mode = 'play'; modeT = 0; beat = 0; step = 0; joke++;
    S = { cells: [], ghost: null, p: 0, dir: DIRS.right, want: null, q: [], ang: 0, stuck: 0, grow: 0, eaten: 0, amps: 0, toAmp: 5, score: 0, shown: 0, items: [], fx: [], pops: [], bulges: [], loop: [], note: null,
      boost: 0, cool: 0, chai: 0, heavy: 0, extra: 7, nextExtra: rnd(2), stop: 0, plug: null, mood: 'happy', pose: 'idle', poseT: 0, line: '', lineT: 0, white: 0, best: best(), time: 0 };
    for (let i = 0; i < 6; i++) S.cells.push({ x: 6 - i, y: 6, a: DIRS.right, b: i ? DIRS.right : null });
    S.items.push({ kind: 'pick', x: 11, y: 6, w: 1, t: 0, col: PAL.gold }); say('eat the picks.', 2.5);
    audio.pluck(midi(52), { drive: 0.5, gain: 0.25 }); audio.pluck(midi(59), { drive: 0.5, gain: 0.25, delay: 0.08 });
  }
  const react = (pose, mood, t) => { S.pose = pose; S.mood = mood; S.poseT = t; };

  /* ----- eating ----- */
  function eat(it) {
    const x = it.x * C + it.w * 6, y = OY + it.y * C + it.w * 6; S.items.splice(S.items.indexOf(it), 1);
    if (it.kind === 'pick') {
      const pts = (10 + (S.boost > 0 ? 5 : 0)) * (S.heavy > 0 ? 2 : 1);
      S.note = TUNE[S.eaten % TUNE.length]; S.loop.push(S.note); if (S.loop.length > 8) S.loop.shift();
      S.eaten++; S.score += pts; S.grow += S.heavy > 0 ? 3 : 2; S.bulges.push(0); burst(x, y, 9, [it.col, PAL.cream]); pop(x, y - 8, '+' + pts, it.col);
      S.fx.push({ x, y, vx: 0, vy: -34, t: 0.9, c: it.col, s: 0, note: 1 }); audio.noise(0.03, { freq: 3200, gain: 0.14 });
      const b = BAND.find(b => b[0] === S.eaten);
      if (b) { say(b[3], 2.2); react('cheer', 'happy', 1); api.flash(); } else if (S.eaten % 4 === 0) { say(pickOf(NICE)); react('point', 'smug', 0.7); } else if (S.poseT <= 0) react('rack', 'happy', 0.3);
      drop('pick');
      if (--S.toAmp <= 0 && !S.items.some(i => i.kind === 'amp') && (drop('amp', 2))) { say('an amp! plug in!', 2.5); react('point', 'shock', 1); audio.tone(196, 0.5, { type: 'sawtooth', gain: 0.05, slide: 392 }); }
    } else if (it.kind === 'chai') {
      S.chai = 5; say('chai break.', 2.2); react('rack', 'sleep', 1.4); burst(x, y, 12, ['#c97a3a', PAL.cream], 35); pop(x, y - 8, 'slow', PAL.cream);
      [76, 71, 67].forEach((n, i) => audio.tone(midi(n), 0.3, { type: 'sine', gain: 0.1, delay: i * 0.09 }));
    } else if (it.kind === 'bell') {
      S.heavy = 8; say('one more rep. x2!', 2.2); react('lift', 'strain', 1.6); api.shake(0.3); burst(x, y, 12, [PAL.sky, PAL.cream]); pop(x, y - 8, 'x2', PAL.sky);
      audio.noise(0.25, { freq: 120, gain: 0.5, type: 'lowpass' }); audio.tone(110, 0.25, { slide: 50, gain: 0.2 });
    } else {
      const pts = (50 + S.eaten * 2) * (S.heavy > 0 ? 2 : 1); S.amps++; S.toAmp = 5; S.stop = 0.42; S.plug = { x: it.x * C, y: OY + it.y * C, pts }; S.white = 0.1;
      const root = ROOTS[S.amps % 4] + (S.amps % 4 === 3 ? 12 : 0);
      [0, 7, 12, 19].forEach((n, i) => audio.pluck(midi(root + n), { drive: 1, gain: 0.32, dur: 2, delay: i * 0.012 })); audio.noise(0.3, { freq: 90, gain: 0.5, type: 'lowpass' }); audio.noise(0.6, { freq: 6000, gain: 0.12, type: 'highpass' });
      api.shake(0.7); api.flash(); say(pickOf(LOUD), 2.2); react('cheer', 'happy', 1.8);
    }
  }
  function plugDone() { // the burst: tail end pops off, cell by cell
    const { x, y, pts } = S.plug; S.plug = null; S.score += pts; pop(x + 12, y, '+' + pts, PAL.gold); burst(x + 12, y + 12, 46, [PAL.gold, PAL.cream, PAL.mint, PAL.coral], 130);
    const cut = Math.min(5, Math.max(0, S.cells.length - 6)); S.grow = 0;
    for (let i = 0; i < cut; i++) { const c = S.cells.pop(); burst(c.x * C + 6, OY + c.y * C + 6, 6, CABLE, 45); }
    S.ghost = null; if (cut) [0, 1, 2, 3].forEach(i => audio.tone(700 - i * 110, 0.05, { gain: 0.05, delay: i * 0.05 }));
  }
  function crash() {
    mode = 'crash'; modeT = 0; crashes++; joke++; S.crashLine = CRASH[crashes % CRASH.length]; S.boost = 0; react('shrug', 'sad', 9); api.shake(1); api.flash();
    const [x, y] = headXY(); burst(x + S.want[0] * 7, OY + y + S.want[1] * 7, 40, [PAL.gold, PAL.cream, PAL.sky], 110); S.white = 0.08;
    audio.noise(0.35, { freq: 500, gain: 0.5 }); audio.tone(330, 0.9, { type: 'sawtooth', gain: 0.12, slide: 40 }); audio.tone(1900, 0.7, { type: 'sine', gain: 0.03, slide: 2600, delay: 0.1 });
    [40, 46, 52].forEach(n => audio.pluck(midi(n), { drive: 1, gain: 0.25, dur: 1.4 }));
    S.newBest = S.score > S.best; if (S.newBest) save.set('cable.best', S.score);
  }

  /* ----- one step of the band: called every sixteenth ----- */
  function band() {
    const s = step % 16, bar = (step >> 4) % 4, root = ROOTS[bar], n = S.eaten; step++;
    if (s % 4 === 0) kick = 0.12;
    if (S.note) { audio.pluck(midi(S.note), { gain: 0.42, drive: S.heavy > 0 ? 0.6 : 0 }); audio.tone(midi(S.note), 0.16, { type: 'triangle', gain: 0.12 }); S.note = null; }
    if (n < 4) { if (s % 4 === 0) audio.noise(0.02, { freq: 2400, gain: 0.07 }); }
    else {
      if (s === 0 || s === 8 || (n > 13 && s === 10)) audio.tone(130, 0.12, { type: 'sine', gain: 0.38, slide: 42 });
      if (s === 4 || s === 12) audio.noise(0.11, { freq: 1700, gain: 0.17 });
      if (s % (n > 18 ? 1 : 2) === 0) audio.noise(0.025, { freq: 8000, gain: s % 4 ? 0.05 : 0.08, type: 'highpass' });
    }
    if (n >= 9 && BASS[s] >= 0) audio.tone(midi(root + BASS[s] - (root > 40 ? 12 : 0)), 0.16, { type: 'triangle', gain: 0.24 });
    if (n >= 14 && s % 2 === 0) audio.tone(midi(S.loop[(s >> 1) % S.loop.length]), 0.12, { type: 'square', gain: 0.025 });
    if (n >= 20 && s === 0) [0, 7].forEach(k => audio.pluck(midi(root + 12 + k), { drive: 0.6, gain: 0.09, dur: 1.2 }));
  }

  /* ----- movement ----- */
  const free = d => { const h = S.cells[0], x = (h.x + d[0] + COLS) % COLS, y = (h.y + d[1] + ROWS) % ROWS; return !S.cells.some((c, i) => c.x === x && c.y === y && !(i === S.cells.length - 1 && !S.grow)); };
  const opp = (a, b) => a[0] + b[0] === 0 && a[1] + b[1] === 0;
  function advance(dt) {
    const sps = Math.min(9.5, 5.8 + S.eaten * 0.09) * (S.boost > 0 ? 1.9 : 1) * (S.chai > 0 ? 0.6 : 1) * (S.heavy > 0 ? 0.9 : 1);
    S.p += dt * sps; S.sps = sps;
    if (S.p > 0.45) { const h = S.cells[0], it = S.items.find(i => h.x >= i.x && h.x < i.x + i.w && h.y >= i.y && h.y < i.y + i.w); if (it) { eat(it); if (S.stop) return; } }
    if (S.p < 1) return;
    if (S.q.length && (!S.want || S.stuck > 0)) { S.want = S.q.shift(); }
    const d = S.want || S.dir;
    if (!free(d)) { S.p = 1; S.want = d; if (!S.stuck) audio.noise(0.05, { freq: 400, gain: 0.2 }); S.stuck += dt; if (S.stuck > 0.15) crash(); return; } // a breath to steer out
    S.stuck = 0; S.want = null; S.p = Math.min(0.9, S.p - 1);
    const h = S.cells[0]; if (d !== S.dir) audio.tone(520, 0.025, { type: 'triangle', gain: 0.05 }); h.b = d; S.dir = d;
    S.cells.unshift({ x: (h.x + d[0] + COLS) % COLS, y: (h.y + d[1] + ROWS) % ROWS, a: d, b: null });
    if (S.grow > 0) { S.grow--; S.ghost = null; } else S.ghost = S.cells.pop();
    if (S.heavy > 0) audio.noise(0.05, { freq: 90, gain: 0.22, type: 'lowpass' });
  }

  function particles(dt) {
    for (const f of S.fx) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - 2.5 * dt; f.vy *= 1 - 2.5 * dt; } S.fx = S.fx.filter(f => f.t > 0);
    for (const f of S.pops) { f.t -= dt; f.y -= dt * 18; } S.pops = S.pops.filter(f => f.t > 0);
    S.white = Math.max(0, S.white - dt); S.lineT -= dt; S.poseT -= dt; if (S.poseT <= 0) { S.pose = 'idle'; S.mood = 'happy'; }
    S.shown += (S.score - S.shown) * Math.min(1, dt * 12); if (S.score - S.shown < 0.6) S.shown = S.score;
  }

  function update(dt, input) {
    T += dt; modeT += dt; kick = Math.max(0, kick - dt); const hit = input.hit;
    if (mode === 'title') { if (hit.a || hit.start) begin(); return; }
    if (mode === 'over') { if (modeT > 0.4 && (hit.a || hit.start)) begin(); return; }
    particles(dt);
    if (mode === 'crash') { if (modeT > 2 || (modeT > 0.8 && hit.a)) { mode = 'over'; modeT = 0; if (S.newBest) [64, 67, 71, 76].forEach((n, i) => audio.pluck(midi(n), { gain: 0.3, delay: i * 0.1 })); else audio.pluck(midi(40), { gain: 0.3 }); } return; }
    for (const k in DIRS) if (hit[k]) { const d = DIRS[k], last = S.q[S.q.length - 1] || (S.stuck ? S.dir : S.want) || S.dir; if (S.q.length < 2 && !opp(d, last) && (d !== last || S.stuck)) S.q.push(d); }
    beat += dt * (1 + Math.min(0.2, S.eaten * 0.006)) * (S.chai > 0 ? 0.8 : 1); if (beat > 0.139) { beat -= 0.139; band(); }
    if (S.stop > 0) { S.stop -= dt; if (S.stop <= 0) { S.stop = 0; plugDone(); } return; }
    S.time += dt;
    const was = S.chai; S.chai = Math.max(0, S.chai - dt); S.heavy = Math.max(0, S.heavy - dt); if (was && !S.chai) audio.tone(300, 0.2, { slide: 600, type: 'triangle' });
    S.boost = Math.max(0, S.boost - dt); if (!S.boost) S.cool = Math.max(0, S.cool - dt);
    if (hit.a) { if (S.cool <= 0 && S.boost <= 0) { S.boost = 0.5; S.cool = 1; audio.noise(0.3, { freq: 2600, gain: 0.18 }); audio.tone(200, 0.3, { type: 'sawtooth', slide: 700, gain: 0.07 }); if (S.lineT <= 0) say('zoom.', 0.8); } else audio.tone(120, 0.05, { gain: 0.05 }); }
    if ((S.extra -= dt) <= 0) { S.extra = 10; if (drop(S.nextExtra ? 'bell' : 'chai')) audio.tone(880, 0.08, { type: 'sine', gain: 0.08 }); S.nextExtra ^= 1; }
    S.items = S.items.filter(i => (i.t += dt) < 9 || i.kind === 'pick' || i.kind === 'amp');
    S.bulges = S.bulges.map(b => b + dt * 22).filter(b => b < S.cells.length);
    advance(dt); if (mode !== 'play') return;
    const a = Math.atan2(S.dir[1], S.dir[0]); let da = a - S.ang; while (da > Math.PI) da -= 6.2832; while (da < -Math.PI) da += 6.2832; S.ang += da * Math.min(1, dt * 30);
    if (S.boost > 0) { const [x, y] = headXY(); S.fx.push({ x: x + rnd(7) - 3, y: OY + y + rnd(7) - 3, vx: -S.dir[0] * 50, vy: -S.dir[1] * 50, t: 0.25, c: pickOf(HOT), s: 2 }); }
  }

  /* ----- drawing ----- */
  function drawPlay(g) {
    const dead = mode === 'crash', kicked = kick > 0;
    floor(g, OY, FW, FH); mess(g, OY); if (S.white > 0) R(g, '#6b4478', 0, OY, FW, FH);
    g.save(); g.beginPath(); g.rect(0, OY, FW, FH); g.clip();
    const amp = S.items.find(i => i.kind === 'amp');
    if (amp) { const y = OY + amp.y * C, x = amp.x * C, r = Math.floor(T * 3 % 1 * 6); g.fillStyle = PAL.gold; for (const [a, b, w, h] of [[-3 - r, -3 - r, 30 + 2 * r, 1], [-3 - r, 26 + r, 30 + 2 * r, 1], [-3 - r, -3 - r, 1, 30 + 2 * r], [26 + r, -3 - r, 1, 30 + 2 * r]]) g.fillRect(x + a, y + b, w, h); drawAmp(g, x, y, T); }
    if (S.plug) drawAmp(g, S.plug.x, S.plug.y, T, 1);
    let look = null;
    for (const i of S.items) {
      if (i.kind === 'amp') continue; const x = i.x * C + 6, y = OY + i.y * C + 6, up = Math.round(Math.sin(T * 5 + i.x)) - (kicked ? 1 : 0);
      if (i.t > 6.5 && i.kind !== 'pick' && Math.floor(i.t * 8) & 1) continue;
      dot(g, '#1c0c26', x + 1, y + 5, 3);
      if (i.kind === 'pick') { drawPick(g, x, y + up, i.col, i.t < 0.12 ? 2 : 0); look = [x, y]; } else if (i.kind === 'chai') drawChai(g, x, y + up, T); else drawBell(g, x, y + up);
    }
    if (amp) look = [amp.x * C + 12, OY + amp.y * C + 12];
    const o = { heavy: S.heavy > 0, bulges: S.bulges, col: dead ? (modeT < 0.5 && Math.floor(modeT * 16) & 1 ? HOT : DEAD) : S.boost > 0 || S.plug ? HOT : null };
    g.save(); g.translate(0, OY); drawCable(g, S.cells, S.ghost, S.p, o); g.restore();
    const [hx, hy] = headXY(), jx = dead && modeT < 0.4 ? rnd(3) - 1 : 0;
    for (const ox of [-FW, 0, FW]) for (const oy of [-FH, 0, FH]) if ((!ox || !oy) && hx + ox > -14 && hx + ox < FW + 14 && hy + oy > -14 && hy + oy < FH + 14)
      drawPlug(g, hx + ox + jx, OY + hy + oy, S.ang, { heavy: S.heavy > 0, look, dead, squash: dead || S.stuck ? 1 : 0 });
    for (const f of S.fx) if (f.note) { R(g, PAL.ink, f.x + 1, f.y - 9, 4, 11); R(g, PAL.ink, f.x - 3, f.y - 1, 7, 5); R(g, f.c, f.x + 2, f.y - 8, 1, 9); R(g, f.c, f.x + 3, f.y - 8, 2, 2); R(g, f.c, f.x - 2, f.y, 5, 3); } else R(g, f.c, f.x, f.y, f.s, f.s);
    for (const f of S.pops) text(g, f.s, f.x, f.y - 8, { align: 'center', color: f.c, shadow: PAL.ink });
    if (S.chai > 0 && !dead) { g.fillStyle = '#c97a3a'; g.fillRect(0, OY, FW, 2); g.fillRect(0, H - 2, FW, 2); g.fillRect(0, OY, 2, FH); g.fillRect(FW - 2, OY, 2, FH); }
    g.restore();
    // side panel: the band, the meters, the critic
    R(g, '#241230', FW, OY, W - FW, FH); R(g, PAL.ink, FW, OY, 2, FH);
    BAND.forEach(([n, name, col], i) => { const on = S.eaten >= n, y = OY + 5 + i * 16; R(g, on && !dead ? col : '#3a2347', FW + 4, y, 30, 14); text(g, name, FW + 20, y - 1, { align: 'center', color: on && !dead ? PAL.ink : '#a596ad' }); if (on && kicked && !dead) R(g, PAL.cream, FW + 4, y + 13, 30, 1); });
    const by = OY + 57; R(g, PAL.ink, FW + 4, by, 30, 6); const e = S.boost > 0 ? S.boost / 0.5 : 1 - S.cool; R(g, e >= 1 ? PAL.gold : PAL.coral, FW + 5, by + 1, Math.round(28 * Math.max(0, e)), 4);
    text(g, 'A', FW + 6, by + 6, { color: S.cool <= 0 ? PAL.gold : '#a596ad' }); text(g, 'go', FW + 17, by + 6, { color: S.cool <= 0 ? PAL.cream : '#a596ad' });
    sit(g, 222, 155, { pose: S.pose, mood: S.mood, t: T, kick: kicked && !dead, bob: kicked ? 1 : 0 });
    // top strip: score, and what he is saying
    R(g, PAL.ink, 0, 0, W, OY); R(g, PAL.gold, 0, OY - 1, W, 1);
    text(g, Math.round(S.shown), 4, 4, { font: 'big', scale: 2, color: S.heavy > 0 ? PAL.sky : PAL.gold });
    if (S.lineT > 0 && !dead) { const w = S.line.length * 7 + 10, x = W - 4 - w; R(g, PAL.cream, x + 1, 3, w - 2, 16); R(g, PAL.cream, x, 4, w, 14); R(g, PAL.cream, 224, 19, 4, 3); R(g, PAL.cream, 224, 22, 2, 2); text(g, S.line, x + 5, 3, { color: PAL.ink }); }
    else if (S.chai > 0 || S.heavy > 0) { let x = 152; for (const [v, m, c, d] of [[S.chai, 5, '#e59a54', drawChai], [S.heavy, 8, PAL.sky, drawBell]]) if (v > 0) { d(g, x, 11, T); R(g, '#3a2347', x + 10, 9, 22, 5); R(g, c, x + 10, 9, Math.ceil(22 * v / m), 5); x += 46; } }
    else text(g, 'best ' + Math.max(S.best, S.score), W - 6, 4, { align: 'right', color: '#c9b8cf' });
    if (dead && modeT > 0.35) bubble(g, S.crashLine, 216, 116, 130);
  }
  function coil(g, x, y, rx, ry, half) { // loops of cable round a person: half 0 = behind, 1 = in front
    const pts = []; for (let i = 0; i <= 26; i++) { const a = (i / 26 + (half ? 0 : 1)) * Math.PI; pts.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry, i % 3]); }
    for (const q of pts) dot(g, PAL.ink, q[0], q[1], 5); for (const q of pts) dot(g, CABLE[q[2]], q[0], q[1], q[2] ? 4 : 3);
  }
  function draw(g) {
    if (mode === 'title') {
      floor(g, 0, W, H); lapCable(g, T);
      R(g, PAL.ink, 18, 18, 204, 144); R(g, PAL.gold, 19, 19, 202, 142); R(g, '#241230', 21, 21, 198, 138);
      text(g, 'CABLE', 78, 29, { font: 'big', scale: 2, align: 'center', color: PAL.coral, shadow: PAL.wine }); text(g, 'SNAKE', 162, 29, { font: 'big', scale: 2, align: 'center', color: PAL.gold, shadow: PAL.wine });
      drawSwapnil(g, 62, 110, { pose: 'guitar', mood: 'smug', t: T }); drawAmp(g, 160, 86, T); drawPick(g, 112, 80 + Math.round(Math.sin(T * 5)), PAL.gold); drawPick(g, 130, 92 + Math.round(Math.sin(T * 5 + 2)), PAL.mint);
      text(g, 'Eat the picks. Find the amp.', 120, 114, { align: 'center' }); text(g, "Don't bite the cable.", 120, 126, { align: 'center', color: PAL.mint });
      if (T % 1 < 0.7) text(g, 'A to start', 120, 142, { align: 'center', color: PAL.gold }); return;
    }
    if (mode !== 'over') return drawPlay(g);
    floor(g, 0, W, H); R(g, PAL.ink, 0, 0, W, 34); R(g, PAL.gold, 0, 34, W, 1);
    text(g, S.newBest ? 'NEW BEST' : 'TANGLED', 120, 10, { font: 'big', scale: 2, align: 'center', color: S.newBest ? PAL.gold : PAL.coral, shadow: PAL.wine });
    R(g, '#1c0c26', 26, 146, 53, 5); R(g, '#1c0c26', 32, 144, 41, 9); coil(g, 52, 118, 27, 7, 0); coil(g, 52, 134, 30, 7, 0);
    g.save(); g.translate(52, 148); g.scale(2, 2); drawSwapnil(g, 0, 0, { pose: 'idle', mood: modeT % 4 < 2.5 ? 'sad' : 'angry', t: T, hands: [[-7, -12], [7, -12]] }); g.restore();
    coil(g, 52, 104, 25, 7, 1); coil(g, 52, 118, 27, 7, 1); coil(g, 52, 134, 30, 7, 1); drawPlug(g, 88, 128 + Math.round(Math.sin(T * 3) * 2), -0.7, { look: [60, 80] });
    const x = 108; text(g, S.score, x, 44, { font: 'big', scale: 3, color: PAL.gold, shadow: PAL.wine });
    text(g, 'best ' + Math.max(S.best, S.score), x, 70); text(g, `${S.eaten} note${S.eaten === 1 ? '' : 's'}, ${S.amps} amp${S.amps === 1 ? '' : 's'}`, x, 83, { color: PAL.mint });
    wrap(JOKES[joke % JOKES.length], 126).forEach((l, i) => text(g, l, x, 104 + i * 12));
    if (modeT > 0.4 && modeT % 1 < 0.75) text(g, 'A: again', 120, 160, { align: 'center', color: PAL.gold });
  }
  return { update, draw, stop() {}, get mode() { return mode; }, get S() { return S; }, DIRS, free, drop };
}

export default {
  id: 'cable', title: 'Cable snake', color: '#ff7a59',
  label(g, w, h) {
    R(g, PAL.deep, 0, 0, w, h); for (let i = 0; i < 10; i++) R(g, '#0f5563', 0, i * 20, w, 10);
    const P = []; const seg = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 5); for (let i = 0; i < n; i++) P.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]); };
    const arc = (cx, cy, r, a0, a1) => { const n = Math.ceil(Math.abs(a1 - a0) * r / 5); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    seg(-10, 78, 196, 78); arc(196, 99, 21, -Math.PI / 2, Math.PI / 2); seg(196, 120, 60, 120); 
    P.forEach(q => dot(g, PAL.ink, q[0], q[1] + 4, 16)); P.forEach(q => dot(g, PAL.ink, q[0], q[1], 15)); P.forEach((q, i) => dot(g, CABLE[i % 3], q[0], q[1], i % 3 ? 12 : 10));
    g.save(); g.translate(54, 120); g.scale(3, 3); drawPlug(g, 0, 0, Math.PI, { look: [-30, 0] }); g.restore();
    text(g, 'CABLE', 122, 12, { font: 'big', scale: 5, align: 'center', color: PAL.gold, shadow: PAL.ink }); 
    text(g, 'SNAKE', 122, 150, { font: 'big', scale: 5, align: 'center', color: PAL.cream, shadow: PAL.ink });
  },
  start,
};
