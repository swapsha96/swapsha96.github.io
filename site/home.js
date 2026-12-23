// What the screen shows with no cartridge in: Tiny Swapnil at home, on India time.
import { W, H, PAL, text, bubble, drawSwapnil, audio } from './os.js';
const LINES = {
  sleep: ['Five more minutes.', 'zzz... null pointer... zzz', 'It is the middle of the night here.'],
  lift: ['Up before the sun. Regretting it.', 'One more rep. I lied, two.', 'Poke me again, I drop this.'],
  type: ['Works on my machine.', 'I touched nothing. It broke.', 'This is a very important meeting.'],
  guitar: ['This one is called "again, slower".', 'Anyway, here is the same riff.', 'The neighbours love it. Probably.'],
  play: ['Just one more level.', 'I am not Batman. Prove it.', 'You could be playing too.'],
};
const doing = h => h < 5 ? 'sleep' : h < 9 ? 'lift' : h < 18 ? 'type' : h < 22 ? 'guitar' : 'play';
const NOW = { sleep: 'asleep', lift: 'lifting', type: 'working', guitar: 'playing guitar', play: 'gaming' };
export default {
  start(api) {
    let t = 0, x = 120, walk = 0, flip = false, say = '', sayT = 0, n = 0, poke = 0, clock = null, clockT = 0, nudge = 2.5;
    const read = () => { const d = new Date(Date.now() + 330 * 60000); clock = { h: d.getUTCHours(), m: d.getUTCMinutes() }; };
    read(); const force = api.hour; if (force != null) clock = { h: force, m: 0 };
    return {
      get act() { return doing(clock.h); },
      update(dt, i) {
        t += dt; clockT += dt; if (clockT > 10 && force == null) { clockT = 0; read(); }
        const act = doing(clock.h), dir = (i.down.right ? 1 : 0) - (i.down.left ? 1 : 0);
        walk = dir && act !== 'sleep' ? 1.5 : Math.max(0, walk - dt);
        if (dir && act !== 'sleep') { x = Math.max(34, Math.min(206, x + dir * 58 * dt)); flip = dir < 0; } else if (!walk) x += (120 - x) * Math.min(1, dt * 3);
        sayT -= dt; poke = Math.max(0, poke - dt * 4); nudge -= dt;
        if (i.hit.a) { say = LINES[act][n++ % 3]; sayT = 2.6; poke = 1; audio.tone(300 + n % 3 * 60, .06, { slide: 520 }); }
        if (i.hit.b) { say = 'That button does nothing here.'; sayT = 2.2; audio.tone(200, .08, { slide: 120 }); }
        if (nudge < 0 && sayT <= 0) { say = 'Push a cartridge in. I am bored.'; sayT = 3; nudge = 14; }
      },
      draw(g) {
        const R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(a, b, w, h); };
        const { h, m } = clock, act = doing(h), night = h < 6 || h >= 19, dusk = h === 18 || h === 6;
        const wall = act === 'sleep' ? '#2a1838' : night ? '#4b2450' : '#8c4a63', wall2 = act === 'sleep' ? '#241431' : night ? '#43204a' : '#824460';
        R(wall, 0, 0, W, 132); for (let i = 0; i < W; i += 16) R(wall2, i, 0, 8, 132);
        R(act === 'sleep' ? '#1c1029' : '#6b3a2e', 0, 132, W, 48); for (let i = 0; i < 3; i++) R(act === 'sleep' ? '#150b20' : '#58301f', 0, 143 + i * 13, W, 1);
        R(PAL.ink, 0, 130, W, 2);
        // window
        R(PAL.ink, 17, 27, 58, 48); R(night ? '#142a52' : dusk ? '#ff7a59' : '#6fc7e8', 20, 30, 52, 42);
        if (night) { for (const [a, b, k] of [[26, 36, 1], [38, 45, 2], [50, 35, 3], [31, 56, 4], [44, 60, 5]]) if (Math.sin(t * 2 + k * 2) > -.6) R(PAL.cream, a, b, 1, 1); R(PAL.cream, 57, 36, 8, 8); R('#142a52', 55, 35, 6, 6); }
        else { R(PAL.gold, 54, 36, 9, 9); const c = Math.round(t * 2) % 70; g.save(); g.beginPath(); g.rect(20, 30, 52, 42); g.clip(); R(PAL.cream, 8 + c, 48, 14, 4); R(PAL.cream, 11 + c, 45, 7, 3); g.restore(); }
        R(PAL.ink, 45, 30, 2, 42); R(PAL.ink, 20, 50, 52, 2); R('#6b3a2e', 14, 74, 64, 4);
        // poster: a bat that is clearly an engineer
        R(PAL.cream, 170, 26, 44, 50); R(PAL.gold, 173, 29, 38, 30); R(PAL.ink, 180, 42, 24, 5); R(PAL.ink, 178, 44, 4, 6); R(PAL.ink, 202, 44, 4, 6); R(PAL.ink, 188, 37, 8, 12); R(PAL.ink, 188, 35, 2, 3); R(PAL.ink, 194, 35, 2, 3); R('#fff', 189, 40, 2, 1); R('#fff', 193, 40, 2, 1);
        text(g, 'maybe', 192, 60, { align: 'center', color: PAL.wine });
        // amp, dumbbell
        R(PAL.ink, 187, 100, 38, 34); R('#6d5a72', 189, 102, 34, 30); R('#2b1a33', 191, 109, 30, 21); for (let i = 0; i < 4; i++) R(i ? PAL.cream : PAL.red, 193 + i * 7, 104, 3, 3);
        for (let i = 0; i < 5; i++) R('#3d2947', 192, 111 + i * 4, 28, 1);
        if (act !== 'lift') { R('#2b1a33', 14, 150, 7, 13); R('#2b1a33', 38, 150, 7, 13); R(PAL.grey, 21, 155, 17, 3); }
        // rug
        R(PAL.wine, 70, 150, 100, 16); R(PAL.red, 74, 152, 92, 12); R(PAL.gold, 80, 157, 80, 2);
        const hop = Math.round(Math.sin(poke * Math.PI) * 5), y = 160 - hop;
        if (act === 'sleep') {
          R(PAL.ink, 76, 128, 92, 32); R('#7b4a2f', 78, 124, 5, 38); R('#7b4a2f', 162, 134, 5, 28); R(PAL.cream, 83, 134, 24, 10);
          g.save(); g.beginPath(); g.rect(76, 96, 60, 48); g.clip(); drawSwapnil(g, 97, 172 - hop, { mood: poke ? 'angry' : 'sleep', t }); g.restore();
          R(PAL.teal, 83, 143, 80, 15); R(PAL.mint, 83, 143, 80, 3); const zz = (t % 3) / 3; if (!poke) text(g, 'z', 116 + zz * 12, 122 - zz * 24, { color: PAL.mint }); if (!poke) text(g, 'Z', 124 + ((t + 1.5) % 3) / 3 * 12, 122 - ((t + 1.5) % 3) / 3 * 26, { color: PAL.mint });
        } else if (walk > 0) drawSwapnil(g, x, y, { pose: 'walk', t, flip, mood: 'happy' });
        else if (act === 'lift') {
          const k = (Math.sin(t * 2.2) + 1) / 2, hy = -23 - 21 * k, hh = drawSwapnil(g, x, y, { pose: 'lift', hands: [[-12, hy], [12, hy]], t, mood: k > .3 && k < .9 ? 'strain' : 'smug' });
          const by = hh[0][1]; R(PAL.grey, x - 38 | 0, by - 1, 76, 2); R(PAL.ink, (x | 0) - 36, by - 11, 6, 22); R(PAL.ink, (x | 0) + 30, by - 11, 6, 22); R(PAL.red, (x | 0) - 34, by - 9, 2, 18); R(PAL.red, (x | 0) + 32, by - 9, 2, 18);
        } else if (act === 'guitar') { const s = Math.sin(t * 9) * 3; drawSwapnil(g, x, y, { pose: 'guitar', t, mood: poke ? 'shock' : 'happy', hands: [[-12, -19], [4, -13 + s]] }); const q = t % 2 / 2; R(PAL.gold, 146 + q * 14 | 0, 128 - q * 34 | 0, 3, 3); R(PAL.gold, 148 + q * 14 | 0, 120 - q * 34 | 0, 1, 9); }
        else {
          drawSwapnil(g, x, y, { pose: 'type', t, mood: poke ? 'angry' : act === 'type' ? 'smug' : 'happy', hands: [[-5, -15 + (Math.sin(t * 17) > 0 ? 1 : 0)], [6, -15 + (Math.sin(t * 21) > 0 ? 1 : 0)]] });
          const lx = x | 0; if (act === 'type') { R(PAL.ink, lx - 24, y - 12, 48, 3); R(PAL.ink, lx - 22, y - 9, 3, 12); R(PAL.ink, lx + 19, y - 9, 3, 12); R(PAL.grey, lx - 9, y - 14, 18, 2); } else { R(PAL.cream, lx - 6, y - 16, 12, 5); R(PAL.red, lx + 3, y - 15, 2, 2); }
        }
        // status strip
        R(PAL.ink, 0, 0, W, 17);
        text(g, 'Swapnil is ' + NOW[act], 6, 0, { color: PAL.cream }); text(g, String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ' IST', 235, 0, { align: 'right', color: PAL.gold });
        if (sayT > 0) bubble(g, say, act === 'sleep' ? 100 : x, act === 'sleep' ? 104 : y - 46 - (act === 'lift' ? 12 : 0), 150);
      },
      stop() {},
    };
  },
};
