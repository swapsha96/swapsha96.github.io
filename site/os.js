// Shared kit for the console and every cartridge: palette, pixel text, Tiny Swapnil, sound.
export const W = 240, H = 180;
export const PAL = {
  ink: '#1d1029', plum: '#45214f', wine: '#8c1d40', red: '#e3263f', coral: '#ff7a59',
  gold: '#ffc145', cream: '#fff0d2', mint: '#b9ead0', teal: '#1f8a8c', deep: '#0c4654',
  sky: '#6fc7e8', pink: '#ff9ec4', brown: '#6b3a2e', skin: '#d99a6c', shade: '#b06f4a', grey: '#8d8397',
};

/* ---------- pixel text: rendered once, thresholded so it stays crisp ---------- */
const cache = new Map();
const FONTS = { small: ['VT323', 16, 12], big: ['"Press Start 2P"', 8, 8] }; // name, px, line height
let fontsReady = false;
export async function loadFonts() {
  try {
    await Promise.race([
      Promise.all([document.fonts.load('16px VT323'), document.fonts.load('8px "Press Start 2P"')]),
      new Promise(r => setTimeout(r, 2500)),
    ]);
  } catch {}
  cache.clear(); fontsReady = true;
}
function glyphs(str, font, scale, color) {
  const key = font + scale + color + '|' + str;
  let c = cache.get(key);
  if (c) return c;
  if (cache.size > 500) cache.clear();
  const [name, px] = FONTS[font];
  const size = px * scale;
  c = document.createElement('canvas');
  let g = c.getContext('2d', { willReadFrequently: true });
  g.font = `${size}px ${name}, monospace`;
  c.width = Math.max(1, Math.ceil(g.measureText(str).width) + 2); c.height = Math.ceil(size * 1.25);
  g = c.getContext('2d', { willReadFrequently: true });
  g.font = `${size}px ${name}, monospace`;
  g.fillStyle = color; g.fillText(str, 0, (font === 'big' ? 8 : 13) * scale);
  const d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0;
  g.putImageData(d, 0, 0);
  if (fontsReady) cache.set(key, c);
  return c;
}
/** text(g,'HI',120,20,{color,align:'left|center|right',font:'small|big',scale:1,shadow:'#..'}) — y is the top. Returns width. */
export function text(g, str, x, y, o = {}) {
  str = String(str);
  const { color = PAL.cream, align = 'left', font = 'small', scale = 1, shadow } = o;
  const c = glyphs(str, font, scale, color);
  const w = c.width - 2;
  const px = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
  if (shadow) g.drawImage(glyphs(str, font, scale, shadow), px + 1, Math.round(y) + 1);
  g.drawImage(c, px, Math.round(y));
  return w;
}
/** Word-wrapped lines for the small font (7 px a character). */
export function wrap(str, maxPx) {
  const max = Math.floor(maxPx / 7), out = []; let line = '';
  for (const w of str.split(' ')) {
    if ((line + ' ' + w).trim().length > max) { out.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  if (line) out.push(line);
  return out;
}
/** Speech bubble; (x,y) is the tip of its tail, bubble sits above it. */
export function bubble(g, str, x, y, maxW = 130) {
  const ls = wrap(str, maxW - 12), w = Math.max(...ls.map(l => l.length)) * 7 + 12, h = ls.length * 12 + 9;
  const bx = Math.round(Math.max(3, Math.min(W - w - 3, x - w / 2))), by = Math.round(Math.max(3, y - h - 6));
  g.fillStyle = PAL.ink; g.fillRect(bx - 1, by + 1, w + 2, h - 2); g.fillRect(bx + 1, by - 1, w - 2, h + 2);
  g.fillStyle = PAL.cream; g.fillRect(bx, by + 1, w, h - 2); g.fillRect(bx + 1, by, w - 2, h);
  const tx = Math.round(Math.max(bx + 5, Math.min(bx + w - 8, x)));
  g.fillStyle = PAL.ink; g.fillRect(tx - 1, by + h, 6, 2); g.fillRect(tx - 1, by + h + 2, 4, 2);
  g.fillStyle = PAL.cream; g.fillRect(tx, by + h - 1, 4, 2); g.fillRect(tx, by + h + 1, 2, 2);
  ls.forEach((l, i) => text(g, l, bx + 6, by + 1 + i * 12, { color: PAL.ink }));
}

/* ---------- Tiny Swapnil ---------- */
const HAIR = '#2b1620', HAIR2 = '#5a2e33', TWEED = '#7a6672', TWEED2 = '#4d3d4c', TOP = '#20141f', JEANS = '#2f4a78', JEANS2 = '#20345a';
const POSES = { // hands relative to feet-centre: [left, right]
  idle: [[-9, -13], [9, -13]], walk: [[-9, -13], [9, -13]], lift: [[-13, -44], [13, -44]], rack: [[-12, -23], [12, -23]],
  strain: [[-12, -31], [12, -31]], guitar: [[-12, -19], [4, -13]], type: [[-5, -15], [6, -15]], cheer: [[-13, -38], [13, -40]],
  shrug: [[-14, -20], [14, -20]], point: [[-9, -13], [17, -24]], flop: [[-9, -10], [9, -10]],
};
/**
 * drawSwapnil(g, x, y, {pose, t, mood, hands, flip, bob}) — (x,y) is the ground between his feet; ~28 px wide, 40 px tall.
 * pose: idle walk lift rack strain guitar type cheer shrug point flop · mood: happy smug angry shock sad sleep strain
 * hands: override hand positions, relative to (x,y). Returns the hands in screen coordinates.
 */
export function drawSwapnil(g, x, y, o = {}) {
  const { pose = 'idle', t = 0, mood = 'happy', flip = false } = o;
  x = Math.round(x); y = Math.round(y);
  const hands = (o.hands || POSES[pose] || POSES.idle).map(h => h.map(Math.round));
  const breathe = o.bob ?? (Math.sin(t * 3) > 0.3 ? 1 : 0);
  const sad = pose === 'flop' ? 2 : 0;
  g.save(); g.translate(x, y); if (flip) g.scale(-1, 1);
  const R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(a, b, w, h); };
  // legs
  const s = pose === 'walk' ? Math.round(Math.sin(t * 11) * 3) : 0, squat = pose === 'strain' ? 1 : 0;
  R(JEANS, -6 - squat, -10, 5, 9 - Math.max(0, s)); R(JEANS2, 1 + squat, -10, 5, 9 - Math.max(0, -s)); R(JEANS2, -1, -10, 2, 3);
  R(PAL.cream, -7 - squat, -2 - Math.max(0, s), 6, 2); R(PAL.cream, 1 + squat, -2 - Math.max(0, -s), 6, 2);
  const by = breathe + sad;
  // hair behind
  R(HAIR, -9, -37 + by, 18, 15); R(HAIR, -10, -33 + by, 20, 10); R(HAIR, -8, -23 + by, 16, 3);
  // torso: black zip top, tweed overshirt
  R(TOP, -4, -23 + by, 8, 14 - by);
  for (const [a, w] of [[-7, 4], [3, 4]]) { R(TWEED, a, -22 + by, w, 13 - by); for (let i = 0; i < 6; i++) for (let k = 0; k < w; k += 2) R(TWEED2, a + k + (i & 1), -22 + by + i * 2, 1, 1); }
  R('#c9c2cc', 0, -22 + by, 1, 3);
  // arms
  const arm = (sx, [hx, hy]) => {
    const sy = -20 + by, n = Math.max(Math.abs(hx - sx), Math.abs(hy - sy), 1), out = sx < 0 ? -1 : 1;
    for (let i = 0; i <= n; i++) {
      const k = i / n, bow = Math.sin(k * Math.PI) * 2 * out;
      R(i & 1 ? TWEED : TWEED2, Math.round(sx + (hx - sx) * k + bow) - 2, Math.round(sy + (hy - sy) * k) - 1, 4, 3);
    }
    R(PAL.skin, hx - 2, hy - 2, 4, 4);
  };
  const front = pose === 'guitar' || pose === 'type';
  if (!front) { arm(-6, hands[0]); arm(6, hands[1]); }
  // face
  const f = -35 + by;
  R(PAL.skin, -5, f, 10, 11); R(PAL.shade, -5, f + 9, 10, 2);
  R(HAIR, -5, f + 6, 1, 4); R(HAIR, 4, f + 6, 1, 4); R(HAIR, -4, f + 9, 8, 2); R(HAIR, -3, f + 6, 6, 1); // beard and moustache
  R(PAL.shade, -1, f + 4, 2, 1);
  // hair in front: middle parting, waves
  R(HAIR, -8, f - 4, 16, 4); R(HAIR, -6, f - 5, 12, 1); R(HAIR, -8, f, 3, 9); R(HAIR, 5, f, 3, 9); R(HAIR, -5, f, 3, 1); R(HAIR, 2, f, 3, 1);
  R(HAIR2, -7, f - 2, 1, 5); R(HAIR2, -9, f + 4, 1, 4); R(HAIR2, 6, f - 1, 1, 4); R(HAIR2, 8, f + 5, 1, 5); R(HAIR2, -4, f - 4, 3, 1); R(HAIR2, 2, f - 4, 3, 1); R(HAIR2, -7, f + 8, 1, 3);
  // eyes and mouth
  const e = f + 3, blink = (t % 3.7) < 0.12;
  if (mood === 'sleep' || mood === 'happy' && pose === 'cheer') { R(PAL.ink, -4, e, 2, 1); R(PAL.ink, 2, e, 2, 1); }
  else if (blink || mood === 'strain') { R(PAL.ink, -4, e, 3, 1); R(PAL.ink, 1, e, 3, 1); }
  else {
    const tall = mood === 'shock' ? 3 : 2;
    R(PAL.ink, -3, e - (tall > 2 ? 1 : 0), 1, tall); R(PAL.ink, 2, e - (tall > 2 ? 1 : 0), 1, tall);
  }
  if (mood === 'angry' || mood === 'strain') { R(HAIR, -4, e - 2, 1, 1); R(HAIR, -3, e - 1, 2, 1); R(HAIR, 3, e - 2, 1, 1); R(HAIR, 1, e - 1, 2, 1); }
  else if (mood === 'smug') { R(HAIR, -4, e - 1, 3, 1); R(HAIR, 1, e - 2, 3, 1); }
  if (mood === 'happy' || mood === 'smug') { R('#fff', mood === 'smug' ? 0 : -2, f + 7, mood === 'smug' ? 3 : 4, 1); R(PAL.wine, -1, f + 8, 2, 1); }
  else if (mood === 'shock') R(PAL.wine, -1, f + 7, 2, 3);
  else if (mood === 'strain') R('#fff', -2, f + 7, 4, 1);
  else R(PAL.wine, -2, f + 8, 3, 1);
  if (pose === 'guitar') { drawGuitar(g, 0, -13 + by); }
  if (front) { arm(-6, hands[0]); arm(6, hands[1]); }
  g.restore();
  return hands.map(([a, b]) => [x + (flip ? -a : a), y + b]);
}
/** Tiny Swapnil's guitar follows the console's look: [body, edge, pickguard or null]. */
export const MINI = ['#e08a3c', '#b5532f', null];
/** Little guitar held across the body, centred on its sound hole. */
export function drawGuitar(g, x, y) {
  const R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
  for (let i = 0; i < 17; i++) R('#4a2430', -6 - i, -2 - Math.round(i * 0.3), 1, 2);
  R('#2b1620', -26, -9, 4, 4);
  const [c, e, p] = MINI; R(e, -3, -4, 14, 9); R(e, -5, -3, 7, 7); R(c, -2, -3, 12, 7); R(c, -4, -2, 6, 5); if (p) { R(p, -1, -2, 8, 5); }
  R(PAL.ink, 0, -1, 3, 3); R('#4a2430', 7, -1, 1, 3);
}

/* ---------- sound ---------- */
let ac, master, comp, noiseBuf, vol = 0.7;
const live = new Set();
export const audio = {
  /** Call from a click or key press; browsers need that. */
  unlock() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      comp = ac.createDynamicsCompressor(); master = ac.createGain(); master.gain.value = vol;
      master.connect(comp).connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { ac = null; }
  },
  get volume() { return vol; },
  set volume(v) { vol = v; if (ac) master.gain.setTargetAtTime(v, ac.currentTime, 0.02); },
  /** Whammy bar, -1..1: bends every sounding note by up to four semitones. */
  bend(v) { for (const p of live) p.value = v * 400; },
  /** Simple synth note. freq in Hz, dur in s, type sine|square|triangle|sawtooth, slide = end frequency, delay in s. */
  tone(freq, dur = 0.1, { type = 'square', gain = 0.12, slide, delay = 0 } = {}) {
    if (!ac) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
    live.add(o.detune); o.onended = () => live.delete(o.detune);
  },
  /** Filtered noise burst: thuds (low freq), hats (high freq). */
  noise(dur = 0.08, { freq = 1200, gain = 0.2, type = 'bandpass', delay = 0 } = {}) {
    if (!ac) return;
    const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  },
  /** Plucked guitar string (Karplus-Strong). drive 0..1 adds distortion. */
  pluck(freq, { dur = 1.6, gain = 0.35, drive = 0, delay = 0 } = {}) {
    if (!ac) return;
    const key = Math.round(freq * 4) + '_' + (drive > 0 ? 1 : 0);
    let b = plucks.get(key);
    if (!b) {
      const sr = ac.sampleRate, n = Math.floor(sr * 2), N = Math.max(2, Math.round(sr / freq)), ring = new Float32Array(N);
      for (let i = 0; i < N; i++) ring[i] = Math.random() * 2 - 1;
      for (let i = 1; i < N; i++) ring[i] = ring[i] * 0.55 + ring[i - 1] * 0.45;
      b = ac.createBuffer(1, n, sr); const d = b.getChannelData(0);
      const damp = freq > 500 ? 0.4985 : 0.4992;
      for (let i = 0, p = 0; i < n; i++) { const q = (p + 1) % N, v = ring[p]; d[i] = drive > 0 ? Math.tanh(v * 5) * 0.6 : v; ring[p] = (v + ring[q]) * damp; p = q; }
      plucks.set(key, b);
    }
    const t = ac.currentTime + delay, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = b; f.type = 'lowpass'; f.frequency.value = drive > 0 ? 3200 : 5200;
    g.gain.setValueAtTime(gain, t); g.gain.setValueAtTime(gain, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + 0.02);
    live.add(s.detune); s.onended = () => live.delete(s.detune);
  },
};
const plucks = new Map();
/** midi(64) = E4 = 329.6 Hz */
export const midi = n => 440 * 2 ** ((n - 69) / 12);

/* ---------- saved scores (this browser only) ---------- */
export const save = {
  get(k, d) { try { const v = localStorage.getItem('swap96:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('swap96:' + k, JSON.stringify(v)); } catch {} },
};
