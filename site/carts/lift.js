// One more rep: hold A to press the bar, let go in the green. The bar gets sillier.
import { W, H, PAL, text, drawSwapnil, audio, midi, save } from '../os.js';

const FLOOR = 152, CX = 120, STEEL = '#c9c2cc', HAIR = '#2b1620', DARK = '#33203f', WHITE = '#fffaf0';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function disc(g, c, cx, cy, r) {
  for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt((r + 0.3) ** 2 - y * y)); box(g, c, cx - w, cy + y, w * 2 + 1, 1); }
}
const wheel = (g, x, y, r) => { disc(g, PAL.ink, x, y, r); disc(g, STEEL, x, y, r - 2); disc(g, PAL.grey, x, y, r > 4 ? 1 : 0); };

/* ---------- things that end up on the bar. draw(R,g,x,y,t): x,y = top left ---------- */
const plate = (r, c, c2) => (R) => { R(PAL.ink, 0, 0, 6, r * 2 + 1); R(c, 1, 1, 4, r * 2 - 1); R(c2, 1, 1, 1, r * 2 - 1); R(PAL.cream, 2, 4, 2, 2); R(PAL.cream, 2, r * 2 - 5, 2, 2); };
const ART = {
  small: plate(9, PAL.red, PAL.coral),
  large: plate(13, PAL.teal, PAL.mint),
  gas(R) {
    R(PAL.wine, 3, 0, 10, 6); R(PAL.red, 4, 1, 8, 4); R(PAL.ink, 5, 2, 6, 3); R(PAL.gold, 7, 1, 2, 5);
    R(PAL.wine, 2, 6, 12, 1); R(PAL.wine, 0, 8, 16, 12); R(PAL.wine, 1, 7, 14, 14); R(PAL.red, 1, 8, 13, 11); R(PAL.red, 3, 7, 10, 13);
    R(PAL.coral, 3, 9, 2, 8); R(PAL.cream, 6, 11, 6, 5); R(PAL.red, 8, 12, 2, 3); R(PAL.wine, 1, 14, 14, 1); R(PAL.cream, 6, 13, 6, 2); R(DARK, 3, 21, 10, 3);
  },
  amp(R) {
    R(PAL.ink, 10, 0, 8, 1); R(PAL.ink, 9, 1, 2, 2); R(PAL.ink, 17, 1, 2, 2); R(PAL.ink, 0, 2, 28, 22); R(PAL.brown, 1, 3, 26, 20);
    R(PAL.gold, 2, 4, 24, 4); for (let i = 0; i < 5; i++) R(PAL.ink, 4 + i * 4, 5, 2, 2); R(PAL.red, 24, 5, 1, 2);
    R(PAL.ink, 2, 9, 24, 13); for (let y = 0; y < 6; y++) for (let x = 0; x < 11; x++) R('#6d5a78', 3 + x * 2 + (y & 1), 10 + y * 2, 1, 1);
    R(PAL.cream, 19, 19, 6, 2);
  },
  scooter(R, g, x, y) {
    wheel(g, x + 8, y + 18, 5); wheel(g, x + 35, y + 18, 5);
    R(PAL.ink, 4, 4, 18, 4); R(PAL.brown, 5, 4, 16, 2); R(PAL.teal, 2, 8, 19, 8); R(PAL.teal, 0, 10, 4, 5); R(PAL.sky, 4, 9, 15, 2); R(PAL.red, 0, 10, 2, 3);
    R(PAL.cream, 9, 12, 7, 2); R(PAL.teal, 19, 15, 12, 4); R(PAL.ink, 19, 14, 11, 1);
    R(PAL.teal, 28, 3, 4, 13); R(PAL.sky, 30, 3, 2, 12); R(PAL.teal, 31, 11, 8, 3); R(PAL.teal, 32, 14, 2, 4);
    R(PAL.ink, 23, 1, 10, 2); R(PAL.gold, 32, 4, 3, 4); R(PAL.cream, 33, 5, 2, 2); R(STEEL, 26, -4, 3, 3); R(STEEL, 27, -1, 1, 2); R(PAL.grey, 0, 19, 4, 2);
  },
  auto(R, g, x, y) {
    const GR = '#2f9a55', G2 = '#1d6b3f';
    R(PAL.ink, 4, 3, 30, 14); R('#fff3a8', 28, 5, 6, 9); R(PAL.sky, 30, 5, 5, 9); R(PAL.ink, 26, 4, 2, 12);
    R(PAL.gold, 3, 0, 29, 4); R(PAL.gold, 1, 2, 5, 13); R('#e0922e', 3, 4, 30, 1); R('#e0922e', 1, 13, 5, 1);
    R(PAL.wine, 7, 10, 10, 5); R(PAL.wine, 6, 5, 3, 9); R(PAL.brown, 20, 11, 5, 4);
    R(GR, 1, 15, 38, 8); R(GR, 34, 12, 5, 6); R(G2, 1, 21, 38, 2); R(PAL.gold, 2, 17, 31, 2); R(PAL.cream, 38, 14, 3, 4); R(PAL.gold, 40, 15, 1, 2); R(PAL.red, 0, 16, 2, 3);
    R(PAL.ink, 28, 9, 4, 1); wheel(g, x + 9, y + 23, 4); wheel(g, x + 35, y + 23, 4);
  },
  cow(R, g, x, y, t) {
    const K = '#3a2430';
    R(K, 2, 8, 1, 9); R(K, 1, 16, 3, 3);
    for (const a of [5, 10, 21, 26]) { R(a % 2 ? WHITE : '#d9cfd2', a, 18, 4, 8); R(K, a, 26, 4, 2); }
    R(WHITE, 3, 7, 28, 13); R(WHITE, 5, 6, 24, 1); R('#d9cfd2', 4, 18, 26, 2); R(PAL.pink, 15, 19, 7, 3); R(PAL.pink, 16, 22, 1, 1); R(PAL.pink, 20, 22, 1, 1);
    R(K, 6, 7, 8, 6); R(K, 8, 13, 4, 2); R(K, 18, 10, 6, 6); R(K, 17, 12, 8, 2);
    R(PAL.gold, 28, -2, 2, 4); R(PAL.gold, 38, -2, 2, 4); R(K, 24, 3, 5, 3); R(K, 39, 3, 5, 3); R(PAL.pink, 25, 4, 3, 1); R(PAL.pink, 40, 4, 3, 1);
    R(PAL.ink, 28, 1, 12, 16); R(WHITE, 29, 2, 10, 14); R(K, 29, 2, 3, 6); R(PAL.pink, 28, 10, 12, 6);
    R(PAL.wine, 30, 11, 2, 2); R(PAL.wine, 36, 11, 2, 2); // half-closed eyes, sideways look
    for (const a of [29, 35]) { R('#fff', a, 5, 4, 3); R(PAL.grey, a, 5, 4, 1); R(PAL.ink, a, 6, 4, 1); R(PAL.ink, a, 7, 2, 1); }
    const c = Math.sin(t * 5) > 0 ? 1 : 0; R(PAL.wine, 31 + c, 14, 5, 1); R('#5cae4f', 36 + c, 14, 4, 1);
  },
  server(R, g, x, y, t) {
    R(PAL.brown, -4, 25, 53, 3); R('#b5703f', -4, 25, 53, 1);
    R(PAL.ink, 10, -5, 24, 30); R('#4a5570', 11, -4, 22, 28);
    for (let i = 0; i < 6; i++) { R(PAL.ink, 13, -3 + i * 4, 18, 3); R('#6f7c99', 14, -2 + i * 4, 7, 1); R(Math.sin(t * (7 + i * 2.3) + i) > 0 ? '#6dff8f' : PAL.teal, 24, -2 + i * 4, 2, 1); R(i === 3 ? (t * 4 % 2 < 1 ? PAL.red : PAL.wine) : PAL.sky, 28, -2 + i * 4, 1, 1); }
    R(PAL.gold, 13, 21, 9, 2); R(PAL.red, 24, 21, 7, 1);
  },
  uncle(R, g, x, y, t) {
    const C = PAL.red; // plastic chair
    R(C, 1, 9, 3, 19); R(PAL.wine, 1, 9, 1, 19); R(C, 2, 19, 15, 3); R(C, 15, 21, 2, 7); R(PAL.wine, 5, 22, 10, 1);
    R(WHITE, 4, 11, 9, 9); R('#ddd0c8', 4, 17, 9, 1); R(PAL.sky, 5, 18, 14, 4); R(PAL.sky, 16, 20, 4, 6); R('#fff', 6, 20, 13, 1); R(PAL.brown, 16, 26, 6, 2);
    R(PAL.shade, 5, 2, 9, 9); R(PAL.shade, 6, 1, 7, 1); R(PAL.grey, 4, 4, 2, 4); R(WHITE, 13, 6, 1, 2);
    R(PAL.ink, 8, 4, 3, 1); R(PAL.ink, 12, 4, 2, 1); R(PAL.ink, 9, 5, 1, 1); R(PAL.ink, 12, 5, 1, 1); R(HAIR, 8, 7, 7, 2);
    R(PAL.shade, 9, 13, 7, 2); R(PAL.cream, 16, 11, 4, 4); R(PAL.brown, 16, 11, 4, 1); R(PAL.grey, 17 + Math.round(Math.sin(t * 4)), 7, 1, 2);
  },
  truck(R, g, x, y) {
    R(PAL.wine, 0, 0, 34, 20); R(PAL.gold, 1, 1, 32, 18); R(PAL.deep, 2, 4, 30, 12);
    for (let i = 0; i < 8; i++) { R(i & 1 ? PAL.red : PAL.teal, 1 + i * 4, 1, 4, 2); R(i & 1 ? PAL.teal : PAL.red, 1 + i * 4, 17, 4, 2); }
    text(g, 'HORN', x + 4, y + 2, { color: PAL.cream });
    R(PAL.coral, 35, 5, 14, 15); R(PAL.gold, 34, 2, 14, 4); R(PAL.red, 36, 3, 2, 2); R(PAL.red, 40, 3, 2, 2); R(PAL.red, 44, 3, 2, 2);
    R(PAL.sky, 41, 7, 8, 6); R('#fff', 43, 7, 2, 4); R(PAL.wine, 36, 14, 13, 2); R(PAL.cream, 47, 16, 3, 3); R(PAL.ink, 0, 20, 50, 2);
    wheel(g, x + 8, y + 21, 4); wheel(g, x + 18, y + 21, 4); wheel(g, x + 42, y + 21, 4);
  },
  elephant(R, g, x, y, t) {
    const E = '#9a93ab', D = '#726a86', L = '#b9b3c6';
    R(D, 0, 9, 1, 9); R(D, 0, 17, 2, 2);
    for (const a of [4, 11, 21, 27]) { R(a === 11 || a === 21 ? D : E, a, 18, 6, 12); R(PAL.cream, a + 1, 28, 1, 2); R(PAL.cream, a + 4, 28, 1, 2); }
    R(E, 2, 5, 30, 16); R(E, 5, 3, 25, 2); R(L, 6, 3, 20, 2); R(D, 4, 20, 26, 1);
    R(PAL.red, 9, 2, 12, 9); R(PAL.gold, 9, 9, 12, 2); R(PAL.gold, 14, 4, 2, 3); // festive saddle cloth
    R(E, 29, 1, 13, 14); R(E, 31, 0, 9, 1); R(E, 38, 12, 5, 9);
    const c = Math.round(Math.sin(t * 3)); R(E, 40, 20, 4, 6); R(E, 42, 25 + c, 5, 3); R(D, 39, 17, 3, 1); R(D, 40, 21, 3, 1);
    R(PAL.cream, 36, 14, 2, 5); R(PAL.cream, 37, 18, 4, 2); R(D, 24, 2, 10, 13); R(PAL.pink, 26, 4, 6, 9); R(D, 26, 14, 6, 2); R(PAL.ink, 37, 6, 2, 2); R(D, 36, 4, 4, 1);
  },
  mono(R) { R(STEEL, 0, 0, 30, 13); R(PAL.ink, 1, 1, 28, 11); for (const [a, b, w] of [[3, 3, 9], [3, 5, 15], [6, 7, 12], [3, 9, 5]]) R('#6dff8f', a, b, w, 1); R(PAL.red, 21, 3, 6, 5); R('#fff', 23, 4, 2, 2); R('#fff', 23, 7, 2, 1); },
  mail(R) { R(STEEL, 9, -7, 1, 7); R(PAL.ink, 0, 0, 19, 13); R(PAL.cream, 1, 1, 17, 11); for (let i = 0; i < 8; i++) { R(PAL.grey, 1 + i, 1 + i * 0.8, 1, 1); R(PAL.grey, 17 - i, 1 + i * 0.8, 1, 1); } R(PAL.red, 15, -3, 7, 7); R('#fff', 18, -2, 1, 3); R('#fff', 18, 2, 1, 1); },
  monday(R, g, x, y) { R(STEEL, 12, -6, 1, 6); R(PAL.ink, 0, 0, 25, 15); R(PAL.red, 1, 1, 23, 3); R(PAL.cream, 1, 4, 23, 10); for (const [a, b, w, h] of [[3, 5, 1, 7], [7, 5, 1, 7], [4, 6, 1, 2], [6, 6, 1, 2], [5, 7, 1, 2], [10, 5, 1, 7], [13, 5, 1, 7], [10, 5, 4, 1], [10, 11, 4, 1], [16, 5, 1, 7], [20, 5, 1, 7], [17, 6, 1, 2], [18, 8, 1, 1], [19, 9, 1, 2]]) R(PAL.ink, a, b, w, h); },
  star(R, g, x, y, t) { const p = Math.sin(t * 9) > 0 ? 1 : 0; R(PAL.sky, 5, -4 - p, 1, 19 + p * 2); R(PAL.sky, -4 - p, 5, 19 + p * 2, 1); disc(g, PAL.sky, x + 5, y + 5, 5); disc(g, '#fff', x + 5, y + 5, 3); },
  moon(R, g, x, y) {
    disc(g, PAL.grey, x + 44, y + 44, 45); disc(g, '#e9dfc8', x + 44, y + 44, 44); disc(g, PAL.cream, x + 46, y + 46, 38);
    for (const [a, b, r] of [[20, 62, 5], [66, 58, 6], [34, 80, 4], [60, 78, 3], [30, 24, 7], [64, 22, 5]]) { disc(g, '#c4b8a6', x + a, y + b, r); disc(g, '#d8ccb8', x + a + 1, y + b + 1, r - 1); }
    R(PAL.ink, 34, 64, 6, 1); R(PAL.ink, 48, 64, 6, 1); R(PAL.ink, 41, 72, 6, 1); // it is also unimpressed
  },
  feather(R) { for (let i = 0; i < 10; i++) { R('#fff', i, 6 - i * 0.6, 3, 3); R(PAL.sky, i + 1, 7 - i * 0.6, 1, 1); } R(PAL.grey, -2, 8, 3, 1); },
};
// dx = centre from the middle of the bar, up = height of its base above the bar
const THINGS = [
  { k: 'small', n: 'baby plates', kg: 40, w: 6, h: 19, dx: 70, up: -9, two: 1, bro: 'Light. Warm-up stuff.' },
  { k: 'large', n: 'grown-up plates', kg: 60, w: 6, h: 27, dx: 77, up: -13, two: 1, bro: 'Real plates now!' },
  { k: 'gas', n: 'gas cylinder', kg: 30, w: 16, h: 24, dx: -28, up: 0, bro: 'Borrowed from mum.' },
  { k: 'amp', n: 'guitar amp', kg: 40, w: 28, h: 24, dx: -52, up: 0, bro: 'It goes to eleven kg.' },
  { k: 'scooter', n: 'scooter', kg: 110, w: 41, h: 24, dx: 42, up: 0, bro: 'Not my scooter.' },
  { k: 'auto', n: 'auto-rickshaw', kg: 380, w: 41, h: 28, dx: -48, up: 24, bro: 'Meter is running!' },
  { k: 'cow', n: 'unimpressed cow', kg: 550, w: 42, h: 28, dx: 45, up: 24, bro: 'She volunteered.' },
  { k: 'server', n: 'server rack', kg: 900, w: 44, h: 28, dx: -2, up: 24, bro: 'Do NOT drop prod.' },
  { k: 'uncle', n: 'uncle with chai', kg: 85, w: 22, h: 28, dx: -56, up: 52, bro: 'Uncle has advice.' },
  { k: 'truck', n: 'full truck', kg: 9000, w: 50, h: 25, dx: -17, up: 57, bro: 'Truck. Horn OK.' },
  { k: 'elephant', n: 'elephant', kg: 5000, w: 46, h: 30, dx: 41, up: 52, bro: 'Nobody mention it.' },
  { k: 'mono', n: 'legacy monolith', kg: 60000, w: 30, h: 13, dx: -26, up: 82, bro: 'Nobody has the docs!' },
  { k: 'mail', n: '1 unread email', kg: 125000, w: 19, h: 13, dx: 37, up: -21, bro: '"Quick question..."' },
  { k: 'monday', n: 'an entire Monday', kg: 700000, w: 25, h: 15, dx: -39, up: -22, bro: 'Heaviest day we have.' },
  { k: 'star', n: 'bit of neutron star', kg: 5e6, w: 11, h: 11, dx: 6, up: 85, bro: 'Tiny! How bad can it be' },
  { k: 'moon', n: 'the Moon', kg: 7e22, w: 89, h: 89, dx: 8, up: 84, back: 1, bro: 'Bro. BRO. The moon.' },
  { k: 'feather', n: 'one feather', kg: 0, w: 12, h: 9, dx: 19, up: 1, bro: '...and one feather.' },
];
const weigh = n => { let s = 20; for (let i = 0; i < n; i++) s += THINGS[i].kg; return s > 1e9 ? 'ALL THE kg' : s >= 1e6 ? (s / 1e6).toFixed(1) + ' MILLION kg' : String(s).replace(/\B(?=(\d{3})+$)/g, ',') + ' kg'; };
const drawThing = (g, th, x, y, t) => ART[th.k]((c, a, b, w, h) => box(g, c, x + a, y + b, w, h), g, x, y, t);

