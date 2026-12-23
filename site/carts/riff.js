// Riff: four lanes, one clock, one original song in E minor.
import { W, H, PAL, text, bubble, drawSwapnil, audio, midi, save } from '../os.js';

const BPM = 128, B = 60 / BPM, BAR = B * 4, BARS = 22, TRAVEL = 1.7, GOOD = 0.14, PERFECT = 0.06;
const SONG_END = BARS * BAR, LX = 143, LW = 24, STRIKE = 152, SW = 141;
const HAIR = '#2b1620', HAIR2 = '#5a2e33', LANE = [PAL.coral, PAL.sky, PAL.gold, PAL.mint];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* ---------- the song ---------- */
const CH = { // bass root, pad triad
  Em: [40, [52, 55, 59]], G: [43, [55, 59, 62]], C: [36, [52, 55, 60]], D: [38, [54, 57, 62]], Am: [45, [52, 57, 60]], E: [40, [56, 59, 64]],
};
const PROG = ['Em', 'Em', 'G', 'C', 'D', 'Em', 'G', 'C', 'D', 'Am', 'Em', 'C', 'D', 'Em', 'G', 'C', 'D', 'Em', 'G', 'C', 'D', 'E'];
// Player's part, by bar: [beat, midi, lane, length in beats when it is a long note]
const PART = {
  // verse: the hook's bones, slowly
  1: [[0, 52, 0], [2, 59, 1]], 2: [[0, 62, 2], [2, 59, 1]],
  3: [[0, 64, 3], [2, 62, 2], [3, 59, 1]], 4: [[0, 57, 0, 3]],
  // the hook: asks (falls to G), then answers (climbs to F#)
  5: [[0, 59, 1], [1, 62, 2], [1.5, 64, 3], [2.5, 59, 1], [3, 62, 2]], 6: [[0, 59, 1], [1, 57, 0], [1.5, 55, 0, 2]],
  7: [[0, 60, 1], [1, 62, 2], [1.5, 64, 3], [2.5, 67, 3], [3, 64, 2]], 8: [[0, 62, 1], [1, 64, 2], [1.5, 66, 3, 2.2]],
  // the crowd sings bars 9 and 11, he answers in 10 and 12
  10: [[0, 59, 1], [0.5, 62, 2], [1, 64, 3], [2, 62, 2], [3, 59, 1]], 12: [[0, 57, 0], [0.5, 62, 1], [1, 64, 2], [1.5, 66, 3, 2]],
  // the hook again, with fills
  13: [[0, 59, 1], [1, 62, 2], [1.5, 64, 3], [2.5, 59, 1], [3, 62, 2]], 14: [[0, 59, 1], [1, 57, 0], [1.5, 55, 0], [2.5, 57, 0], [3, 59, 1], [3.5, 62, 2]],
  15: [[0, 60, 1], [1, 62, 2], [1.5, 64, 3], [2.5, 67, 3], [3, 64, 2]], 16: [[0, 62, 1], [1, 64, 2], [1.5, 66, 3, 2.2]],
  // finale: eighths, higher, then the run and one enormous chord
  17: [[0, 59, 1], [0.5, 62, 2], [1, 64, 3], [2, 67, 3], [2.5, 64, 2], [3, 62, 1]], 18: [[0, 59, 0], [0.5, 62, 1], [1, 67, 3], [2, 66, 2], [2.5, 62, 1], [3, 59, 0]],
  19: [[0, 60, 1], [0.5, 64, 2], [1, 67, 3], [2, 69, 3], [2.5, 67, 2], [3, 64, 1]], 20: [[0, 57, 0], [0.5, 59, 0], [1, 62, 1], [1.5, 64, 1], [2, 66, 2], [2.5, 67, 2], [3, 69, 3], [3.5, 71, 3]],
  21: [[0, 64, 3, 3.6]],
};
const CALL = { 9: [[0, 69], [0.5, 72], [1, 76], [2, 74]], 11: [[0, 72], [0.5, 76], [1, 79], [2, 76]] };
const chart = () => Object.entries(PART).flatMap(([bar, ns]) => ns.map(([b, m, lane, len]) => ({ t: (bar * 4 + b) * B, bar: +bar, beat: b, m, lane, len: (len || 0) * B, state: 0, bonus: 0 })));

