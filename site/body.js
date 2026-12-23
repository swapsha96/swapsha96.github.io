// The physical console: geometry, materials, stickers. Units: the body is 7.2 wide and 11 tall, front faces +z.
import * as THREE from 'three';
import { THEMES } from './themes.js';
const V2 = (x, y) => new THREE.Vector2(x, y);

/** A rounded slab from any counter-clockwise outline, with exact normals on the bevel. */
export function slab(pts, depth, r, seg = 7, dome = 0) {
  const n = pts.length, nor = pts.map((p, i) => {
    const a = p.clone().sub(pts[(i + n - 1) % n]).normalize(), b = pts[(i + 1) % n].clone().sub(p).normalize(), t = a.add(b).normalize();
    return V2(t.y, -t.x);
  });
  const pos = [], nrm = [], uv = [], idx = [], rings = [];
  for (let j = 0; j <= seg; j++) rings.push([Math.PI / 2 * (1 - j / seg), -1]);
  for (let j = 0; j <= seg; j++) rings.push([Math.PI / 2 * j / seg, 1]);
  for (const [a, s] of rings) for (let i = 0; i < n; i++) {
    const k = r * (1 - Math.cos(a));
    pos.push(pts[i].x - nor[i].x * k, pts[i].y - nor[i].y * k, s * (depth / 2 - r + r * Math.sin(a)));
    nrm.push(nor[i].x * Math.cos(a), nor[i].y * Math.cos(a), s * Math.sin(a)); uv.push(0, 0);
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; idx.push(a, b, d, a, d, c); }
  const inner = pts.map((p, i) => V2(p.x - nor[i].x * r, p.y - nor[i].y * r)), tri = THREE.ShapeUtils.triangulateShape(inner, []);
  if (dome) { // flat faces that light like a gently carved top
    for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = pos[i * 3] / 8 + .5; uv[i * 2 + 1] = pos[i * 3 + 1] / 12 + .5; }
    const K = [1, .94, .86, .74, .6, .45, .3, .15, .001];
    for (const s of [1, -1]) { const o = pos.length / 3; K.forEach((k, j) => inner.forEach(p => { const x = p.x * k, y = p.y * k, d = j ? dome : 0, l = Math.hypot(x / 3.6 * d, y / 5.6 * d, 1); pos.push(x, y, s * depth / 2); nrm.push(x / 3.6 * d / l, y / 5.6 * d / l, s / l); uv.push(x / 8 + .5, y / 12 + .5); }));
      for (let j = 0; j < K.length - 1; j++) for (let i = 0; i < n; i++) { const a = o + j * n + i, b = o + j * n + (i + 1) % n, c = a + n, d = b + n; s > 0 ? idx.push(a, b, d, a, d, c) : idx.push(a, d, b, a, c, d); } }
  } else for (const s of [1, -1]) { const o = pos.length / 3; for (const p of inner) { pos.push(p.x, p.y, s * depth / 2); nrm.push(0, 0, s); uv.push(p.x, p.y); } for (const [a, b, c] of tri) s > 0 ? idx.push(o + a, o + b, o + c) : idx.push(o + a, o + c, o + b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
/** Rounded rectangle outline; r may be [topLeft, topRight, bottomRight, bottomLeft]. */
export function rr(w, h, r, seg = 12) {
  const [tl, tr, br, bl] = Array.isArray(r) ? r : [r, r, r, r], x = w / 2, y = h / 2, out = [];
  for (const [cx, cy, q, a0] of [[x - br, -y + br, br, -Math.PI / 2], [x - tr, y - tr, tr, 0], [-x + tl, y - tl, tl, Math.PI / 2], [-x + bl, -y + bl, bl, Math.PI]])
    for (let i = 0; i <= seg; i++) { const a = a0 + Math.PI / 2 * i / seg; out.push(V2(cx + Math.cos(a) * q, cy + Math.sin(a) * q)); }
  return out;
}
const spline = (p, n = 140) => { const c = new THREE.CatmullRomCurve3(p.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal'); return c.getSpacedPoints(n).slice(0, n).map(v => V2(v.x, v.y)); };

function decal(w, h, px, draw) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px);
  const g = c.getContext('2d'); g.scale(px, px); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .45, polygonOffset: true, polygonOffsetFactor: -2 }));
}
const say = (g, s, x, y, size, font, color) => { const [, wt = '', fam] = font.match(/^(\d+ )?(.*)$/); g.save(); g.translate(x, y); g.scale(.01, .01); g.font = `${wt}${size * 100}px ${fam}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); };

export function studio(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color('#0d2b33');
  const box = (x, y, z, w, h, k, c = '#ffffff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(-4, 9, 7, 9, 3.2, 9, '#fff4e2'); box(-10, 1, 3, 2, 10, 6, '#dff6ff'); box(10, 2, 1, 1.4, 9, 7, '#ffe0c4'); box(4, -9, 5, 9, 2, 1.6, '#7fd8d0'); box(0, 3, -10, 10, 3, 4); box(-3, 4, 11, 9, 5, 1.5, '#fff1e0'); box(6, -3, 11, 4, 7, .7, '#bfeaf0');
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .025).texture; p.dispose(); return t;
}

export function buildConsole(screenTex) {
  const root = new THREE.Group(), F = .85, hits = [], parts = {};
  const M = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .4, ...o });
  const lacquer = M(THEMES[0].body, { metalness: .5, roughness: .34, clearcoat: 1, clearcoatRoughness: .03 });
  const guard = M(THEMES[0].guard, { roughness: .32, clearcoat: .6, clearcoatRoughness: .12 });
  const chrome = M('#e6ebee', { metalness: 1, roughness: .1 }), black = M('#141016', { roughness: .3, clearcoat: .7, clearcoatRoughness: .1 }), matte = M('#0b080d', { roughness: .8 });
  const cream = M('#fbe9c6', { roughness: .28, clearcoat: .8, clearcoatRoughness: .08 }), capA = M('#f1dfb4', { roughness: .24, clearcoat: 1, clearcoatRoughness: .05 }), capB = capA.clone(), knobM = capA.clone(), padM = M('#2a2430', { roughness: .3, clearcoat: .8, clearcoatRoughness: .1 }), inks = {}, prints = [];
  const add = (geo, mat, x = 0, y = 0, z = 0, p = root) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  const hit = (geo, k, x, y, z) => { const m = add(geo, new THREE.MeshBasicMaterial({ visible: false }), x, y, z); m.userData.k = k; hits.push(m); return m; };

  // body: a gentle guitar waist, heavier at the bottom
  const outline = spline([[-2.2, 5.5], [-3.25, 5.1], [-3.6, 4], [-3.55, 1.6], [-3.38, -.4], [-3.55, -2.6], [-3.6, -4.1], [-2.95, -5.25], [-1.4, -5.6], [1.4, -5.6], [2.95, -5.25], [3.6, -4.1], [3.55, -2.6], [3.38, -.4], [3.55, 1.6], [3.6, 4], [3.25, 5.1], [2.2, 5.5]], 220);
  const shell = add(slab(outline, 1.7, .46, 12, .42), lacquer); shell.userData.k = 'body'; hits.push(shell);

  // three-ply pickguard that curls round the A and B buttons
  const g0 = [[-2.4, 5], [-3.02, 4.6], [-3.08, 2.6], [-2.98, .5], [-2.5, -.08], [-1.2, -.2], [-.2, -.6], [.1, -1.5], [.12, -2.6], [.75, -3.35], [1.8, -3.45], [2.75, -2.95], [3, -2], [2.92, -.4], [3.04, 2.6], [3, 4.6], [2.4, 5], [0, 5.06]];
  add(slab(spline(g0, 200), .06, .02, 3), black, 0, 0, F + .02); const gm = add(slab(spline(g0.map(([x, y]) => [x * .985, y * .988 + .02]), 200), .08, .03, 3), guard, 0, 0, F + .06);
  const G = F + .1, screw = new THREE.SphereGeometry(.085, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, .55);
  for (const [x, y] of [[-2.86, 4.35], [2.86, 4.35], [2.78, -.35], [-2.72, .28], [2.2, -3.08], [.32, -2.75]]) { add(screw, chrome, x, y, G); const s = add(new THREE.BoxGeometry(.11, .018, .01), matte, x, y, G + .047); s.rotation.z = x * 3 + y; }

  // screen
  add(slab(rr(5.86, 4.66, .42), .22, .08), black, 0, 2.55, G + .02);
  const lcd = new THREE.ShaderMaterial({
    uniforms: { map: { value: screenTex }, bend: { value: 0 }, t: { value: 0 }, on: { value: 1 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform float bend,t,on;varying vec2 u;
      void main(){vec2 p=u;p.x+=sin(p.y*17.+t*21.)*bend*.022;p.y+=sin(p.x*9.+t*15.)*bend*.012;
      vec2 res=vec2(240.,180.),q=p*res,w=max(fwidth(q),1e-4),m=floor(q+.5),s=(m+clamp((q-m)/w,-.5,.5))/res;
      vec3 c;float a=bend*.006;c.r=texture2D(map,s+vec2(a,0.)).r;c.g=texture2D(map,s).g;c.b=texture2D(map,s-vec2(a,0.)).b;
      float px=1./max(w.x,w.y);float grid=smoothstep(2.4,4.5,px)*.10;vec2 e=abs(fract(q)-.5);c*=1.-grid*smoothstep(.36,.5,max(e.x,e.y));
      if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)c=vec3(.01);
      float v=smoothstep(1.05,.35,length((u-.5)*vec2(1.,.9)));c*=mix(.86,1.06,v)*on;
      gl_FragColor=vec4(c*1.18,1.);
      #include <colorspace_fragment>
      }`,
  });
  add(new THREE.PlaneGeometry(5.2, 3.9), lcd, 0, 2.6, G + .14);
  const glass = add(new THREE.PlaneGeometry(5.3, 4), new THREE.MeshPhysicalMaterial({ color: '#000', transparent: true, opacity: .05, roughness: .04, metalness: 0, envMapIntensity: .55, clearcoat: 1, clearcoatRoughness: .02 }), 0, 2.6, G + .155); glass.renderOrder = 2;
  const led = add(new THREE.SphereGeometry(.06, 16, 12), new THREE.MeshBasicMaterial({ color: '#ff3b4e' }), 2.52, .38, G + .13);

  // D-pad, on the lacquer
  const a = .36, b = 1.06, cross = [[a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a], [-a, -b]], cp = [];
  cross.forEach(([x, y], i) => { const P = cross[(i + 11) % 12], N = cross[(i + 1) % 12], q = .13, u = (A, B) => { const d = Math.hypot(A[0] - B[0], A[1] - B[1]); return [B[0] + (A[0] - B[0]) * q / d, B[1] + (A[1] - B[1]) * q / d]; }, s = u(P, [x, y]), e = u(N, [x, y]); for (let k = 0; k <= 5; k++) { const f = k / 5; cp.push(V2((1 - f) ** 2 * s[0] + 2 * f * (1 - f) * x + f * f * e[0], (1 - f) ** 2 * s[1] + 2 * f * (1 - f) * y + f * f * e[1])); } });
  const well = add(new THREE.CylinderGeometry(1.3, 1.3, .04, 64).rotateX(Math.PI / 2), matte, -1.72, -2.05, F); add(new THREE.TorusGeometry(1.3, .045, 12, 72), chrome, -1.72, -2.05, F + .01);
  const pad = parts.pad = new THREE.Group(); pad.position.set(-1.72, -2.05, F + .17); root.add(pad); add(slab(cp, .34, .09, 5), padM, 0, 0, 0, pad);
  const dot = new THREE.CylinderGeometry(.085, .085, .02, 24).rotateX(Math.PI / 2); for (const [x, y] of [[0, .72], [0, -.72], [.72, 0], [-.72, 0]]) add(dot, cream, x, y, .168, pad);
  hit(new THREE.CylinderGeometry(1.4, 1.4, .5, 24).rotateX(Math.PI / 2), 'pad', -1.72, -2.05, F + .2);

  // A and B: big candy tops with chrome rings
  const top = new THREE.LatheGeometry([[0, .3], [.3, .29], [.5, .25], [.58, .17], [.6, .05], [.6, -.2]].map(p => V2(...p)).reverse(), 48).rotateX(Math.PI / 2);
  for (const [k, x, y, mat, ink] of [['a', 2.12, -1.28, capA, '#fff'], ['b', 1.0, -2.38, capB, '#fff']]) {
    add(new THREE.CylinderGeometry(.66, .66, .03, 48).rotateX(Math.PI / 2), matte, x, y, G); add(new THREE.TorusGeometry(.68, .06, 14, 56), chrome, x, y, G + .02);
    const p = parts[k] = new THREE.Group(); p.position.set(x, y, G + .12); root.add(p); add(top, mat, 0, 0, 0, p);
    const d = decal(.7, .7, 220, g => say(g, k.toUpperCase(), .35, .37, .46, '700 "Familjen Grotesk"', ink)); d.position.z = .302; p.add(d); inks[k] = d.material;
    hit(new THREE.CylinderGeometry(.8, .8, .5, 24).rotateX(Math.PI / 2), k, x, y, G + .2);
  }
  // start: a little chrome pill
  const st = parts.start = new THREE.Group(); st.position.set(-1.72, -3.66, F + .05); root.add(st); add(slab(rr(1, .3, .149), .2, .07, 5), chrome, 0, 0, 0, st);
  const stl = decal(1, .26, 160, g => say(g, 'start', .5, .13, .23, '600 "Familjen Grotesk"', '#fff')); prints.push(stl.material); stl.position.set(-1.72, -3.99, F + .005); root.add(stl);
  hit(new THREE.BoxGeometry(1.4, .6, .4), 'start', -1.72, -3.66, F + .1);

  // the speaker is a single-coil pickup
  const pk = new THREE.Group(), hum = new THREE.Group(), pole = new THREE.CylinderGeometry(.1, .1, .05, 24).rotateX(Math.PI / 2), pole2 = new THREE.CylinderGeometry(.075, .075, .05, 20).rotateX(Math.PI / 2);
  for (const q of [pk, hum]) { q.position.set(-.98, -4.72, F); q.rotation.z = .1; root.add(q); }
  add(slab(rr(2.9, .56, .279), .3, .09), cream, 0, 0, .04, pk); for (let i = 0; i < 6; i++) add(pole, chrome, -1.05 + i * .42, 0, .2, pk);
  add(slab(rr(2.94, .94, .12), .1, .04), chrome, 0, 0, .02, hum); // a black coil beside a cream one
  for (const [y, m] of [[.215, black], [-.215, cream]]) { add(slab(rr(2.78, .4, .19), .3, .07), m, 0, y, .08, hum); for (let i = 0; i < 6; i++) add(pole2, chrome, -1.02 + i * .408, y, .235, hum); }

  // knobs: volume and finish
  const kp = [[0, .5], [.34, .49], [.4, .44], [.43, .3], [.47, .06], [.5, 0], [.5, -.05]].map(p => V2(...p)).reverse(), kg = new THREE.LatheGeometry(kp, 48).rotateX(Math.PI / 2);
  for (const [k, x, y, label] of [['volume', 1.32, -4.32, 'loud'], ['finish', 2.55, -4.12, 'guitar']]) {
    const p = parts[k] = new THREE.Group(); p.position.set(x, y, F + .03); root.add(p); const km = add(kg, knobM, 0, 0, 0, p); (parts.knobs ||= []).push(km); add(new THREE.BoxGeometry(.05, .26, .02), matte, 0, .22, .5, p);
    const l = decal(.9, .26, 160, g => say(g, label, .45, .13, .23, '600 "Familjen Grotesk"', '#fff')); prints.push(l.material); l.position.set(x, y - .68, F + .005); root.add(l);
    hit(new THREE.CylinderGeometry(.6, .6, .7, 20).rotateX(Math.PI / 2), k, x, y, F + .3);
  }
  // logo, like a headstock decal
  const logo = decal(2.7, .84, 260, g => { say(g, 'Swap 96', 1.33, .44, .74, 'Yellowtail', '#5b0614'); say(g, 'Swap 96', 1.31, .42, .74, 'Yellowtail', '#ffd98a'); }); parts.logo = logo; logo.scale.setScalar(.7); logo.position.set(-2.02, -.4, F + .005); root.add(logo);

  // whammy bar
  const wh = parts.whammy = new THREE.Group(); wh.position.set(3, -3.45, F + .1); root.add(wh);
  add(new THREE.CylinderGeometry(.2, .24, .3, 32).rotateX(Math.PI / 2), chrome, 0, 0, 0, wh);
  const arm = new THREE.CatmullRomCurve3([[0, 0, 0], [0, .02, .38], [.22, .3, .62], [.62, 1.2, .66], [.86, 2.5, .6], [.94, 3.1, .56]].map(p => new THREE.Vector3(...p)));
  add(new THREE.TubeGeometry(arm, 60, .085, 14), chrome, 0, 0, 0, wh); const tip = add(new THREE.CapsuleGeometry(.17, .5, 10, 24), cream, .955, 3.3, .55, wh); tip.rotation.z = -.05;
  const wht = new THREE.Mesh(new THREE.TubeGeometry(arm, 16, .32, 8), new THREE.MeshBasicMaterial({ visible: false })); wht.userData.k = 'whammy'; wh.add(wht); hits.push(wht);
  const wt = new THREE.Mesh(new THREE.SphereGeometry(.5, 12, 10), wht.material); wt.position.copy(tip.position); wt.userData.k = 'whammy'; wh.add(wt); hits.push(wt);

  // cartridge slot, strap pegs
  add(slab(rr(3.9, .98, .2), .22, .07), chrome, 0, 5.46, -.12).rotation.x = -Math.PI / 2; add(slab(rr(3.6, .7, .1), .2, .02), matte, 0, 5.49, -.12).rotation.x = -Math.PI / 2;
  const peg = new THREE.LatheGeometry([[0, .34], [.24, .33], [.27, .26], [.14, .2], [.12, 0]].map(p => V2(...p)).reverse(), 32); add(peg, chrome, 0, -5.56, 0).rotation.x = Math.PI; const pg2 = add(peg, chrome, -3.5, 3.6, 0); pg2.rotation.z = Math.PI / 2;

  // the back
  const back = new THREE.Group(); back.rotation.y = Math.PI; back.position.z = -F; root.add(back);
  add(slab(rr(3.4, 4.1, .4), .08, .03), guard, 0, 1.9, .02, back); for (const [x, y] of [[-1.4, 3.65], [1.4, 3.65], [-1.4, .15], [1.4, .15]]) add(screw, chrome, x, y, .06, back);
  for (let i = 0; i < 6; i++) add(slab(rr(.2, 2.2, .099), .02, .004), matte, -1 + i * .4, 2.35, .055, back);
  const plate = decal(3, 1, 200, g => { say(g, 'Swap 96', 1.5, .3, .42, 'Yellowtail', '#1d1029'); say(g, 'No. 0096. Made in India, mostly at night.', 1.5, .74, .15, '600 "Familjen Grotesk"', '#1d1029'); }); plate.position.set(0, .68, .066); back.add(plate); parts.plate = plate;
  const stick = (w, h, x, y, rot, draw) => { const d = decal(w, h, 220, draw); d.position.set(x, y, .008); d.rotation.z = rot; back.add(d); return d; };
  const oval = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  stick(2.7, 1.5, -1.35, -1.55, .13, g => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, 2.7, 1.5, .18); g.fill(); g.fillStyle = '#0c4654'; g.beginPath(); g.roundRect(.08, .08, 2.54, 1.34, .13); g.fill(); say(g, 'Works on', 1.35, .5, .42, '700 "Familjen Grotesk"', '#fff0d2'); say(g, 'my machine', 1.35, .98, .42, '700 "Familjen Grotesk"', '#ffc145'); });
  stick(2.3, 1.5, 1.45, -2.2, -.16, g => { oval(g, 1.15, .75, 1.14, .74, '#fff'); oval(g, 1.15, .75, 1.07, .67, '#ffc93c'); say(g, 'not', 1.15, .5, .34, '700 "Familjen Grotesk"', '#17151c'); say(g, 'Batman', 1.15, .88, .46, '700 "Familjen Grotesk"', '#17151c'); });
  stick(1.8, 1.8, -.9, -3.75, -.12, g => { oval(g, .9, .9, .89, .89, '#fff'); oval(g, .9, .9, .81, .81, '#e3263f'); say(g, 'ONE', .9, .5, .34, '700 "Familjen Grotesk"', '#fff'); say(g, 'MORE', .9, .87, .42, '700 "Familjen Grotesk"', '#fff'); say(g, 'REP', .9, 1.26, .34, '700 "Familjen Grotesk"', '#fff'); });
  stick(2.4, .8, 1.35, -3.95, .09, g => { g.fillStyle = '#ff9ec4'; g.fillRect(0, 0, 2.4, .8); say(g, 'if found: press A', 1.2, .41, .27, '700 "Familjen Grotesk"', '#45214f'); });

  // sunburst: dark edge glowing to amber, with grain
  const bc = document.createElement('canvas'); bc.width = 512; bc.height = 768; const bg = bc.getContext('2d'); bg.fillStyle = '#1b0b07'; bg.fillRect(0, 0, 512, 768); bg.save(); bg.translate(256, 384); bg.scale(64, -64);
  const ramp = ['#1b0b07', '#260d07', '#43140a', '#6e200c', '#9c3510', '#c45416', '#db7420', '#e88f2d', '#efa23a', '#f3ae45'].map(c => new THREE.Color(c));
  for (let i = 0; i < 60; i++) { const k = i / 59, q = k * 9, c = ramp[Math.floor(q)].clone().lerp(ramp[Math.min(9, Math.floor(q) + 1)], q % 1); bg.fillStyle = '#' + c.getHexString(); bg.beginPath(); outline.forEach((p, j) => bg[j ? 'lineTo' : 'moveTo'](p.x * (1 - k * .55), p.y * (1 - k * .42))); bg.fill(); }
  bg.restore(); for (let i = 0; i < 260; i++) { const x = Math.random() * 512, w = Math.random() * 2 + .4; bg.strokeStyle = `rgba(60,18,4,${Math.random() * .12})`; bg.lineWidth = w; bg.beginPath(); bg.moveTo(x, 0); bg.bezierCurveTo(x + 14, 250, x - 16, 500, x + 6, 768); bg.stroke(); }
  const burst = new THREE.CanvasTexture(bc); burst.colorSpace = THREE.SRGBColorSpace; burst.anisotropy = 8;
  const shapeHit = add(new THREE.PlaneGeometry(5.5, 4.2), new THREE.MeshBasicMaterial({ visible: false }), 0, 2.6, G + .16); shapeHit.userData.k = 'screen'; hits.push(shapeHit);

  const setTheme = i => {
    const f = THEMES[i % THEMES.length]; lacquer.color.set(f.body); lacquer.metalness = f.metal; lacquer.roughness = f.rough; lacquer.map = f.burst ? burst : null; lacquer.needsUpdate = true;
    guard.color.set(f.guard); capA.color.set(f.a); capB.color.set(f.b); inks.a.color.set(f.aInk); inks.b.color.set(f.bInk); knobM.color.set(f.knob || '#fff');
    parts.knobs.forEach(m => { m.material = f.knob ? knobM : chrome; }); hum.visible = !!f.hum; pk.visible = !f.hum; prints.forEach(m => m.color.set(f.ink || '#fff0d2')); parts.logo.material.color.set(f.ink ? '#5b4a30' : '#ffffff');
  };
  return { root, hits, parts, lcd, led, setTheme };
}

export function buildCart(cart) {
  const c = document.createElement('canvas'); c.width = 240; c.height = 200; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; cart.label(g, 240, 200);
  const big = document.createElement('canvas'); big.width = 960; big.height = 800; const bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, 960, 800);
  const t = new THREE.CanvasTexture(big); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const G = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: cart.color, roughness: .4, clearcoat: .5, clearcoatRoughness: .2 });
  G.add(new THREE.Mesh(slab(rr(3.4, 3.5, [.3, .3, .1, .1]), .56, .08), m));
  const l = new THREE.Mesh(new THREE.PlaneGeometry(2.88, 2.4), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })); l.position.set(0, .4, .285); G.add(l);
  for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(slab(rr(2.6, .07, .034), .03, .01, 2), m); r.position.set(0, -1.05 - i * .16, .285); G.add(r); }
  return { group: G, canvas: c };
}