const CHEER = ['ONE MORE!', 'One more, bro!', 'Easy! One more!', 'All you! One more!', 'Looks light! More!', 'Again! AGAIN!', 'My nani lifts this!', 'One more. For abs.'];
const PUSH = ['PUSH!', 'UP UP UP!', 'BREATHE!', 'DRIVE!', 'COME ON!'];
const OOPS = ['That was a warm-up.', 'I was spotting! Mostly.', 'Walk it off, bro.', 'Floor had it coming.', 'Nobody saw. I filmed it.'];
const TALK = ['I said one more. I lied nine times.', 'My form is bad but my hair is great.', 'Batman has a butler to spot him.', 'It works on my machine. Not on my spine.',
  'I lift so I can carry the whole deploy.', 'Tomorrow is rest day. So was today.', 'Beat me. I will blame the playlist.', 'The cow says you should try harder.'];
const RED = ['#d99a6c', '#dd8a62', '#e07858', '#e2634d', '#e34c43'], RED2 = ['#b06f4a', '#b56247', '#b75142', '#b7403e', '#b0303a'];

function drawBro(g, x, y, t, mode) { // the spotter: all arms, no leg day
  const up = mode === 'cheer' ? Math.abs(Math.round(Math.sin(t * 13) * 4)) : Math.sin(t * 4) > 0 ? 1 : 0;
  const S = '#a9633f', S2 = '#86492f', b = y - (mode === 'cheer' ? up : 0), k = mode === 'cheer' ? 0 : up, R = (c, a, d, w, h) => box(g, c, x + a, b + d, w, h);
  R(S, -5, -9, 3, 8); R(S, 3, -9, 3, 8); R(PAL.cream, -7, -2, 5, 2); R(PAL.cream, 3, -2, 5, 2); R(PAL.ink, -6, -14, 13, 6);
  R(PAL.gold, -7, -28 + k, 15, 14 - k); R(PAL.gold, -5, -30 + k, 11, 3); R(S, -9, -30 + k, 4, 7); R(S, 6, -30 + k, 4, 7); R(S, -2, -30 + k, 5, 4);
  R(PAL.ink, -4, -23 + k, 9, 1); R(PAL.ink, -4, -20 + k, 9, 1); // "GAINS", from a distance
  const hands = mode === 'oops' ? [[-5, -37], [5, -37]] : mode === 'cheer' ? [[-13, -45], [13, -45]] : mode === 'push' ? [[-14, -33 - (Math.sin(t * 15) > 0 ? 3 : 0)], [12, -20]] : [[-12, -16], [12, -16]];
  const head = () => {
    R(S, -5, -41 + k, 11, 11); R(S2, -5, -32 + k, 11, 2); R(PAL.red, -6, -42 + k, 13, 4); R(PAL.coral, -6, -42 + k, 13, 1); R(HAIR, -5, -45 + k, 11, 3); R(HAIR, -3, -47 + k, 7, 2);
    R(PAL.ink, -3, -37 + k, 2, 2); R(PAL.ink, 3, -37 + k, 2, 2);
    if (mode === 'cheer' || mode === 'push') { R(PAL.wine, -2, -34 + k, 6, 4); R('#fff', -2, -34 + k, 6, 1); } else { R(HAIR, -3, -34 + k, 8, 1); R('#fff', -1, -33 + k, 4, 1); }
  };
  if (mode === 'oops') head();
  for (const [hx, hy] of hands) {
    const s = hx < 0 ? -1 : 1, ex = s * 13, ey = -24 + k;
    for (let i = 0; i <= 8; i++) { const q = i / 8; R(i > 5 ? S2 : S, s * 8 + (ex - s * 8) * q - 3, -27 + k + (ey + 27 - k) * q - 3, 7, 6); }
    for (let i = 0; i <= 8; i++) { const q = i / 8; R(S, ex + (hx - ex) * q - 2, ey + (hy - ey) * q - 2, 5, 5); }
    R(PAL.ink, hx - 2, hy + (hy < ey ? 2 : -3), 5, 2);
  }
  if (mode !== 'oops') head();
}
function say(g, s) { // spotter's bubble lies along the floor so it never covers the pile
  const w = s.length * 7 + 11, x = 201 - w, y = 160;
  box(g, PAL.ink, x - 1, y, w + 2, 16); box(g, PAL.ink, x, y - 1, w, 18); box(g, PAL.ink, x + w, y + 3, 6, 6);
  box(g, PAL.cream, x, y, w, 16); box(g, PAL.cream, x + w, y + 4, 4, 4); box(g, PAL.cream, x + w + 4, y + 4, 2, 2);
  text(g, s, x + 6, y, { color: PAL.ink });
}
// cracks: jagged paths spreading from his feet, more of them each rep
const CRACKS = [[1, 0.4], [-1, 0.5], [1, 0.15], [-1, 0.2], [1, 0.9], [-1, 1], [1, 0.02], [-1, 0.03]].map(([d, s], i) => {
  const p = []; let x = CX + d * 4, y = 154; for (let k = 0; k < 11; k++) { const w = 4 + ((k * 7 + i * 5) % 6); p.push([d > 0 ? x : x - w, y, w]); x += d * w; y += s * 4 + ((k + i) % 3 === 0 ? 1 : 0) - ((k + i) % 4 === 1 ? 1 : 0); y = Math.max(154, y); } return p;
});
function room(g, t, n, hole) {
  box(g, '#3b2450', 0, 0, W, FLOOR);
  for (let y = 26; y < FLOOR; y += 14) { box(g, '#35204a', 0, y, W, 1); for (let x = (y / 14 & 1) * 14; x < W; x += 28) box(g, '#35204a', x, y - 14, 1, 14); }
  // window, poster, dumbbell rack: quiet colours, the bar is the star
  box(g, '#2b1a3d', 34, 38, 50, 40); box(g, '#4b3266', 36, 40, 46, 36); box(g, '#5b3f78', 36, 60, 46, 16); box(g, '#2b1a3d', 58, 38, 2, 40);
  box(g, '#2b1a3d', 160, 36, 40, 46); box(g, '#54306a', 162, 38, 36, 42); disc(g, '#6d4384', 180, 53, 7); box(g, '#6d4384', 170, 62, 20, 6); box(g, '#6d4384', 166, 72, 28, 2); box(g, '#6d4384', 170, 76, 20, 1);
  box(g, '#2b1a3d', 28, 126, 64, 3); box(g, '#2b1a3d', 28, 143, 64, 3); box(g, '#2b1a3d', 146, 126, 60, 3); box(g, '#2b1a3d', 146, 143, 60, 3);
  for (const [a, b] of [[30, 4], [150, 4]]) for (let i = 0; i < b; i++) for (const y of [119, 136]) { box(g, '#54406b', a + i * 14, y, 4, 7); box(g, '#54406b', a + i * 14 + 6, y, 4, 7); box(g, '#54406b', a + i * 14, y + 3, 10, 1); }
  if (hole) { // the ceiling gave up when the truck arrived
    for (let y = 0; y < 40; y++) { const w = 92 - y * 1.1 - ((y * 7) % 11); box(g, '#22123a', CX - w, y, w * 2, 1); box(g, '#0f0a22', CX - w + 3, y, w * 2 - 6, 1); }
    for (let i = 0; i < 26; i++) box(g, Math.sin(t * 2 + i * 3) > -0.6 ? PAL.cream : PAL.grey, 48 + (i * 53) % 144, 16 + (i * 17) % 20, 1, 1);
  }
  box(g, '#8a4b3a', 0, FLOOR, W, H - FLOOR); box(g, '#b5653f', 0, FLOOR, W, 2);
  for (const y of [158, 166, 175]) box(g, '#6f3a33', 0, y, W, 1);
  for (let i = -5; i < 6; i++) for (let y = 154; y < H; y += 2) box(g, '#6f3a33', CX + i * (20 + (y - 154) * 0.6) + 10, y, 1, 2);
  for (let i = 0; i < Math.min(CRACKS.length, Math.floor(n * 0.7)); i++) CRACKS[i].slice(0, 3 + n).forEach(([x, y, w], k) => { if (y < H) box(g, PAL.ink, x, y, w, k < 4 ? 2 : 1); });
}