// os.js strings ring half a sample flat; nudge the pitch so the lead sits in tune with the band
const hz = m => { const f = midi(m), p = 46000 / f; return 46000 / (p - 0.5); };
const kick = d => { audio.tone(150, 0.17, { type: 'sine', gain: 0.5, slide: 42, delay: d }); audio.noise(0.02, { freq: 2500, gain: 0.12, delay: d }); };
const snare = (d, v = 1) => { audio.noise(0.15, { freq: 1900, gain: 0.34 * v, delay: d }); audio.tone(210, 0.08, { type: 'triangle', gain: 0.16 * v, slide: 130, delay: d }); };
const hat = (d, v = 1, len = 0.04) => audio.noise(len, { freq: 7500, type: 'highpass', gain: 0.07 * v, delay: d });
const crash = d => audio.noise(1.3, { freq: 5000, type: 'highpass', gain: 0.13, delay: d });
const bass = (d, m, len) => { audio.pluck(midi(m), { dur: len, gain: 0.26, drive: 0.5, delay: d }); audio.tone(midi(m), len, { type: 'triangle', gain: 0.17, delay: d }); };
const pad = (d, notes, len, v = 1) => notes.forEach(m => audio.tone(midi(m), len, { type: 'triangle', gain: 0.034 * v, delay: d }));

function backing() {
  const ev = [], at = (bar, beat, f) => ev.push({ t: (bar * 4 + beat) * B, f });
  for (let i = 0; i < 4; i++) at(0, i, d => { audio.tone(1500, 0.04, { type: 'triangle', gain: 0.2, delay: d }); hat(d, 1.5); });
  at(0, 3.5, d => snare(d, 0.6));
  for (let b = 1; b < BARS; b++) {
    const [root, tri] = CH[PROG[b]], sec = b < 5 ? 0 : b < 9 ? 1 : b < 13 ? 2 : b < 17 ? 3 : b < 21 ? 4 : 5;
    if ([1, 5, 9, 13, 17, 19, 21].includes(b)) at(b, 0, crash);
    if (sec === 5) { // last chord
      at(b, 0, d => { kick(d); bass(d, 40, 1.9); bass(d, 28, 1.9); pad(d, tri, 2.2, 2); });
      for (const [q, v] of [[2, .5], [2.25, .55], [2.5, .65], [2.75, .7], [3, .8], [3.25, .9], [3.5, 1], [3.75, 1]]) at(b, q, d => { snare(d, v); });
      at(BARS, 0, d => { kick(d); crash(d); bass(d, 40, 0.9); pad(d, [52, ...tri, 68], 0.9, 2); });
      continue;
    }
    const kicks = [[0, 2], [0, 1.5, 2], [0, 1.5, 2.5], [0, 1.5, 2, 3.5], [0, 1, 2, 3]][sec];
    kicks.forEach(q => at(b, q, kick));
    if (sec === 2) { [1, 3].forEach(q => at(b, q, d => { audio.noise(0.09, { freq: 1300, gain: 0.26, delay: d }); audio.noise(0.09, { freq: 1500, gain: 0.2, delay: d + 0.014 }); })); }
    else if (b === 20) for (let q = 0; q < 4; q += q < 2 ? 0.5 : 0.25) at(b, q, d => snare(d, 0.35 + q * 0.17));
    else [1, 3].forEach(q => at(b, q, d => snare(d)));
    if ([4, 8, 12, 16].includes(b)) [3.5, 3.75].forEach(q => at(b, q, d => snare(d, 0.7)));
    for (let q = 0; q < 4; q += sec ? 0.5 : 1) at(b, q, d => hat(d, q % 1 ? 0.6 : 1, sec === 4 && q % 1 ? 0.1 : 0.04));
    const line = sec === 0 ? [[0, 0, 1.6], [2, 0, 1.6]] : sec === 2 ? [[0, 0, 1.2], [1.5, 0, .8], [2.5, 7, .5], [3, 0, .8]]
      : [0, .5, 1, 1.5, 2, 2.5, 3, 3.5].map(q => [q, sec === 4 && q % 1 ? 12 : q === 3.5 ? 7 : 0, .42]);
    line.forEach(([q, up, len]) => at(b, q, d => bass(d, root + up, len * B)));
    (sec === 1 || sec === 3 ? [0, 1.5, 3] : [0, 2]).forEach(q => at(b, q, d => pad(d, tri, (sec === 1 || sec === 3 ? 1.2 : 1.9) * B, 1 + sec * 0.2)));
    (CALL[b] || []).forEach(([q, m]) => at(b, q, d => { // the crowd, singing
      const len = q === 2 ? 1.7 * B : q === 1 ? 0.9 * B : 0.5 * B;
      audio.tone(midi(m), len, { type: 'triangle', gain: 0.17, delay: d }); audio.tone(midi(m) * 1.006, len, { type: 'sawtooth', gain: 0.022, delay: d }); audio.tone(midi(m - 12) * 0.996, len, { type: 'triangle', gain: 0.1, delay: d });
    }));
  }
  return ev.sort((a, b) => a.t - b.t);
}
function playNote(n) {
  const dur = n.len ? n.len + 0.35 : 0.75;
  audio.pluck(hz(n.m), { dur, gain: 0.5, drive: 0.8 });
  if (n.bar >= 13) audio.pluck(hz(n.m + 12), { dur: dur * 0.8, gain: 0.13, drive: 0.6 });
  if (n.len || n.beat === 0) { const r = CH[PROG[n.bar]][0]; audio.pluck(midi(r), { dur, gain: 0.2, drive: 0.9 }); audio.pluck(midi(r + 7), { dur, gain: 0.16, drive: 0.9 }); }
  if (n.bar === 21) [52, 59, 68, 71].forEach((m, i) => audio.pluck(hz(m), { dur, gain: 0.2, drive: 0.7, delay: i * 0.012 }));
}
const strum = (notes, v = 0.24) => notes.forEach((m, i) => audio.pluck(hz(m), { dur: 1.5, gain: v, drive: 0.7, delay: i * 0.014 }));
const clunk = (v = 1) => { audio.noise(0.05, { freq: 480, gain: 0.3 * v }); audio.pluck(82, { dur: 0.06, gain: 0.2 * v, drive: 0.5 }); };
const roar = (v, d = 1.2) => { audio.noise(d, { freq: 950, gain: 0.09 * v }); audio.noise(d * 0.8, { freq: 1900, gain: 0.05 * v, delay: 0.06 }); };

