/* Ilustraciones animadas de cada ejercicio.
   Figura de palitos en SVG que va de la postura A a la B y vuelve.
   Ángulos absolutos en grados: 0 = arriba, 90 = derecha, 180 = abajo, 270 = izquierda.
   La figura mira a la derecha. "ub/fb/tf/sf" son el brazo y la pierna del lado lejano. */
window.FIG = (() => {
  const L = { T: 34, N: 11, HR: 7, UA: 19, FA: 18, TH: 24, SH: 23, FT: 8 };
  const FLOOR = 122;
  const rad = a => a * Math.PI / 180;
  const dir = a => [Math.sin(rad(a)), -Math.cos(rad(a))];
  const add = (p, a, l) => { const d = dir(a); return [p[0] + d[0] * l, p[1] + d[1] * l]; };

  // Posturas de base reutilizables
  const STAND = { t: 0, ua: 180, fa: 180, th: 180, sh: 180 };
  const QUAD = { t: 66, ua: 180, fa: 180, th: 180, sh: 270, ft: 270, ff: 270 };
  const SUPINE = { t: 270, ua: 95, fa: 90, th: 40, sh: 160 };
  const on = (base, extra) => Object.assign({}, base, extra);

  // id: { a, b, anchor:[joint,x,y] (o por postura), props:[...] }
  const P = {
    'gato-camello': { anchor: ['kn', 78, 121], a: on(QUAD, { c: 9, h: 40 }), b: on(QUAD, { t: 70, c: -6, h: -25 }) },
    'libro-abierto': { anchor: ['kn', 78, 121], a: on(QUAD, { ua: 215, fa: 150, ub: 180, fb: 180, h: 30 }), b: on(QUAD, { ua: 10, fa: 350, ub: 180, fb: 180, h: -40 }) },
    'bisagra-cadera': { anchor: ['an', 100, 121], a: on(STAND, { ua: 200, fa: 160 }), b: on(STAND, { t: 62, ua: 262, fa: 222, th: 165, sh: 182 }) },
    'puente-gluteo': { anchor: ['an', 130, 120], a: on(SUPINE, {}), b: on(SUPINE, { t: 228, h: 42, th: 100, sh: 170, ua: 92 }) },
    'puente-minibanda': { anchor: ['an', 130, 120], a: on(SUPINE, {}), b: on(SUPINE, { t: 228, h: 42, th: 100, sh: 170, ua: 92 }), props: [{ type: 'mini', at: 'kn' }] },
    'puente-una-pierna': { anchor: ['an2', 130, 120], a: on(SUPINE, { th: 62, sh: 62, tf: 40, sf: 160 }), b: on(SUPINE, { t: 228, h: 42, ua: 92, th: 100, sh: 100, tf: 100, sf: 170 }) },
    'hip-thrust': {
      anchor: ['sh', 72, 98],
      a: { t: 300, h: 0, ua: 125, fa: 115, th: 55, sh: 156 },
      b: { t: 270, h: 0, ua: 95, fa: 85, th: 90, sh: 180 },
      props: [{ type: 'box', x: 22, y: 98, w: 50, h: 24 }, { type: 'db', at: 'ha' }],
    },
    'almeja': {
      anchor: ['hip', 95, 108],
      a: { t: 270, h: 0, ua: 100, fa: 110, ub: 230, fb: 290, th: 115, sh: 250, tf: 115, sf: 250, ls: 0.8 },
      b: { t: 270, h: 0, ua: 100, fa: 110, ub: 230, fb: 290, th: 80, tf: 115, sf: 250, ls: 0.8, ikAn: 'an2' },
      props: [{ type: 'mini', at: 'kn', to: 'kn2' }],
    },
    'paso-lateral': {
      anchor: ['an2', 88, 121],
      a: on(STAND, { ua: 200, fa: 160, ub: 160, fb: 200, th: 172, sh: 180, tf: 188, sf: 180 }),
      b: on(STAND, { ua: 200, fa: 160, ub: 160, fb: 200, th: 150, sh: 162, tf: 192, sf: 184 }),
      props: [{ type: 'mini', at: 'kn', to: 'kn2' }],
    },
    'patada-cuadrupedia': { anchor: ['kn2', 80, 121], a: on(QUAD, { th: 185, sh: 270, tf: 180, sf: 270 }), b: on(QUAD, { th: 262, sh: 352, tf: 180, sf: 270 }), props: [{ type: 'weight', at: 'an' }] },
    'abduccion-tumbada': {
      anchor: ['hip', 95, 110],
      a: { t: 270, h: 0, ua: 100, fa: 95, ub: 230, fb: 290, th: 92, sh: 92, tf: 115, sf: 215 },
      b: { t: 270, h: 0, ua: 100, fa: 95, ub: 230, fb: 290, th: 62, sh: 62, tf: 115, sf: 215 },
      props: [{ type: 'weight', at: 'an' }],
    },
    'sentadilla-silla': {
      anchor: ['an', 100, 121],
      a: on(STAND, { t: 4, ua: 90, fa: 90 }),
      b: on(STAND, { t: 35, ua: 80, fa: 80, th: 100, sh: 195 }),
      props: [{ type: 'chair', x: 50, w: 34, y: 96, back: 'left' }],
    },
    'sentadilla-goblet': {
      anchor: ['an', 100, 121],
      a: on(STAND, { t: 3, ua: 165, fa: 15 }),
      b: on(STAND, { t: 28, ua: 190, fa: 40, th: 100, sh: 195 }),
      props: [{ type: 'db', at: 'ha', vertical: true }],
    },
    'sentadilla-minibanda': {
      anchor: ['an', 100, 121],
      a: on(STAND, { t: 3, ua: 120, fa: 60 }),
      b: on(STAND, { t: 30, ua: 100, fa: 50, th: 100, sh: 195 }),
      props: [{ type: 'mini', at: 'kn' }],
    },
    'peso-muerto-banda': {
      anchor: ['an', 100, 121],
      a: on(STAND, { t: 65, ua: 180, fa: 180, th: 162, sh: 184 }),
      b: on(STAND, {}),
      props: [{ type: 'bandPair', a: 'ha', b: 'an' }],
    },
    'curl-banda': { anchor: ['an', 100, 121], a: on(STAND, { ua: 182, fa: 172 }), b: on(STAND, { ua: 186, fa: 25 }), props: [{ type: 'bandPair', a: 'ha', b: 'an' }] },
    'abduccion-pie': {
      anchor: ['an2', 88, 121],
      a: on(STAND, { ua: 172, fa: 176, ub: 215, fb: 250, th: 176, sh: 178, tf: 182, sf: 180 }),
      b: on(STAND, { ua: 172, fa: 176, ub: 215, fb: 250, th: 148, sh: 150, tf: 182, sf: 180 }),
      props: [{ type: 'chair', x: 40, w: 24, y: 99, back: 'left' }, { type: 'mini', at: 'kn', to: 'kn2' }],
    },
    'peso-muerto-rumano': {
      anchor: ['an', 100, 121],
      a: on(STAND, {}),
      b: on(STAND, { t: 65, ua: 180, fa: 180, th: 162, sh: 184 }),
      props: [{ type: 'db', at: 'ha' }],
    },
    'zancada-atras': {
      anchor: ['an', 112, 121],
      a: on(STAND, { tf: 180, sf: 180 }),
      b: on(STAND, { th: 100, sh: 185, tf: 200, sf: 280 }),
    },
    'step-up': {
      anchor: ['an', 109, 97],
      a: on(STAND, { t: 15, th: 95, sh: 180, tf: 180, sf: 180 }),
      b: on(STAND, { t: 2, th: 180, sh: 180, tf: 200, sf: 215 }),
      props: [{ type: 'box', x: 96, y: 98, w: 46, h: 24 }],
    },
    'bulgara': {
      anchor: ['an', 122, 121],
      a: on(STAND, { t: 6, th: 172, sh: 180, tf: 200, ikAn2: [88, 99] }),
      b: on(STAND, { t: 14, th: 110, sh: 190, tf: 190, ikAn2: [88, 99] }),
      props: [{ type: 'box', x: 42, y: 100, w: 44, h: 22 }],
    },
    'talones': {
      anchor: ['to', 104, 121],
      a: on(STAND, { ua: 110, fa: 92, ft: 90 }),
      b: on(STAND, { ua: 115, fa: 96, ft: 50 }),
      props: [{ type: 'wall', x: 142 }],
    },
    'remo-mancuerna': {
      anchor: ['kn', 108, 98],
      a: { t: 80, h: 10, ua: 180, fa: 180, ub: 178, fb: 168, th: 180, sh: 270, tf: 195, sf: 185 },
      b: { t: 80, h: 10, ua: 300, fa: 180, ub: 178, fb: 168, th: 180, sh: 270, tf: 195, sf: 185 },
      props: [{ type: 'box', x: 98, y: 100, w: 56, h: 22 }, { type: 'db', at: 'ha' }],
    },
    'remo-banda': {
      anchor: ['an', 92, 121],
      a: on(STAND, { ua: 90, fa: 90, th: 176, sh: 182 }),
      b: on(STAND, { ua: 215, fa: 95, th: 176, sh: 182 }),
      props: [{ type: 'door', x: 176, y: 62 }, { type: 'band', from: 'ha', to: [176, 62] }],
    },
    'face-pull': {
      anchor: ['an', 92, 121],
      a: on(STAND, { ua: 68, fa: 68 }),
      b: on(STAND, { ua: 340, fa: 122 }),
      props: [{ type: 'door', x: 176, y: 34 }, { type: 'band', from: 'ha', to: [176, 34] }],
    },
    'pull-apart': {
      anchor: ['an', 96, 121],
      a: on(STAND, { ua: 140, fa: 140, ub: 220, fb: 220, th: 172, tf: 188 }),
      b: on(STAND, { ua: 90, fa: 90, ub: 270, fb: 270, th: 172, tf: 188 }),
      props: [{ type: 'bandPair', a: 'ha', b: 'ha2' }],
    },
    'jalon-banda': {
      anchor: ['kn', 92, 121],
      a: { t: 0, h: 0, ua: 40, fa: 40, th: 180, sh: 270 },
      b: { t: 0, h: 0, ua: 165, fa: 25, th: 180, sh: 270 },
      props: [{ type: 'door', x: 168, y: 22 }, { type: 'band', from: 'ha', to: [168, 22] }],
    },
    'flexion-inclinada': {
      anchor: ['an', 54, 120],
      a: { t: 56, h: 0, th: 236, sh: 236, ikHa: [146, 72, -1] },
      b: { t: 66, h: 0, th: 246, sh: 246, ikHa: [146, 72, -1] },
      props: [{ type: 'box', x: 140, y: 72, w: 40, h: 50 }],
    },
    'flexion-rodillas': {
      anchor: ['kn', 70, 120],
      a: { t: 60, h: 0, th: 240, sh: 300, ikHa: [126, 121, -1] },
      b: { t: 72, h: 0, th: 252, sh: 300, ikHa: [126, 121, -1] },
    },
    'flexion': {
      anchor: ['an', 42, 118],
      a: { t: 64, h: 0, th: 244, sh: 244, ikHa: [116, 121, -1] },
      b: { t: 76, h: 0, th: 256, sh: 256, ikHa: [116, 121, -1] },
    },
    'press-suelo': {
      anchor: ['an', 130, 120],
      a: on(SUPINE, { ua: 150, fa: 15 }),
      b: on(SUPINE, { ua: 2, fa: 2 }),
      props: [{ type: 'db', at: 'ha' }],
    },
    'press-banda-pecho': {
      anchor: ['an', 110, 121],
      a: on(STAND, { ua: 215, fa: 80, th: 172, sh: 180, tf: 192, sf: 186 }),
      b: on(STAND, { ua: 90, fa: 90, th: 172, sh: 180, tf: 192, sf: 186 }),
      props: [{ type: 'door', x: 24, y: 64 }, { type: 'band', from: 'ha', to: [24, 64], under: true }],
    },
    'press-hombro': {
      anchor: ['hip', 88, 97],
      a: { t: 0, h: 0, ua: 170, fa: 8, th: 90, sh: 180 },
      b: { t: 0, h: 0, ua: 4, fa: 0, th: 90, sh: 180 },
      props: [{ type: 'chair', x: 70, w: 34, y: 99, back: 'left' }, { type: 'db', at: 'ha' }],
    },
    'elevacion-lateral': {
      anchor: ['an2', 90, 121],
      a: on(STAND, { ua: 188, fa: 186, ub: 172, fb: 174, th: 174, tf: 186 }),
      b: on(STAND, { ua: 95, fa: 92, ub: 265, fb: 268, th: 174, tf: 186 }),
      props: [{ type: 'db', at: 'ha' }, { type: 'db', at: 'ha2' }],
    },
    'curl-biceps': { anchor: ['an', 100, 121], a: on(STAND, { ua: 182, fa: 182 }), b: on(STAND, { ua: 186, fa: 25 }), props: [{ type: 'db', at: 'ha' }] },
    'curl-martillo': { anchor: ['an', 100, 121], a: on(STAND, { ua: 182, fa: 182 }), b: on(STAND, { ua: 186, fa: 25 }), props: [{ type: 'db', at: 'ha', vertical: true }] },
    'triceps-banda': {
      anchor: ['an', 92, 121],
      a: on(STAND, { t: 6, ua: 182, fa: 80 }),
      b: on(STAND, { t: 6, ua: 182, fa: 178 }),
      props: [{ type: 'door', x: 160, y: 22 }, { type: 'band', from: 'ha', to: [160, 22] }],
    },
    'triceps-mancuerna': {
      anchor: ['hip', 88, 97],
      a: { t: 0, h: 0, ua: 6, fa: 205, th: 90, sh: 180 },
      b: { t: 0, h: 0, ua: 6, fa: 4, th: 90, sh: 180 },
      props: [{ type: 'chair', x: 70, w: 34, y: 99, back: 'left' }, { type: 'db', at: 'ha', vertical: true }],
    },
    'dead-bug': {
      anchor: ['hip', 100, 116],
      a: { t: 270, h: 0, ua: 0, fa: 0, ub: 0, fb: 0, th: 0, sh: 90, tf: 0, sf: 90 },
      b: { t: 270, h: 0, ua: 262, fa: 262, ub: 0, fb: 0, th: 84, sh: 84, tf: 0, sf: 90 },
    },
    'bird-dog': {
      anchor: ['kn', 80, 121],
      a: on(QUAD, { ub: 180, fb: 180, tf: 180, sf: 270 }),
      b: on(QUAD, { ua: 80, fa: 80, ub: 180, fb: 180, tf: 262, sf: 262 }),
    },
    'curl-up-mcgill': {
      anchor: ['hip', 100, 116],
      a: { t: 270, h: 0, ua: 110, fa: 80, th: 40, sh: 160, tf: 90, sf: 90 },
      b: { t: 262, h: -4, ua: 112, fa: 82, th: 40, sh: 160, tf: 90, sf: 90 },
    },
    'plancha-lateral-rodillas': {
      anchor: ['el', 60, 119],
      a: { t: 300, h: 0, ua: 180, fa: 270, ub: 120, fb: 230, th: 90, sh: 40 },
      b: { t: 285, h: 0, ua: 180, fa: 270, ub: 120, fb: 230, th: 105, sh: 40 },
    },
    'plancha-lateral': {
      anchor: ['el', 60, 119],
      a: { t: 300, h: 0, ua: 180, fa: 270, ub: 120, fb: 230, th: 93, sh: 93 },
      b: { t: 285, h: 0, ua: 180, fa: 270, ub: 120, fb: 230, th: 105, sh: 105 },
    },
    'plancha': {
      anchor: ['an', 48, 117],
      a: { t: 80, h: 0, ua: 180, fa: 90, th: 260, sh: 260 },
      b: { t: 80, h: 0, c: -1.5, ua: 180, fa: 90, th: 260, sh: 260 },
    },
    'pallof': {
      anchor: ['an2', 112, 121],
      a: on(STAND, { ua: 205, fa: 300, ub: 155, fb: 300, th: 172, tf: 188, as: 1 }),
      b: on(STAND, { ua: 180, fa: 180, ub: 180, fb: 180, th: 172, tf: 188, as: 0.42 }),
      props: [{ type: 'door', x: 22, y: 62 }, { type: 'band', from: 'ha', to: [22, 62] }],
    },
    'granjero': {
      anchor: ['hip', 100, 74],
      a: on(STAND, { th: 162, sh: 176, tf: 198, sf: 196 }),
      b: on(STAND, { th: 198, sh: 196, tf: 162, sf: 176 }),
      props: [{ type: 'db', at: 'ha' }, { type: 'db', at: 'ha2' }],
    },
    'maleta': {
      anchor: ['hip', 100, 74],
      a: on(STAND, { th: 162, sh: 176, tf: 198, sf: 196 }),
      b: on(STAND, { th: 198, sh: 196, tf: 162, sf: 176 }),
      props: [{ type: 'db', at: 'ha' }],
    },
    'flexor-cadera': {
      anchor: ['kn2', 78, 120],
      a: { t: 0, h: 0, ua: 175, fa: 140, th: 90, tf: 180, sf: 270, ikAn: [128, 120] },
      b: { t: -4, h: 0, ua: 170, fa: 140, th: 90, tf: 160, sf: 270, ikAn: [128, 120] },
    },
    'figura-4': {
      anchor: ['hip', 96, 116],
      a: { t: 270, h: 0, ua: 40, fa: 70, th: 25, sh: 100, tf: 40, sf: 160 },
      b: { t: 270, h: 0, ua: 30, fa: 60, th: 8, sh: 95, tf: 15, sf: 120 },
    },
    'postura-nino': {
      anchor: ['kn', 104, 121],
      a: { t: 103, c: 3, h: 20, ua: 95, fa: 90, th: 123, sh: 270 },
      b: { t: 104, c: 6, h: 20, ua: 94, fa: 90, th: 123, sh: 270 },
    },
    'isquio-banda': {
      anchor: ['hip', 88, 116],
      a: { t: 270, h: 0, ua: 35, fa: 45, th: 32, sh: 32, tf: 90, sf: 90 },
      b: { t: 270, h: 0, ua: 25, fa: 25, th: 12, sh: 12, tf: 90, sf: 90 },
      props: [{ type: 'bandPair', a: 'ha', b: 'to' }],
    },
    'pecho-puerta': {
      anchor: ['an2', 78, 121],
      a: on(STAND, { tf: 180, sf: 180, th: 172, sh: 180, ikHa: [62, 50, 1] }),
      b: on(STAND, { t: 8, tf: 196, sf: 186, th: 158, sh: 176, ikHa: [62, 50, 1] }),
      props: [{ type: 'frame', x: 62 }],
    },
    'respiracion-9090': {
      anchor: ['hip', 88, 117],
      a: { t: 270, h: 0, c: 0, ua: 110, fa: 75, th: 0, sh: 90 },
      b: { t: 270, h: 0, c: -2.5, ua: 108, fa: 72, th: 0, sh: 90 },
      props: [{ type: 'box', x: 100, y: 96, w: 60, h: 26 }],
    },
  };

  // ───── Cinemática ─────
  function ik(root, target, l1, l2, bend) {
    const dx = target[0] - root[0], dy = target[1] - root[1];
    let d = Math.hypot(dx, dy);
    const base = Math.atan2(dy, dx);
    if (d >= l1 + l2 - 0.01) { // inalcanzable: estira hacia el objetivo
      const e = [root[0] + Math.cos(base) * l1, root[1] + Math.sin(base) * l1];
      return [e, [root[0] + Math.cos(base) * (l1 + l2), root[1] + Math.sin(base) * (l1 + l2)]];
    }
    d = Math.max(d, Math.abs(l1 - l2) + 0.01);
    const a = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * (bend || 1);
    const e = [root[0] + Math.cos(base + a) * l1, root[1] + Math.sin(base + a) * l1];
    return [e, target];
  }

  function solve(p, anchor) {
    const as = p.as ?? 1, ls = p.ls ?? 1;
    const J = {};
    J.hip = [0, 0];
    J.sh = add(J.hip, p.t, L.T);
    J.head = add(J.sh, p.t + (p.h || 0), L.N);
    J.el = add(J.sh, p.ua, L.UA * as); J.ha = add(J.el, p.fa, L.FA * as);
    J.el2 = add(J.sh, p.ub ?? p.ua, L.UA * as); J.ha2 = add(J.el2, p.fb ?? p.fa, L.FA * as);
    J.kn = add(J.hip, p.th, L.TH * ls); J.an = add(J.kn, p.sh ?? 180, L.SH * ls);
    J.kn2 = add(J.hip, p.tf ?? p.th, L.TH * ls); J.an2 = add(J.kn2, p.sf ?? p.sh ?? 180, L.SH * ls);
    J.to = add(J.an, p.ft ?? ((p.sh ?? 180) - 90), L.FT);
    J.to2 = add(J.an2, p.ff ?? ((p.sf ?? p.sh ?? 180) - 90), L.FT);
    const [name, x, y] = anchor;
    const off = [x - J[name][0], y - J[name][1]];
    for (const k in J) J[k] = [J[k][0] + off[0], J[k][1] + off[1]];
    // restricciones (después de colocar la figura)
    if (p.ikHa) { const [e, h] = ik(J.sh, p.ikHa, L.UA * as, L.FA * as, p.ikHa[2]); J.el = e; J.ha = h; J.el2 = e; J.ha2 = h; }
    if (p.ikAn) {
      const tgt = p.ikAn === 'an2' ? J.an2 : p.ikAn;
      const [k, a] = ik(J.hip, tgt, L.TH * ls, L.SH * ls, 1); J.kn = k; J.an = a;
      J.to = add(J.an, 90, L.FT);
    }
    if (p.ikAn2) { const [k, a] = ik(J.hip, p.ikAn2, L.TH * ls, L.SH * ls, -1); J.kn2 = k; J.an2 = a; J.to2 = add(J.an2, 300, L.FT); }
    return J;
  }

  const lerp = (a, b, k) => a + (b - a) * k;
  function mix(A, B, k) {
    const o = {};
    const keys = new Set([...Object.keys(A), ...Object.keys(B)]);
    for (const key of keys) {
      const a = A[key], b = B[key];
      if (Array.isArray(a) || Array.isArray(b)) {
        const aa = a || b, bb = b || a;
        o[key] = aa.map((v, i) => (typeof v === 'number' ? lerp(v, bb[i], k) : v));
      } else if (typeof a === 'string' || typeof b === 'string') o[key] = k < 0.5 ? (a ?? b) : (b ?? a);
      else o[key] = lerp(a ?? dflt(B, key), b ?? dflt(A, key), k);
    }
    return o;
  }
  function dflt(p, key) {
    const map = { ub: 'ua', fb: 'fa', tf: 'th', sf: 'sh' };
    if (map[key]) return p[map[key]];
    return { h: 0, c: 0, as: 1, ls: 1 }[key] ?? 0;
  }

  // ───── Dibujo ─────
  const seg = (a, b, cls) => `<line class="${cls}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`;
  function dumbbell(J, at, vertical, pose) {
    const h = J[at]; const e = J[at === 'ha' ? 'el' : at === 'ha2' ? 'el2' : 'kn'];
    let ang = Math.atan2(h[1] - e[1], h[0] - e[0]);
    if (!vertical) ang += Math.PI / 2;
    const dx = Math.cos(ang) * 7, dy = Math.sin(ang) * 7;
    const p1 = [h[0] - dx, h[1] - dy], p2 = [h[0] + dx, h[1] + dy];
    return `<line class="f-db-bar" x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}"/>` +
      `<circle class="f-db" cx="${p1[0]}" cy="${p1[1]}" r="3.6"/><circle class="f-db" cx="${p2[0]}" cy="${p2[1]}" r="3.6"/>`;
  }
  // Zona que se resalta: dónde debe notarlo
  const HL_OVERRIDE = { talones: 'gemelo', 'flexor-cadera': 'flexor', 'isquio-banda': 'isquio', 'figura-4': 'gluteo', 'pecho-puerta': 'pecho', 'respiracion-9090': 'core', 'gato-camello': 'espalda', 'libro-abierto': 'espalda', 'postura-nino': 'espalda', 'bisagra-cadera': 'isquio', 'peso-muerto-rumano': 'isquio', 'curl-banda': 'biceps', 'curl-biceps': 'biceps', 'curl-martillo': 'biceps', 'triceps-banda': 'triceps', 'triceps-mancuerna': 'triceps' };
  function zoneOf(id) {
    if (HL_OVERRIDE[id]) return HL_OVERRIDE[id];
    const ex = window.DATA && window.DATA.byId[id];
    return ex ? ex.zones.find(z => z !== 'movilidad') : null;
  }
  const part = (a, b, k0, k1) => [[a[0] + (b[0] - a[0]) * k0, a[1] + (b[1] - a[1]) * k0], [a[0] + (b[0] - a[0]) * k1, a[1] + (b[1] - a[1]) * k1]];
  function highlight(J, zone) {
    const H = (a, b) => seg(a, b, 'f-hl');
    switch (zone) {
      case 'gluteo': return H(...part(J.hip, J.kn, -0.05, 0.35)) + H(...part(J.hip, J.sh, 0, 0.12));
      case 'piernas': return H(...part(J.hip, J.kn, 0.1, 0.95));
      case 'isquio': return H(...part(J.hip, J.kn, 0.05, 0.95));
      case 'flexor': return H(...part(J.hip, J.kn, 0, 0.45)) + H(...part(J.hip, J.sh, 0, 0.2));
      case 'gemelo': return H(...part(J.kn, J.an, 0.15, 0.8));
      case 'espalda': return H(...part(J.hip, J.sh, 0.1, 0.95));
      case 'core': return H(...part(J.hip, J.sh, 0.08, 0.6));
      case 'pecho': return H(...part(J.hip, J.sh, 0.6, 0.98));
      case 'hombros': return H(...part(J.sh, J.el, 0, 0.4));
      case 'brazos': case 'biceps': case 'triceps': return H(...part(J.sh, J.el, 0.1, 0.95));
      default: return '';
    }
  }
  function silhouette(J, cls) {
    return `<g class="${cls}">` + seg(J.hip, J.kn2, '') + seg(J.kn2, J.an2, '') + seg(J.sh, J.el2, '') + seg(J.el2, J.ha2, '') +
      seg(J.hip, J.sh, 'f-trunk') + seg(J.hip, J.kn, '') + seg(J.kn, J.an, '') + seg(J.sh, J.el, '') + seg(J.el, J.ha, '') +
      `<circle cx="${J.head[0].toFixed(1)}" cy="${J.head[1].toFixed(1)}" r="${L.HR}"/></g>`;
  }
  function draw(def, p, opt = {}) {
    const J = solve(p, p.anchor || def.anchor);
    const props = def.props || [];
    let back = `<line class="f-floor" x1="-60" y1="${FLOOR}" x2="260" y2="${FLOOR}"/>`;
    let front = '';
    for (const pr of props) {
      if (pr.type === 'box') back += `<rect class="f-furn" x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${pr.h}" rx="3"/>`;
      if (pr.type === 'chair') {
        back += `<rect class="f-furn" x="${pr.x}" y="${pr.y}" width="${pr.w}" height="5" rx="2"/>` +
          `<line class="f-furn-l" x1="${pr.x + 3}" y1="${pr.y + 5}" x2="${pr.x + 3}" y2="${FLOOR}"/><line class="f-furn-l" x1="${pr.x + pr.w - 3}" y1="${pr.y + 5}" x2="${pr.x + pr.w - 3}" y2="${FLOOR}"/>` +
          (pr.back === 'left' ? `<line class="f-furn-l" x1="${pr.x + 2}" y1="${pr.y}" x2="${pr.x - 2}" y2="${pr.y - 34}"/>` : '');
      }
      if (pr.type === 'door' || pr.type === 'frame') back += `<rect class="f-door" x="${pr.x - 3}" y="14" width="6" height="${FLOOR - 14}" rx="2"/>` + (pr.y ? `<circle class="f-anchor" cx="${pr.x}" cy="${pr.y}" r="3"/>` : '');
      if (pr.type === 'wall') back += `<rect class="f-door" x="${pr.x}" y="14" width="8" height="${FLOOR - 14}"/>`;
      if (pr.type === 'band') { const s = seg(J[pr.from], pr.to, 'f-band'); if (pr.under) back += s; else front += s; }
      if (pr.type === 'bandPair') front += seg(J[pr.a], J[pr.b], 'f-band');
      if (pr.type === 'mini') front += pr.to ? seg(J[pr.at], J[pr.to], 'f-mini') : `<ellipse class="f-mini-r" cx="${J[pr.at][0]}" cy="${J[pr.at][1]}" rx="4.5" ry="6.5"/>`;
      if (pr.type === 'db') front += dumbbell(J, pr.at, pr.vertical, p);
      if (pr.type === 'weight') front += `<rect class="f-weight" x="${J[pr.at][0] - 4}" y="${J[pr.at][1] - 3}" width="8" height="6" rx="2"/>`;
    }
    // columna con curvatura
    const mid = [(J.hip[0] + J.sh[0]) / 2, (J.hip[1] + J.sh[1]) / 2];
    const n = dir(p.t - 90); const c = (p.c || 0) * 2;
    const ctrl = [mid[0] + n[0] * c, mid[1] + n[1] * c];
    const far = seg(J.sh, J.el2, 'f-far') + seg(J.el2, J.ha2, 'f-far') + seg(J.hip, J.kn2, 'f-far') + seg(J.kn2, J.an2, 'f-far') + seg(J.an2, J.to2, 'f-far f-foot');
    const body = `<path class="f-near f-trunk" d="M${J.hip[0].toFixed(1)} ${J.hip[1].toFixed(1)} Q${ctrl[0].toFixed(1)} ${ctrl[1].toFixed(1)} ${J.sh[0].toFixed(1)} ${J.sh[1].toFixed(1)}"/>` +
      `<circle class="f-head" cx="${J.head[0].toFixed(1)}" cy="${J.head[1].toFixed(1)}" r="${L.HR}"/>`;
    const near = seg(J.hip, J.kn, 'f-near') + seg(J.kn, J.an, 'f-near') + seg(J.an, J.to, 'f-near f-foot') + seg(J.sh, J.el, 'f-near') + seg(J.el, J.ha, 'f-near');
    const ghost = opt.ghost ? silhouette(solve(opt.ghost, opt.ghost.anchor || def.anchor), 'f-ghost') : '';
    const hl = opt.zone ? highlight(J, opt.zone) : '';
    return back + ghost + far + hl + body + near + front;
  }

  // ───── Animación ─────
  const ease = k => 0.5 - Math.cos(Math.PI * k) / 2;
  const T = { holdA: 450, move: 1100, holdB: 600 };
  const CYCLE = T.holdA + T.move + T.holdB + T.move;
  function phase(ms) {
    const t = ms % CYCLE;
    if (t < T.holdA) return 0;
    if (t < T.holdA + T.move) return ease((t - T.holdA) / T.move);
    if (t < T.holdA + T.move + T.holdB) return 1;
    return 1 - ease((t - T.holdA - T.move - T.holdB) / T.move);
  }
  const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const live = new Set();
  let raf = null;
  function loop(now) {
    for (const el of live) {
      if (!el.isConnected) { live.delete(el); continue; }
      const def = P[el.dataset.fig];
      el.querySelector('g').innerHTML = draw(def, mix(def.a, def.b, phase(now + (+el.dataset.off || 0))), { ghost: def.a, zone: zoneOf(el.dataset.fig) });
    }
    raf = live.size ? requestAnimationFrame(loop) : null;
  }
  const ZONE_TXT_OF = id => FIG_ZT[zoneOf(id)] || '';
  const FIG_ZT = { gluteo: 'glúteo', piernas: 'muslos', isquio: 'parte de atrás del muslo', flexor: 'parte delantera de la cadera', gemelo: 'gemelos', espalda: 'espalda', core: 'abdomen y zona media', pecho: 'pecho', hombros: 'hombros', brazos: 'espalda y brazos', biceps: 'bíceps', triceps: 'tríceps' };
  // Encuadre: ajusta la vista a lo que ocupa el movimiento (cuerpo y material), con el suelo abajo
  const boxes = {};
  function fit(id) {
    if (boxes[id]) return boxes[id];
    const def = P[id]; const pts = [];
    for (const k of [0, 0.5, 1]) { const J = solve(mix(def.a, def.b, k), def.anchor); for (const n in J) pts.push(J[n]); }
    for (const pr of def.props || []) {
      if (pr.type === 'box' || pr.type === 'chair') { pts.push([pr.x, pr.y - (pr.back ? 34 : 0)], [pr.x + pr.w, pr.y]); }
      if (pr.type === 'band' && pr.to) pts.push(pr.to);
      if (pr.type === 'door' || pr.type === 'frame' || pr.type === 'wall') pts.push([pr.x, pr.y || 40]);
    }
    let x0 = Math.min(...pts.map(p => p[0])) - 10, x1 = Math.max(...pts.map(p => p[0])) + 10;
    let y0 = Math.min(...pts.map(p => p[1])) - 16; const y1 = FLOOR + 6;
    let w = Math.max(x1 - x0, 140), h = y1 - y0;
    if (w / h < 200 / 128) w = h * 200 / 128; else h = w * 128 / 200;
    const cx = (x0 + x1) / 2;
    const vb = [cx - w / 2, y1 - h, w, h].map(v => +v.toFixed(1));
    return (boxes[id] = vb.join(' '));
  }
  function svg(id, label) {
    const zt = ZONE_TXT_OF(id);
    return P[id] ? `<div class="fig" data-fig="${id}" role="img" aria-label="${label || 'Animación del ejercicio'}"><svg viewBox="${fit(id)}" aria-hidden="true"><g></g></svg>${zt ? `<span class="fig-cap"><i></i>Lo notas en: ${zt}</span>` : ''}</div>` : '';
  }
  function mount(root) {
    root.querySelectorAll('.fig[data-fig]').forEach((el, i) => {
      const def = P[el.dataset.fig]; if (!def) return;
      el.dataset.off = i * 350;
      if (reduce()) { el.querySelector('g').innerHTML = draw(def, def.b, { ghost: def.a, zone: zoneOf(el.dataset.fig) }); return; }
      live.add(el);
    });
    if (live.size && !raf) raf = requestAnimationFrame(loop);
  }
  // Miniatura fija (postura final), para listas
  function thumb(id) {
    const def = P[id]; if (!def) return '';
    return `<span class="fig-thumb" aria-hidden="true"><svg viewBox="${fit(id)}"><g>${draw(def, def.b, { zone: zoneOf(id) })}</g></svg></span>`;
  }
  return { svg, mount, thumb, has: id => !!P[id], P, draw, zoneOf };
})();