export default {
  id: 'lift', title: 'One more rep', color: '#ffc145',
  label(g, w, h) {
    box(g, PAL.gold, 0, 0, w, h); for (let i = 0; i < 9; i++) box(g, '#ffd47a', 0, 66 + i * 14, w, 5);
    box(g, PAL.wine, 0, h - 22, w, 22); box(g, PAL.red, 0, h - 22, w, 4); box(g, PAL.ink, 0, 0, w, 58);
    text(g, 'ONE MORE', w / 2, 6, { font: 'big', scale: 3, align: 'center', color: PAL.gold }); text(g, 'REP', w / 2, 32, { font: 'big', scale: 3, align: 'center', color: PAL.coral });
    g.save(); g.scale(2, 2);
    box(g, PAL.ink, 4, 66, 112, 4); box(g, STEEL, 4, 67, 112, 2);
    for (const x of [6, 108]) drawThing(g, THINGS[1], x, 54, 0);
    drawThing(g, THINGS[6], 71, 39, 0); drawThing(g, THINGS[4], 12, 43, 0);
    PAL.skin = RED[3]; PAL.shade = RED2[3];
    drawSwapnil(g, 60, 91, { hands: [[-14, -23], [14, -23]], mood: 'strain', t: 1, bob: 0 });
    PAL.skin = RED[0]; PAL.shade = RED2[0]; g.restore();
  },
  start(api) {
    let phase = 'title', T = 0, pt = 0, reps = 0, fails = 0, best = save.get('lift', 0), stop = 0, armed = false;
    let p = 0, zc = 0.8, zw = 0.3, z0 = 0, z1 = 0, spd = 0.7, vary = 1, saves = 0, wasIn = false, tick = 0, beat = 0, step = 0;
    let barUp = 23, barV = 0, dip = 0, dipV = 0, tilt = 0, dig = 0, digMax = 22, messy = 0, landed = true, won = false, perfect = false;
    let line = '', mode = 'idle', shout = '', shoutT = 0, shoutC = PAL.gold, talk = [], newBest = false, bits = [], ring = 0, last = -1, holes = 0, camShake = 0;
    const go = q => { phase = q; pt = 0; };
    const n = () => reps + 1; // things on the bar during the current rep
    const heavy = () => clamp((n() - 1) / 14, 0, 1);
    const fresh = a => { let i; do i = Math.floor(Math.random() * a.length); while (i === last); last = i; return a[i]; };
    const yell = (s, c = PAL.gold) => { shout = s; shoutC = c; shoutT = 0.75; };
    const puff = (k, x, y, c, o = {}) => { for (let i = 0; i < k && bits.length < 160; i++) bits.push({ x: x + rnd(-1, 1) * (o.sx || 2), y, vx: rnd(-1, 1) * (o.v || 60), vy: -rnd(0.2, 1) * (o.up || 80), g: o.g ?? 260, l: rnd(0.3, 0.8), c: Array.isArray(c) ? pick(c) : c, s: rnd(0, 1) < 0.4 ? 2 : 1 + (o.big ? 1 : 0) }); };
    const window_ = k => Math.max(0.036, 0.36 * 0.868 ** (k - 1)); // seconds the bar spends in the green
    function load() {
      const k = n(); go('load'); landed = false; armed = false; p = 0; saves = 1; wasIn = false; barUp = 23;
      vary = rnd(0.9, 1.12); spd = (0.62 + 0.02 * k) * vary; zw = Math.min(0.3, window_(k) * spd); zc = rnd(0.76, 0.83) - (k < 3 ? 0.02 : 0);
      line = THINGS[k - 1].bro; mode = 'idle'; audio.noise(0.25, { freq: 500, gain: 0.05 });
    }
    function begin() { phase = 'title'; reps = fails = 0; messy = 0; bits = []; won = false; dig = 0; tilt = 0; holes = 0; shoutT = 0; audio.pluck(midi(40), { drive: 0.6, gain: 0.25 }); audio.pluck(midi(47), { drive: 0.6, gain: 0.2, delay: 0.08 }); load(); }
    function lift() { go('lift'); mode = 'push'; line = reps < 2 ? 'Hold... wait for green' : pick(PUSH); tick = 0; audio.noise(0.12, { freq: 300, gain: 0.2 }); audio.tone(80, 0.15, { type: 'triangle', slide: 130 }); }
    function clang() {
      reps++; perfect = Math.abs(p - zc) < zw * 0.17; stop = perfect ? 0.17 : 0.12; ring = 1; messy = 0; go('lock'); mode = 'cheer'; barV = 0;
      line = fresh(CHEER); yell(perfect ? 'PERFECT!' : pick(['CLANG!', 'LOCKED!', 'UP!']), perfect ? PAL.mint : PAL.gold);
      const f = 392 * (1 - heavy() * 0.3); // a bell made of iron
      [[1, 1.3, 0.16], [2.76, 0.9, 0.11], [5.4, 0.5, 0.07], [8.93, 0.25, 0.04]].forEach(([m, d, v]) => audio.tone(f * m, d, { type: 'triangle', gain: v }));
      audio.tone(110, 0.35, { type: 'sine', gain: 0.35, slide: 42 }); audio.noise(0.09, { freq: 5200, gain: 0.3 }); audio.noise(0.2, { freq: 160, gain: 0.35, type: 'lowpass' });
      if (perfect) audio.tone(f * 4, 0.5, { type: 'sine', gain: 0.08, delay: 0.09 });
      const by = FLOOR - barUp; for (const s of [-1, 1]) puff(9, CX + s * 74, by, [PAL.gold, '#fff', PAL.coral], { v: 100, up: 110 }); puff(8, CX, FLOOR, ['#b5653f', PAL.cream], { sx: 14, v: 70, up: 30 });
      api.shake(0.3 + heavy() * 0.5); if (perfect || reps % 5 === 0) api.flash(); camShake = 0.2; dipV = -30;
    }
    function drop(why) {
      go('fall'); fails++; messy = 1; mode = 'oops'; line = why; barV = barUp < 36 ? -150 : -50; tilt = tilt || pick([-1, 1]) * 0.05; yell(why, PAL.coral);
      audio.tone(520, 0.4, { type: 'square', gain: 0.07, slide: 110 }); camShake = 0.1;
    }
    function end(w) { won = w; go('over'); newBest = reps > best; if (newBest) { best = reps; save.set('lift', best); } talk = w ? ['Nothing left to lift.', 'Finally, cardio.'] : split(pick(reps < 7 ? TALK.slice(0, 7) : TALK)); mode = 'idle';
      [52, 55, 59, 64].forEach((m, i) => audio.pluck(midi(w ? m + 5 : m - i % 2), { delay: i * 0.12, gain: 0.3 })); if (newBest) api.flash(); bits = []; dig = 0; }
    function split(s) { const o = ['']; for (const q of s.split(' ')) { const l = o[o.length - 1]; if ((l + ' ' + q).trim().length > 23) o.push(q); else o[o.length - 1] = (l + ' ' + q).trim(); } return o; }
    function music(dt) {
      if (phase === 'over') return; const bpm = phase === 'title' ? 88 : 96 + reps * 5; beat += dt * bpm / 30; if (beat < 1) return; beat -= 1; step = (step + 1) % 16;
      const root = [40, 40, 43, 38][step >> 2], hot = phase !== 'title';
      if (step % 4 === 0) audio.tone(120, 0.14, { type: 'sine', gain: 0.22, slide: 40 }); if (step % 4 === 2) audio.noise(0.08, { freq: 1700, gain: 0.09 }); if (hot && (reps > 2 || step & 1)) audio.noise(0.025, { freq: 8000, gain: 0.04 });
      if ([0, 3, 6, 8, 11, 13].includes(step)) audio.pluck(midi(root + (step === 6 ? 7 : step === 13 ? 10 : 0)), { dur: 0.4, gain: 0.17, drive: hot && reps > 4 ? 0.7 : 0 });
      if (reps > 8 && hot && step % 2 === 0) audio.tone(midi(root + 24 + (step % 8 ? 3 : 0)), 0.07, { gain: 0.03 });
    }
    function update(dt, input) {
      T += dt; const A = input.hit.a || input.hit.start; music(dt);
      if (stop > 0) { stop -= dt; return; }
      pt += dt; shoutT -= dt; ring = Math.max(0, ring - dt * 2.2); camShake = Math.max(0, camShake - dt);
      for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; b.l -= dt; } bits = bits.filter(b => b.l > 0);
      dipV += (-dip * 420 - dipV * 13) * dt; dip += dipV * dt; dip = clamp(dip, -4, 9);
      if (phase === 'title') { if (A) begin(); return; }
      if (phase === 'over') { if (A && pt > 0.6) begin(); return; }
      const h = heavy(), drift = n() > 5 ? Math.sin(T * 1.7) * Math.min(0.045, (n() - 5) * 0.006) : 0;
      if (phase === 'load' || phase === 'ready' || phase === 'lift') { z0 = zc + drift - zw / 2; z1 = zc + drift + zw / 2; if (z1 > 0.955) { z0 -= z1 - 0.955; z1 = 0.955; } }
      if (input.hit.a) armed = true;
      if (phase === 'load') {
        tilt *= 1 - Math.min(1, dt * 8);
        const need = THINGS[n() - 1].k === 'feather' ? 1.2 : 0.38;
        if (!landed && pt >= need) { landed = true; const th = THINGS[n() - 1], x = CX + th.dx, small = th.k === 'feather'; dipV = small ? 8 : 90 + h * 90;
          if (!small) { audio.tone(150 - h * 60, 0.22, { type: 'sine', gain: 0.35, slide: 45 }); audio.noise(0.1, { freq: 900, gain: 0.2 }); puff(6, x, FLOOR - 23 - Math.max(0, th.up), [PAL.cream, PAL.grey], { sx: 14, v: 50, up: 30 }); camShake = 0.06 + h * 0.1; api.shake(0.1 + h * 0.3); }
          if (th.k === 'cow') { audio.tone(196, 0.55, { type: 'sawtooth', gain: 0.07, slide: 130, delay: 0.1 }); } if (th.k === 'elephant') audio.tone(420, 0.5, { type: 'sawtooth', gain: 0.06, slide: 900, delay: 0.1 });
          if (th.k === 'scooter' || th.k === 'auto' || th.k === 'truck') for (const d of [0.1, 0.24]) audio.tone(th.k === 'truck' ? 233 : 440, 0.1, { gain: 0.06, delay: d }); if (th.k === 'server') for (let i = 0; i < 4; i++) audio.tone(880 + i * 220, 0.05, { gain: 0.04, delay: 0.1 + i * 0.07 });
        }
        if (landed && pt > need + 0.22) { go('ready'); if (reps === 0) line = fails ? 'Hold A. Again!' : 'HOLD A to push!'; }
      } else if (phase === 'ready') {
        if (armed && input.down.a) lift(); else if (!input.down.a) armed = false;
      } else if (phase === 'lift') {
        const v = p < 0.34 ? 1.3 : p < 0.56 ? 0.8 : 1; p += spd * v * dt; barUp = 23 + 23 * Math.min(1.2, p / zc);
        const inz = p >= z0 && p <= z1; if (inz && !wasIn) { wasIn = true; audio.tone(1318, 0.07, { gain: 0.07 }); if (reps < 3) line = 'LET GO!'; }
        tick -= dt; if (tick <= 0) { tick = 0.085; audio.tone(70 + p * 210 + rnd(-6, 6), 0.06, { type: 'sawtooth', gain: 0.03 + h * 0.03 }); if (Math.random() < 0.35 + h) puff(1 + Math.round(h * 2), CX + pick([-8, 8]), FLOOR - 36, PAL.sky, { v: 70, up: 70 }); if (h > 0.4) puff(1, CX, FLOOR, '#b5653f', { sx: 18, v: 20, up: 40 }); }
        const grace = 0.012 * spd; // thumbs are not metronomes
        if (p >= 1) { tilt = pick([-1, 1]) * 0.1; drop('TOO FAR!'); }
        else if (!input.down.a) {
          if (p >= z0 - grace && p <= z1 + grace) clang();
          else if (p > z1) { tilt = pick([-1, 1]) * 0.1; drop('TOO LATE!'); }
          else if (p < 0.22) { go('ready'); armed = false; line = 'HOLD it, bro!'; }
          else { go('sink'); mode = 'push'; line = saves ? 'SAVE IT! Hold A!' : 'Uh oh.'; audio.tone(300, 0.4, { type: 'triangle', gain: 0.12, slide: 120 }); }
        }
        if (phase === 'ready') p = 0;
      } else if (phase === 'sink') {
        p -= dt * (0.55 + pt * 1.6); barUp = 23 + 23 * Math.max(0, p / zc); tilt = Math.sin(pt * 17) * 0.07;
        if (input.hit.a && saves > 0) { saves--; wasIn = false; tilt = 0; lift(); line = 'THERE it is!'; dipV = 40; }
        else if (p <= 0) drop('TOO EARLY!');
      } else if (phase === 'lock') {
        barUp = 46 + Math.max(0, 1 - pt * 8) * 3;
        if (pt > 0.55) { barUp = 23 + 23 * clamp(1 - (pt - 0.55) / 0.13, 0, 1); }
        if (pt > 0.7) { dipV = 70; audio.noise(0.08, { freq: 240, gain: 0.25 }); if (reps >= THINGS.length) end(true); else load(); }
      } else if (phase === 'fall') {
        barV += 620 * dt; barUp -= barV * dt; dig = barV > 0 ? clamp(41 - barUp, 0, digMax) : 0; // head meets bar, bar wins
        if (barUp <= 41 - digMax) { barUp = 41 - digMax; dig = digMax; go('down'); holes = 1; dipV = 170; stop = 0.09; camShake = 0.35; api.shake(0.9); line = fails > 2 ? 'Ok. THAT was the one.' : pick(OOPS);
          audio.tone(95, 0.5, { type: 'sine', gain: 0.45, slide: 28 }); audio.noise(0.4, { freq: 220, gain: 0.45, type: 'lowpass' }); for (let i = 0; i < 4; i++) audio.noise(0.06, { freq: 2600 - i * 400, gain: 0.12, delay: 0.1 + i * 0.09 });
          puff(34, CX, FLOOR, ['#b5653f', '#6f3a33', PAL.cream], { sx: 16, v: 130, up: 150, big: 1 }); }
      } else if (phase === 'down') {
        tilt *= 1 - Math.min(1, dt * 5);
        if (pt > (fails > 2 ? 1.5 : 1.0)) { if (fails > 2) end(false); else { go('pop'); audio.tone(180, 0.18, { type: 'square', gain: 0.1, slide: 760 }); puff(14, CX, FLOOR, ['#b5653f', PAL.cream], { sx: 10, v: 90, up: 130 }); } }
      } else if (phase === 'pop') {
        const q = clamp(pt / 0.22, 0, 1); dig = digMax * (1 - q) - Math.sin(clamp((pt - 0.12) / 0.3, 0, 1) * Math.PI) * 9; barUp = 41 - digMax + (23 - 41 + digMax) * q + Math.max(0, -dig);
        if (pt > 0.45) { dig = 0; barUp = 23; dipV = 90; p = 0; saves = 1; wasIn = false; armed = false; tilt = 0; zc = rnd(0.76, 0.83); mode = 'idle'; go('ready'); line = 'Hair looks good. Again!'; audio.noise(0.08, { freq: 200, gain: 0.3 }); }
      }
    }
    /* ---------- drawing ---------- */
    function rig(g, count, x0, flex) { // the bar with everything on it; returns bar height function
      const y0 = FLOOR - barUp + dip * 0.5, sag = 1 + Math.min(9, count * 0.75) + dip * 0.8 + ring * Math.sin(T * 60) * 3 + flex;
      const yo = dx => y0 + sag * Math.max(0, (Math.abs(dx) - 14) / 70) ** 2 + tilt * dx;
      const sway = Math.sin(T * 3.1) * 0.8 + (phase === 'lift' ? Math.sin(T * 31) * heavy() * 1.4 : 0) + tilt * 30;
      const one = i => {
        const th = THINGS[i], falling = i === count - 1 && phase === 'load' && !landed;
        for (const s of th.two ? [-1, 1] : [1]) {
          const dx = th.dx * s; let y = yo(dx) - th.up - th.h, x = x0 + dx - th.w / 2 + (th.up > 0 ? sway * th.up / 45 : 0);
          if (th.back) y = y0 - th.up - th.h;
          if (falling) { if (th.k === 'feather') { const q = Math.min(1, pt / 1.2); y -= (1 - q) * 110; x += Math.sin(pt * 6) * 14 * (1 - q); } else y -= (1 - (pt / 0.38) ** 2) * (y + th.h + 10); }
          else if (phase === 'down') y -= Math.abs(Math.sin(pt * 13 + i * 1.7)) * Math.max(0, 5 - pt * 11);
          drawThing(g, th, Math.round(x), Math.round(y), T + i);
        }
      };
      for (let i = 0; i < count; i++) if (THINGS[i].back) one(i);
      for (let i = 0; i < count; i++) if (!THINGS[i].two && !THINGS[i].back && i < 16) one(i);
      for (let dx = -86; dx < 86; dx += 2) { const y = yo(dx); box(g, PAL.ink, x0 + dx, y - 2, 2, 5); box(g, STEEL, x0 + dx, y - 1, 2, 2); box(g, PAL.grey, x0 + dx, y + 1, 2, 1); }
      for (let i = 0; i < count; i++) if (THINGS[i].two) one(i);
      if (count > 16) return () => one(16);
      return null;
    }
    function hero(g, x, strain, mood) {
      const lvl = Math.round(clamp(strain, 0, 1) * 4), bob = Math.round(clamp(dip * 0.5, 0, 3)), bh = -barUp + dip * 0.5 - dig; PAL.skin = RED[lvl]; PAL.shade = RED2[lvl];
      g.save(); g.beginPath(); g.rect(0, 0, W, dig > 0 ? FLOOR + 1 : H); g.clip();
      const y = FLOOR + 1 + Math.round(dig), hy = phase === 'over' ? -13 : Math.min(-12, bh);
      drawSwapnil(g, x, y, { hands: phase === 'over' ? [[-9, -13], [9, -13]] : dig > 5 ? [[-14, -34], [14, -34]] : [[-14, hy], [14, hy]], mood, t: T, bob });
      const f = y - 35 + bob;
      if (messy) { box(g, HAIR, x - 6, f - 1, 6, 5); box(g, HAIR, x - 5, f + 4, 4, 3); box(g, HAIR, x + 1, f - 1, 3, 4); box(g, HAIR, x - 3, f + 7, 1, 2); box(g, '#5a2e33', x - 4, f, 1, 5); box(g, HAIR, x - 4, f - 8, 1, 3); box(g, HAIR, x + 3, f - 9, 1, 4); box(g, HAIR, x + 5, f - 7, 2, 2); }
      if (lvl > 2) { box(g, PAL.wine, x + 2, f + 1, 2, 1); box(g, PAL.wine, x + 3, f, 1, 1); if (Math.sin(T * 30) > 0) { box(g, WHITE, x - 13, f - 2, 2, 2); box(g, WHITE, x + 12, f - 4, 2, 2); } }
      g.restore(); PAL.skin = RED[0]; PAL.shade = RED2[0];
    }
    const Y = q => Math.round(146 - q * 118);
    function gauge(g) {
      const x = 7, on = p >= z0 && p <= z1 && phase === 'lift';
      box(g, PAL.ink, x - 2, 26, 17, 123); box(g, '#5b3f78', x, 28, 13, 119); box(g, PAL.wine, x, 28, 13, Y(z1) - 28);
      const f = Y(clamp(p, 0, 1)); if (p > 0) box(g, on ? '#fff' : PAL.gold, x, f, 13, 147 - f);
      box(g, on ? '#6dff8f' : '#3fc46a', x, Y(z1), 13, Math.max(3, Y(z0) - Y(z1))); box(g, '#fff', x, Y(z1), 13, 1); box(g, '#fff', x, Math.max(Y(z1) + 3, Y(z0)), 13, 1);
      const j = phase === 'lift' ? Math.round(Math.sin(T * 50) * heavy()) : 0; // marker
      box(g, PAL.ink, x - 2, f - 2, 19, 5); box(g, '#fff', x - 1, f - 1, 17, 3); for (let i = 0; i < 5; i++) { box(g, PAL.ink, x + 16 + i + j, f - 5 + i, 2, 11 - i * 2); if (i) box(g, PAL.gold, x + 16 + 4 - i + j + 1, f - i + 1, 1, i * 2 - 1); }
    }
    function big(g, s, y, c, sc = 2) { const w = s.length * 8 * sc; box(g, PAL.ink, CX - w / 2 - 6, y - 5, w + 11, 8 * sc + 9); box(g, c, CX - w / 2 - 6, y - 5, w + 11, 1); box(g, c, CX - w / 2 - 6, y + 8 * sc + 3, w + 11, 1); text(g, s, CX, y, { font: 'big', scale: sc, align: 'center', color: c }); }
    function draw(g) {
      if (phase === 'title') {
        room(g, T, 0, false); const q = (Math.sin(T * 2.2) + 1) / 2; barUp = 23 + 23 * q; tilt = Math.sin(T * 2.2 + 1) * 0.02;
        const o = rig(g, 2, CX, 0); hero(g, CX, q, q > 0.85 ? 'happy' : 'strain'); drawBro(g, 221, 176, T, 'push');
        box(g, PAL.ink, 0, 10, W, 48); text(g, 'ONE MORE REP', CX, 16, { font: 'big', scale: 2, align: 'center', color: PAL.gold, shadow: PAL.wine });
        text(g, 'Hold A to push. Let go in green.', CX, 38, { align: 'center', color: PAL.cream });
        if (T % 1 < 0.7) big(g, 'A TO START', 164, PAL.mint, 1); return;
      }
      if (phase === 'over') { over(g); return; }
      g.save(); if (camShake > 0) g.translate(Math.round(Math.sin(T * 90) * camShake * 14), Math.round(Math.cos(T * 71) * camShake * 12));
      const count = n() - (phase === 'lock' ? 1 : 0), h = heavy();
      room(g, T, Math.max(reps, fails * 3), count > 9 && (count > 10 || landed));
      if (holes) { box(g, PAL.ink, CX - 13, FLOOR, 26, 3); box(g, PAL.ink, CX - 10, FLOOR + 3, 21, 2); }
      const strain = phase === 'lift' || phase === 'sink' ? 0.15 + p * 0.55 + h * 0.5 : phase === 'lock' ? 0.3 + h * 0.4 : phase === 'fall' ? 0.6 : h * 0.4;
      const sh = phase === 'lift' || phase === 'sink' ? Math.round(Math.sin(T * 47) * (0.4 + h * 1.1 + p * 0.3)) : 0;
      const top = rig(g, count, CX + sh, phase === 'lift' ? h * 2 : 0);
      hero(g, CX + sh, strain, phase === 'lift' || phase === 'sink' ? 'strain' : phase === 'lock' ? (pt < 0.12 ? 'strain' : 'smug') : phase === 'fall' ? 'shock' : phase === 'down' ? 'sad' : h > 0.45 ? 'shock' : 'happy');
      if (top) top();
      if (phase === 'down') for (let i = 0; i < 4; i++) { const a = T * 5 + i * 1.57; box(g, PAL.gold, CX + Math.cos(a) * 21, FLOOR - 9 + Math.sin(a) * 4, 3, 1); box(g, PAL.gold, CX + Math.cos(a) * 21 + 1, FLOOR - 10 + Math.sin(a) * 4, 1, 3); }
      for (const b of bits) box(g, b.c, b.x, b.y, b.s, b.s);
      drawBro(g, 221, 176, T, mode); g.restore();
      if (phase === 'lock' && pt < 0.06) { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.2; for (let r = 62; r < 104; r += 3) box(g, WHITE, CX + Math.cos(a) * r, FLOOR - 46 + Math.sin(a) * r * 0.7, 3, 2); } }
      gauge(g); if (line) say(g, line);
      box(g, PAL.ink, 0, 0, W, 17); text(g, 'REPS ' + reps, 6, 0, { color: PAL.gold });
      text(g, phase === 'load' && pt < 1 ? '+ ' + THINGS[n() - 1].n : weigh(count), 124, 0, { align: 'center', color: phase === 'load' ? PAL.mint : PAL.cream });
      for (let i = 0; i < 3; i++) { const x = 203 + i * 12, dead = i < fails; if (dead) for (let k = 0; k < 8; k++) { box(g, PAL.red, x + k, 4 + k, 2, 1); box(g, PAL.red, x + 7 - k, 4 + k, 2, 1); } else { box(g, PAL.grey, x, 7, 9, 2); box(g, PAL.mint, x, 4, 3, 8); box(g, PAL.mint, x + 6, 4, 3, 8); } }
      if (shoutT > 0 && count > 8) big(g, shout, 24, shoutC, 1); // the pile needs the headroom
      else if (shoutT > 0) big(g, shout, 26 - Math.round(Math.max(0, shoutT - 0.65) * 40), shoutC);
      else if (phase === 'lift' && reps < 2 && p >= z0 && p <= z1) big(g, 'LET GO!', 26, PAL.mint);
    }
    function over(g) {
      room(g, T, reps, reps > 9); box(g, PAL.ink, 8, 6, 224, 92); box(g, PAL.gold, 8, 6, 224, 2); box(g, PAL.gold, 8, 96, 224, 2);
      text(g, won ? 'GYM CLOSED' : 'SET OVER', 18, 14, { font: 'big', color: won ? PAL.mint : PAL.coral });
      text(g, reps + (reps === 1 ? ' REP' : ' REPS'), 18, 28, { font: 'big', scale: 2, color: PAL.gold }); text(g, newBest ? 'NEW BEST!' : 'BEST ' + best, 222, 12, { align: 'right', color: newBest && T % 0.6 < 0.3 ? '#fff' : PAL.mint });
      text(g, 'Heaviest thing lifted:', 18, 48, { color: STEEL }); const th = reps ? THINGS[Math.min(reps, 16) - 1] : null; text(g, th ? th.n : 'his own expectations', 18, 60, { color: PAL.cream });
      text(g, reps ? 'Total: ' + weigh(reps) : 'Total: 0 kg', 18, 76, { color: STEEL });
      if (th) { const bigOne = th.k === 'moon'; if (bigOne) { g.save(); g.beginPath(); g.rect(178, 28, 54, 66); g.clip(); drawThing(g, th, 166, 12, T); g.restore(); } else drawThing(g, th, Math.round(200 - th.w / 2), Math.round(68 - th.h / 2), T); }
      hero(g, 32, 0.4, won ? 'smug' : 'sad');
      const w = Math.max(...talk.map(l => l.length)) * 7 + 12, hh = talk.length * 12 + 7; // his line
      box(g, PAL.ink, 53, 109, w + 2, hh + 2); box(g, PAL.cream, 54, 110, w, hh); box(g, PAL.ink, 48, 118, 6, 6); box(g, PAL.cream, 49, 119, 6, 4); talk.forEach((l, i) => text(g, l, 60, 111 + i * 12, { color: PAL.ink }));
      if (pt > 0.6 && T % 1 < 0.75) big(g, 'A: AGAIN', 164, PAL.mint, 1);
    }
    return { update, draw, stop() { PAL.skin = RED[0]; PAL.shade = RED2[0]; bits = []; },
      peek: () => ({ phase, p, z0, z1, zc: (z0 + z1) / 2, spd, reps, fails, saves }), // for tests
      skip: k => { reps = k; load(); } };
  },
};