/* ---------- drawing ---------- */
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function disc(g, c, cx, cy, r, skip = 0) {
  g.fillStyle = c; cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
  for (let y = -r; y <= r; y++) { if (skip && y > 0 && ((y + 40) % skip) === 0) continue; const w = Math.floor(Math.sqrt(r * r - y * y)); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); }
}
function glyph(g, lane, x, y, c) { // centred on x,y
  g.fillStyle = c;
  if (lane === 3) { text(g, 'A', x - 3, y - 4, { font: 'big', color: c }); return; }
  for (let i = 0; i < 4; i++) {
    if (lane === 0) g.fillRect(x - 3 + i, y - i, 1, i * 2 + 1);
    if (lane === 2) g.fillRect(x + 3 - i, y - i, 1, i * 2 + 1);
    if (lane === 1 && i < 3) { g.fillRect(x - i - 1, y - 4 + i, i * 2 + 3, 1); g.fillRect(x - i - 1, y + 4 - i, i * 2 + 3, 1); }
  }
  if (lane === 0) g.fillRect(x + 1, y - 1, 3, 3);
  if (lane === 2) g.fillRect(x - 3, y - 1, 3, 3);
}
/** Swapnil with an electric guitar and hair that has opinions. bang 0..1, phase = position in the beat. */
function hero(g, x, y, sc, o = {}) {
  const { t = 0, bang = 0, phase = 0, strumT = 0, fret = 9, mood = 'happy', wild = 0 } = o;
  const down = Math.max(0, Math.cos(phase * Math.PI * 2)), bob = bang > 0.05 ? Math.round(down * 3 * bang) : (Math.sin(t * 3) > 0.3 ? 1 : 0);
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(sc, sc);
  const sy = strumT > 0 ? Math.round(Math.sin(strumT * 26) * 3) : 0;
  const fh = [-6 - fret, -14 - Math.round(fret * 0.3) + bob], sh = [4, -13 + bob + sy];
  drawSwapnil(g, 0, 0, { pose: 'guitar', t, mood, bob, hands: [fh, sh] });
  // electric body over the acoustic one
  const b = -13 + bob;
  const rows = [[-8, -4, 8, 11], [-8, -2, 6, 13], [-7, 14], [-6, 14], [-4, 14], [-4, 14], [-5, 14], [-7, 14], [-8, 14], [-8, -2, 3, 13], [-7, -4, 5, 11]]; // two horns, a waist, a big round end
  rows.forEach((q, i) => { for (let k = 0; k < q.length; k += 2) R(g, PAL.wine, q[k] - 1, b - 7 + i, q[k + 1] - q[k] + 2, 2); });
  rows.forEach((q, i) => { for (let k = 0; k < q.length; k += 2) R(g, i === 0 ? PAL.coral : PAL.red, q[k], b - 6 + i, q[k + 1] - q[k], 1); });
  R(g, PAL.mint, -3, b - 1, 9, 4); R(g, PAL.cream, -2, b - 2, 2, 5); R(g, PAL.cream, 3, b - 2, 2, 5); R(g, PAL.grey, 8, b - 1, 1, 3);
  for (let i = 0; i < 6; i++) R(g, i & 1 ? '#7a6672' : '#4d3d4c', 5 + (i > 1 && i < 5 ? 1 : 0), -20 + bob + i, 4, 2);
  R(g, PAL.skin, sh[0] - 1, sh[1] - 2, 5, 4);
  // flying hair
  if (bang > 0.12) {
    const up = Math.max(0, Math.cos(phase * Math.PI * 2 - 0.7)), n = Math.round(5 + wild * 4), hy = -32 + bob;
    for (let s = -1; s <= 1; s += 2) for (let j = 0; j < 4; j++) for (let k = 0; k < n; k++) {
      const lift = bang * (up * 2.1 - 0.1) * (1 - j * 0.16), px = s * (7 + k * (0.9 + 0.9 * bang)) + Math.sin(t * 13 + j * 2 + k * 0.7) * k * 0.14, py = hy + j * 2 - 3 + k * (1.4 - lift * 1.5) + k * k * 0.05;
      const w = k > n - 3 ? 1 : 2; R(g, (j + k) % 5 === 0 ? HAIR2 : HAIR, px - 1, py, w + 1, w + 1);
    }
  }
  g.restore();
}
function beam(g, x0, y0, x1, y1, w, c, dens) { // dithered light cone
  g.fillStyle = c;
  for (let y = y0; y < y1; y += dens) { const k = (y - y0) / (y1 - y0), hw = 2 + w * k, cx = x0 + (x1 - x0) * k; g.fillRect(Math.round(cx - hw), y, Math.round(hw * 2), 1); }
}
function goat(g, x, y, jump) {
  y -= jump;
  R(g, PAL.ink, x - 6, y - 1, 13, 16); R(g, PAL.ink, x - 5, y - 6, 3, 6); R(g, PAL.ink, x + 3, y - 6, 3, 6);
  R(g, PAL.gold, x - 4, y - 5, 1, 5); R(g, PAL.gold, x + 4, y - 5, 1, 5);
  R(g, PAL.cream, x - 4, y, 9, 14); R(g, PAL.pink, x - 7, y + 2, 3, 2); R(g, PAL.pink, x + 5, y + 2, 3, 2);
  R(g, PAL.ink, x - 3, y + 3, 2, 2); R(g, PAL.ink, x + 2, y + 3, 2, 2); R(g, PAL.pink, x - 1, y + 8, 3, 2);
}

