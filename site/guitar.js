// Play the console with a real guitar: six open strings are six controls, and bending a held note works the whammy bar.
// Everything is worked out in the page. No sound is recorded or sent anywhere.
export const STRINGS = [ // open string, midi note, control
  ['E', 40, 'left'], ['A', 45, 'down'], ['D', 50, 'up'], ['G', 55, 'right'], ['B', 59, 'a'], ['e', 64, 'b'],
];
/** Pitch of a mono buffer in Hz, or 0. Normalised autocorrelation, first strong peak. */
export function pitch(b, sr) {
  const lo = Math.floor(sr / 700), hi = Math.min(Math.ceil(sr / 74), b.length >> 1), n = b.length - hi, c = new Float32Array(hi + 2);
  let best = 0;
  for (let l = lo; l <= hi; l++) { let ac = 0, e = 0; for (let i = 0; i < n; i += 2) { const x = b[i], y = b[i + l]; ac += x * y; e += x * x + y * y; } c[l] = e ? 2 * ac / e : 0; if (c[l] > best) best = c[l]; }
  if (best < .72) return 0;
  for (let l = lo + 1; l < hi; l++) if (c[l] > best * .93 && c[l] >= c[l - 1] && c[l] >= c[l + 1]) { const d = c[l - 1] - 2 * c[l] + c[l + 1]; return sr / (l + (d ? .5 * (c[l - 1] - c[l + 1]) / d : 0)); }
  return 0;
}
export const stringFor = m => m < 42.5 ? 0 : m < 47.5 ? 1 : m < 52.5 ? 2 : m < 57 ? 3 : m < 61.5 ? 4 : 5;
/** Feed it the latest ~45 ms of sound every frame; read .string (-1 for none) and .bend. */
export class Tracker {
  string = -1; bend = 0; avg = 0; peak = 0; wait = 0; m0 = 0; level = 0; hits = 0; lock = 0; past = []; off = 0;
  feed(b, sr, dt) {
    let s = 0; const from = b.length - Math.floor(sr * .012); for (let i = from; i < b.length; i++) s += b[i] * b[i]; const r = this.level = Math.sqrt(s / (b.length - from));
    this.lock -= dt; const before = this.past.length ? Math.min(...this.past) : 0; this.past.push(r); if (this.past.length > 4) this.past.shift();
    if (r > .012 && r > before * 1.3 && r > this.avg * 1.12 && this.wait <= 0 && this.lock <= 0) { this.lock = .11; this.wait = .042; this.peak = r; this.tries = 0; }
    this.avg += (r - this.avg) * Math.min(1, dt * 14);
    if (this.wait > 0) {
      this.peak = Math.max(this.peak, r); this.wait -= dt;
      if (this.wait <= 0) { const f = pitch(b, sr); if (f) { this.m0 = 69 + 12 * Math.log2(f / 440); this.string = stringFor(this.m0); this.bend = 0; this.off = 0; this.hits++; } else if (this.tries++ < 3) this.wait = .012; }
    } else if (this.string >= 0) {
      if (r < Math.max(.006, this.peak * .22)) { this.string = -1; this.bend = 0; }
      else { const f = pitch(b, sr); if (f) { let d = 69 + 12 * Math.log2(f / 440) - this.m0;
        // a jump to another string without a clear attack is a new note
        if (Math.abs(d) > 3.4 && Math.abs(Math.abs(d) - 12) > .6) { if (++this.off > 2 && this.lock <= 0) { this.m0 += d; this.string = stringFor(this.m0); this.off = 0; this.hits++; } d = 0; } else this.off = 0; if (Math.abs(d) > 5) d = 0; const v = Math.abs(d) < .3 ? 0 : Math.max(-1, Math.min(1, d / 2)); this.bend += (v - this.bend) * .4; } }
    }
  }
}
export class Guitar {
  on = false; tr = new Tracker();
  async start() {
    const media = navigator.mediaDevices; if (!media?.getUserMedia) throw new Error('none');
    this.stream = await media.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    this.ac = new AudioContext(); await this.ac.resume(); this.an = this.ac.createAnalyser(); this.an.fftSize = 2048; this.ac.createMediaStreamSource(this.stream).connect(this.an);
    this.buf = new Float32Array(2048); this.tr = new Tracker(); this.on = true;
  }
  stop() { this.on = false; this.stream?.getTracks().forEach(t => t.stop()); this.ac?.close().catch(() => {}); this.tr.string = -1; this.tr.bend = 0; }
  poll(dt) { if (this.on) { this.an.getFloatTimeDomainData(this.buf); this.tr.feed(this.buf, this.ac.sampleRate, dt); } }
}