const TALK = {
  S: ['Fine. You can hold my guitar. For a minute.', 'My neighbours just called. They want an encore.', 'I taught you that. Tell everyone I taught you that.'],
  A: ['So close to perfect. Like all my weekend projects.', 'The crowd loved it. The goat had notes.', 'My hair did most of that, but well played.'],
  B: ['Solid. We ship it and fix it in production.', 'Good energy. Some of it was even in time.', 'I have heard worse. I was the one playing.'],
  C: ['It works on my machine. Try again.', 'Jazz. We will tell them it was jazz.', 'Half the notes. All of the confidence.'],
  D: ['The goat stayed. The goat has no taste.', 'Bold choice, performing the silence.', 'We call that one a sound check.'],
};
const RNAME = { S: 'FACE MELTED', A: 'ENCORE!', B: 'GOOD GIG', C: 'GARAGE BAND', D: 'SOUND CHECK' };
const NOODLE = [[52, 59, 64], [55, 62, 67], [48, 55, 64], [50, 57, 66]]; // left up down right

function start(api) {
  let mode = 'title', t = 0, T = 0, evs = [], ei = 0, notes = [], score = 0, shown = 0, streak = 0, top = 0, hype = 0, perfect = 0, good = 0, miss = 0;
  let strumT = 0, fret = 9, shock = 0, pops = [], parts = [], rings = [0, 0, 0, 0], judge = null, active = null, wPrev = 0, wv = 0, bendT = 0, best = save.get('riff', 0), newBest = false, result = null, jumpT = 0, plays = 0, lastBeat = -1, noodles = 0;
  const crowd = Array.from({ length: 19 }, (_, i) => ({ x: [70, 100, 44, 124, 84, 56, 112, 32, 134, 6][i % 10] + (i > 9 ? [7, -8][i & 1] : 0) + (i > 19 ? 5 : 0), row: i % 3, in: 0, c: [PAL.teal, '#a8433f', '#8a3a7c', '#2f6f96', PAL.brown][i % 5], ph: (i * 0.37) % 1, phone: i % 4 === 1 }));
  const mult = () => 1 + Math.min(3, Math.floor(streak / 8));
  const burst = (x, y, c, n, v = 70) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (0.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 25, c, life: 0.3 + Math.random() * 0.4 }); } };
  const laneX = l => LX + l * LW + 12;

  function begin() {
    mode = 'play'; T = 0; evs = backing(); ei = 0; notes = chart(); score = shown = streak = top = hype = perfect = good = miss = 0; pops = []; parts = []; active = null; judge = null; jumpT = 0; newBest = false; lastBeat = -1; plays++;
    crowd.forEach(c => { c.in = 0; }); roar(0.6, 0.8); api.flash();
  }
  function drop(word) {
    if (streak >= 8) { audio.noise(0.5, { freq: 420, gain: 0.1 }); }
    streak = 0; hype = Math.max(0, hype - 0.13); judge = { s: word, c: PAL.pink, t: 0.5 }; shock = 0.35;
  }
  function press(lane) {
    rings[lane] = 0.12;
    const n = notes.find(n => !n.state && n.lane === lane && Math.abs(n.t - T) <= GOOD);
    if (!n) {
      if (notes.some(n => !n.state && n.t - T < 0.5)) { clunk(); drop('clunk'); }
      else { strum(NOODLE[lane], 0.1); strumT = 0.25; }
      return;
    }
    const p = Math.abs(n.t - T) <= PERFECT; n.state = p ? 2 : 1; p ? perfect++ : good++;
    playNote(n);
    const m0 = mult(); streak++; top = Math.max(top, streak); const m = mult(); score += (p ? 100 : 60) * m;
    hype = clamp(hype + 0.045); strumT = 0.25; fret = [13, 10, 7, 4][lane]; shock = 0;
    judge = { s: p ? 'PERFECT' : 'good', c: p ? PAL.gold : PAL.mint, t: 0.4 }; rings[lane] = 0.22;
    burst(laneX(lane), STRIKE, LANE[lane], p ? 9 : 5);
    if (m > m0) { pops.push({ s: 'x' + m + '!', t: 1 }); roar(0.6 + m * 0.3); api.flash(); api.shake(0.12 * m); }
    if (n.len) { active = n; bendT = 0; }
    if (n.bar === 21) { jumpT = 0.7; api.shake(1); api.flash(); roar(2, 2.4); for (let i = 0; i < 5; i++) burst(18 + i * 26, 60 + (i & 1) * 20, [PAL.gold, PAL.coral, PAL.mint, PAL.pink, PAL.sky][i], 12, 110); }
  }
  function finish() {
    const n = notes.length, acc = (perfect + good * 0.8) / n, rank = acc >= 0.93 ? 'S' : acc >= 0.8 ? 'A' : acc >= 0.6 ? 'B' : acc >= 0.35 ? 'C' : 'D';
    score = Math.round(score); newBest = score > best; if (newBest) { best = score; save.set('riff', best); }
    const L = TALK[rank]; result = { rank, acc, line: L[(plays + score) % L.length], hit: perfect + good, n }; mode = 'result'; t = 0;
    if (rank === 'D') [52, 51, 50, 49].forEach((m, i) => audio.pluck(midi(m), { dur: i === 3 ? 1.2 : 0.3, gain: 0.3, delay: i * 0.26 })); else { roar(1.5, 1.8); strum([52, 59, 64, 68, 71]); }
  }

  const game = {
    auto: false, // test hook: true, or an offset in seconds (0.1 = always 100 ms late)
    get stats() { return { mode, T: +T.toFixed(2), perfect, good, miss, total: notes.length, score: Math.round(score), streak, top, hype: +hype.toFixed(2), result }; },
    update(dt, input) {
      t += dt; strumT = Math.max(0, strumT - dt); shock = Math.max(0, shock - dt); wv = input.whammy || 0;
      for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt; } parts = parts.filter(p => p.life > 0);
      pops = pops.filter(p => (p.t -= dt) > 0); rings = rings.map(r => Math.max(0, r - dt)); if (judge && (judge.t -= dt) <= 0) judge = null; jumpT = Math.max(0, jumpT - dt);
      const hits = [input.hit.left, input.hit.up || input.hit.down, input.hit.right, input.hit.a];
      if (mode === 'title') {
        if (input.hit.a || input.hit.start) return begin();
        ['left', 'up', 'down', 'right'].forEach((k, i) => { if (input.hit[k]) { strum(NOODLE[i]); strumT = 0.3; fret = [13, 8, 11, 5][i]; noodles++; burst(82, 118, LANE[i], 8); } });
        return;
      }
      if (mode === 'result') { shown += (score - shown) * Math.min(1, dt * 7); if (score - shown < 1) shown = score; if (t > 0.7 && (input.hit.a || input.hit.start)) begin(); return; }
      T += dt;
      while (ei < evs.length && evs[ei].t <= T + 0.07) { const e = evs[ei++]; e.f(Math.max(0, e.t - T)); }
      hits.forEach((h, i) => h && press(i));
      if (this.auto !== false) for (const n of notes) if (!n.state && T >= n.t + (+this.auto === 1 ? 0 : +this.auto)) press(n.lane);
      let missed = false;
      for (const n of notes) if (!n.state && T > n.t + GOOD) { n.state = -1; miss++; missed = true; }
      if (missed) { clunk(0.7); drop('missed'); }
      if (active) { // whammy bonus: any wiggle counts, none is required
        if (T > active.t + active.len) { if (active.bonus > 5) pops.push({ s: 'bend +' + Math.round(active.bonus), t: 0.9 }); active = null; }
        else { const w = Math.min(Math.abs(wv - wPrev) * 60 + (Math.abs(wv) > 0.15 ? 130 * dt : 0), 260 * dt); if (w > 0.1) { active.bonus += w * mult(); score += w * mult(); hype = clamp(hype + dt * 0.12); bendT = 0.2; if (Math.random() < dt * 30) burst(laneX(active.lane), STRIKE, PAL.cream, 2, 90); } }
      }
      if (wv || wPrev) audio.bend(wv);
      bendT = Math.max(0, bendT - dt); wPrev = wv; shown += (score - shown) * Math.min(1, dt * 12);
      const beat = Math.floor(T / B); if (beat !== lastBeat) { lastBeat = beat; if (T > 17 * BAR && hype > 0.5) [8, 132].forEach(x => { for (let i = 0; i < 14; i++) parts.push({ x: x + Math.random() * 6 - 3, y: 146, vx: Math.random() * 16 - 8, vy: -90 - Math.random() * 110, c: [PAL.gold, PAL.coral, PAL.cream][i % 3], life: 0.35 + Math.random() * 0.3 }); }); }
      const want = 2 + Math.round(hype * 17); crowd.forEach((c, i) => { c.in = clamp(c.in + (i < want ? dt * 2.5 : -dt * 1.2)); });
      if (T > SONG_END + 1.1) finish();
    },
    draw(g) { mode === 'title' ? title(g) : mode === 'result' ? results(g) : play(g); },
    stop() { evs = []; ei = 0; },
  };

  const drawParts = g => { for (const p of parts) R(g, p.c, p.x, p.y, 2, 2); };
  function wall(g, w, lit, phase, hue) {
    R(g, PAL.plum, 0, 0, w, 146); for (let y = 8; y < 146; y += 12) for (let x = (y / 12 | 0) % 2 * 10; x < w; x += 20) R(g, '#4f2859', x, y, Math.min(9, w - x), 1);
    R(g, PAL.wine, 0, 146, w, 34); R(g, PAL.coral, 0, 146, w, 1); for (let x = 6; x < w; x += 22) R(g, '#741634', x, 147, 1, 33);
  }
  function title(g) {
    const ph = (t / B / 2) % 1; wall(g, W);
    beam(g, 20, 0, 70, 146, 34, '#6b3170', 2); beam(g, 220, 0, 110, 146, 34, '#6b3170', 2);
    disc(g, PAL.coral, 82, 100, 47 + (strumT > 0.15 ? 3 : 0)); disc(g, PAL.gold, 82, 100, 41 + (strumT > 0.15 ? 3 : 0));
    text(g, 'RIFF', 122, 8, { font: 'big', scale: 4, color: PAL.cream, align: 'center', shadow: PAL.ink });
    for (const [a, b] of [[24, 128], [186, 108]]) { R(g, PAL.ink, a, b, 34, 146 - b); R(g, '#2d1a3c', a + 2, b + 2, 30, 142 - b); disc(g, PAL.ink, a + 17, b + (146 - b) / 2, Math.min(7, (138 - b) / 2)); }
    hero(g, 82, 148, 2, { t, bang: noodles && strumT > 0 ? 0.7 : 0, phase: ph, strumT, fret, mood: noodles > 5 ? 'smug' : 'happy' });
    bubble(g, ['Press an arrow. I dare you.', 'Nice. That was a chord.', 'Careful, it is loud.', 'Ok, you are in the band.'][noodles ? Math.min(3, 1 + Math.floor(noodles / 3)) : 0], 158, 98, 110);
    drawParts(g);
    R(g, PAL.ink, 0, 151, W, 29);
    text(g, 'Hit the notes. Bend long ones.', 120, 151, { align: 'center' });
    text(g, best ? 'best ' + best : '', 234, 165, { align: 'right', color: PAL.mint });
    if (t % 1 < 0.7) text(g, 'A to start', best ? 90 : 120, 165, { align: 'center', color: PAL.gold });
  }
  function play(g) {
    const phase = (T / B) % 1, beat = Math.floor(T / B), pulse = Math.max(0, 1 - phase * 2.2), bar = Math.floor(T / BAR), fin = bar >= 17;
    wall(g, SW);
    // lights: brighter and busier with the crowd
    const cs = [PAL.teal, '#8a3a7c', '#a8433f', '#2f6f96'];
    for (let i = 0; i < 4; i++) if (hype > i * 0.18 || i === beat % 2) beam(g, 16 + i * 36, 6, 70 + Math.sin(T * 1.6 + i * 1.7) * 55, 146, 12 + pulse * 5, cs[(i + beat) % 4], hype > 0.55 && i % 2 === beat % 2 ? 2 : 3);
    const r = 34 + hype * 8 + pulse * 4; disc(g, hype > 0.5 ? PAL.coral : '#a8433f', 70, 98, r + 5); disc(g, hype > 0.5 ? PAL.gold : PAL.coral, 70, 98, r);
    R(g, PAL.ink, 0, 0, SW, 5); for (let i = 0; i < 4; i++) { R(g, PAL.ink, 11 + i * 36, 4, 10, 5); R(g, i % 2 === beat % 2 ? PAL.cream : PAL.grey, 13 + i * 36, 8, 6, 2); }
    for (const x of [2, 110]) { R(g, PAL.ink, x, 112, 29, 34); R(g, '#2d1a3c', x + 2, 114, 25, 30); disc(g, PAL.ink, x + 14, 129, 9 + Math.round(pulse * 2)); disc(g, PAL.grey, x + 14, 129, 3 + Math.round(pulse)); }
    const bang = streak >= 4 ? clamp(0.3 + streak / 26) : 0, jy = jumpT > 0 ? Math.sin((0.7 - jumpT) / 0.7 * Math.PI) * 24 : 0;
    const bending = active && bendT > 0;
    hero(g, 70 + (bending ? Math.round(Math.sin(t * 40)) : 0), 148 - jy, 2, { t, bang, phase, strumT, fret, wild: hype, mood: shock > 0 ? 'shock' : bending ? 'strain' : streak >= 12 ? 'smug' : 'happy' });
    // crowd
    const singing = CALL[bar];
    for (let row = 0; row < 3; row++) crowd.forEach((c, i) => {
      if (c.row !== row || c.in <= 0) return;
      const j = Math.max(0, Math.sin((phase + c.ph * 0.25) * Math.PI)) * (1 + hype * 6), y = Math.round(160 + row * 6 - j + (1 - c.in) * 30), x = c.x, armUp = singing || hype > 0.35 + c.ph * 0.4;
      if (armUp) { const s = Math.round(Math.sin(T / B * Math.PI + c.ph) * 2); R(g, c.c, x - 7 + s, y - 7, 3, 14); R(g, c.c, x + 5 + s, y - 7, 3, 14); if (c.phone && hype > 0.6) R(g, PAL.cream, x + 5 + s, y - 11, 3, 5); else { R(g, PAL.shade, x - 7 + s, y - 9, 3, 3); R(g, PAL.shade, x + 5 + s, y - 9, 3, 3); } }
      R(g, PAL.ink, x - 8, y + 6, 17, 22); R(g, c.c, x - 7, y + 7, 15, 20); disc(g, PAL.ink, x, y + 2, 5); disc(g, [HAIR2, '#3a2350', PAL.brown][i % 3], x, y + 2, 4); R(g, PAL.coral, x - 2, y - 2, 5, 1);
    });
    goat(g, 20, 163, hype > 0.3 ? Math.round(pulse * (2 + hype * 6)) : 0);
    // highway
    R(g, PAL.cream, LX - 2, 0, 1, H); R(g, PAL.ink, LX - 1, 0, W - LX + 1, H);
    for (let l = 0; l < 4; l++) { R(g, rings[l] > 0 ? '#4a2c5e' : l % 2 ? '#2a183b' : '#241333', LX + l * LW, 0, LW - 1, H); }
    const yOf = tt => STRIKE - (tt - T) / TRAVEL * (STRIKE + 8);
    for (let b = Math.ceil(T / B); b * B < T + TRAVEL; b++) R(g, b % 4 ? '#3a2350' : '#6a4a80', LX, yOf(b * B), 96, 1);
    R(g, PAL.cream, LX, STRIKE - 1, 96, 2);
    for (let l = 0; l < 4; l++) { const x = laneX(l), on = rings[l] > 0; R(g, on ? PAL.cream : LANE[l], x - 11, STRIKE - 8, 22, 16); R(g, on ? LANE[l] : PAL.ink, x - 9, STRIKE - 6, 18, 12); glyph(g, l, x, STRIKE, on ? PAL.ink : LANE[l]); }
    for (let i = notes.length - 1; i >= 0; i--) {
      const n = notes[i], x = laneX(n.lane), y0 = Math.round(yOf(n.t));
      if (n.len && n.state >= 0 && T < n.t + n.len && n.t < T + TRAVEL + 0.1) {
        const a = n.state > 0, yb = a ? STRIKE - 8 : y0, yt = Math.max(0, Math.round(yOf(n.t + n.len)));
        for (let y = yt; y < yb; y += 2) { const w = a ? Math.round(Math.sin(y * 0.28 + t * 22) * Math.abs(wv) * 5 + Math.sin(y * 0.2 + t * 9) * 0.7) : Math.round(Math.sin(y * 0.28)); R(g, a ? PAL.cream : LANE[n.lane], x - 3 + w, y, 6, 2); }
      }
      if (n.state > 0 || y0 < -8 || y0 > H + 8) continue;
      const c = n.state < 0 ? PAL.grey : LANE[n.lane];
      R(g, PAL.ink, x - 11, y0 - 7, 22, 14); R(g, c, x - 10, y0 - 6, 20, 12); if (n.state === 0) R(g, PAL.cream, x - 9, y0 - 6, 18, 2);
      glyph(g, n.lane, x, y0 + 1, PAL.ink);
    }
    R(g, PAL.ink, LX, 0, 96, 3); R(g, PAL.red, LX, 0, 96 * clamp(T / SONG_END), 2);
    drawParts(g);
    // words, all on the stage side
    const o = { font: 'big', shadow: PAL.ink };
    text(g, Math.round(shown), 4, 13, o);
    if (mult() > 1) text(g, 'x' + mult(), 136, 13, { ...o, align: 'right', color: PAL.gold });
    const pop = pops[pops.length - 1], next = notes.find(n => n.len && !n.state && n.t - T < 0.7 && n.t > T);
    if (T < BAR) { const k = beat % 4; text(g, 4 - k, 70, 26, { ...o, scale: 3, align: 'center', color: PAL.gold }); }
    else if (active && bendT <= 0 || active && phase < 0.6) text(g, active.bonus > 5 ? 'WAAAH!' : 'BEND IT!', 70, 27, { ...o, scale: 2, align: 'center', color: PAL.gold });
    else if (pop) text(g, pop.s, 70, 27, { ...o, scale: pop.s.length < 5 ? 3 : 1, align: 'center', color: PAL.cream });
    else if (next) text(g, 'whammy ready', 70, 27, { align: 'center', shadow: PAL.ink, color: PAL.gold });
    else if (singing) text(g, (T / B) % 4 < 2.8 ? 'WOAH-OH!' : 'YOUR TURN', 70, 29, { ...o, align: 'center', color: PAL.mint });
    else if (judge) text(g, judge.s, 70, 29 - Math.round(judge.t * 4), { ...o, align: 'center', color: judge.c });
    if (streak >= 4) { const s = streak + ' in a row', w = s.length * 7 + 8; R(g, PAL.ink, 70 - w / 2, 45, w, 14); text(g, s, 70, 44, { align: 'center' }); }
  }
  function results(g) {
    const { rank, line, hit, n } = result, ok = rank !== 'D' && rank !== 'C', phase = (t / B) % 1;
    wall(g, W); beam(g, 200, 0, 186, 146, 36, '#8a3a7c', 2);
    disc(g, ok ? PAL.coral : '#a8433f', 186, 82, 45); disc(g, ok ? PAL.gold : PAL.coral, 186, 82, 40);
    if (ok) hero(g, 186, 130, 2, { t, bang: rank === 'S' ? 1 : 0.6, phase, strumT: 0.2, fret: 6, mood: 'smug', wild: 1 });
    else { g.save(); g.translate(186, 130); g.scale(2, 2); drawSwapnil(g, 0, 0, { pose: rank === 'D' ? 'flop' : 'shrug', t, mood: rank === 'D' ? 'sad' : 'happy' }); g.restore(); }
    const drop = t < 0.18 ? 1 : 0;
    R(g, PAL.ink, 8, 10, 118, 112); R(g, PAL.cream, 8, 10, 118, 2);
    text(g, RNAME[rank], 67, 18, { font: 'big', align: 'center', color: PAL.mint });
    text(g, rank, 69, 33 - drop * 6, { font: 'big', scale: 5, align: 'center', color: ok ? PAL.gold : PAL.pink, shadow: PAL.wine });
    text(g, Math.round(shown), 67, 80, { font: 'big', align: 'center' });
    text(g, newBest ? 'new best!' : 'best ' + best, 67, 91, { align: 'center', color: newBest ? PAL.gold : PAL.grey });
    text(g, `${hit}/${n} hit`, 67, 104, { align: 'center' });
    goat(g, 226, 119, ok ? Math.round(Math.max(0, Math.sin(phase * Math.PI)) * 5) : 0);
    R(g, PAL.ink, 0, 134, W, 46);
    const ls = line.length > 32 ? [line.slice(0, line.lastIndexOf(' ', 31)), line.slice(line.lastIndexOf(' ', 31) + 1)] : [line];
    ls.forEach((l, i) => text(g, l, 120, (ls.length > 1 ? 135 : 141) + i * 13, { align: 'center' }));
    if (t > 0.7 && t % 1 < 0.75) text(g, 'A: again', 120, 164, { align: 'center', color: PAL.gold });
  }
  return game;
}

export default {
  id: 'riff', title: 'Riff', color: '#e3263f',
  label(g, w, h) {
    R(g, PAL.plum, 0, 0, w, h);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; for (let d = 60; d < 190; d += 4) R(g, i & 1 ? PAL.wine : '#5c2a68', 120 + Math.cos(a) * d - d / 8, 124 + Math.sin(a) * d - d / 8, d / 4, d / 4); }
    disc(g, PAL.coral, 120, 128, 74); disc(g, PAL.gold, 120, 128, 66);
    hero(g, 124, 204, 3, { t: 1, bang: 1, phase: 0.08, fret: 8, mood: 'smug', wild: 1 });
    R(g, PAL.ink, 0, 0, w, 50); R(g, PAL.red, 0, 50, w, 4);
    text(g, 'RIFF', w / 2 + 2, 6, { font: 'big', scale: 5, align: 'center', color: PAL.cream, shadow: PAL.red });
  },
  start,
};
