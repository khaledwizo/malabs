// «طريق الرافدين السريع وبحيرة السمّاكة» (القسم 5): يبدأ من نهاية شارع أبي نؤاس (x=250) ويمتد شرقاً حتى x=800
// سيطرة عسكرية، محطة وقود، مطعم على الطريق، مقلع حصى بمدرّجات تنزل لها السيارات، قرية أم النخيل،
// بساتين نخيل، كراج النقل الخارجي، وبحيرة السمّاكة بشاطئها وجسرها الخشبي وجزيرتها
// التصادم كله حتمي (بلا عشوائية) حتى يبني السيرفر نفس العالم؛ العشوائية للرسوم بس (rv)
import * as THREE from 'three';

// مسار الطريق: z بدلالة x (منحنى ناعم حول المقلع والقرية)
const K = [[200, 21], [430, 21], [500, 6], [585, 6], [652, 21], [830, 21]];
export function roadZ(x) {
  for (let i = 0; i < K.length - 1; i++) { const [x0, z0] = K[i], [x1, z1] = K[i + 1]; if (x <= x1 || i === K.length - 2) { const t = Math.max(0, Math.min(1, (x - x0) / (x1 - x0))); return z0 + (z1 - z0) * (1 - Math.cos(Math.PI * t)) / 2; } }
  return 21;
}
export function roadDir(x) { const d = (roadZ(x + 0.5) - roadZ(x - 0.5)); const l = Math.hypot(1, d); return [1 / l, d / l]; }
// نقطة على الطريق: o موجب = جنوب الطريق (+z)
export function roadPt(x, o) { const [tx, tz] = roadDir(x); return [x - tz * o, roadZ(x) + tx * o]; }

// مناطق ترسم على الخريطة (زراعية، بساتين، شاطئ، مقلع، قرية، ساحات مبلّطة)
export const MAP_ZONES = [
  ['orchard', 282, 64, 380, 146], ['orchard', 442, 66, 588, 146], ['farm', 650, -78, 690, -64], ['farm', 668, -44, 690, -16], ['farm', 604, -12, 640, -4],
  ['village', 556, -78, 646, -14], ['quarry', 450, -74, 530, -24], ['beach', 600, 29, 792, 40], ['paved', 330, -24, 384, 10.5], ['paved', 386, 31, 432, 58],
  ['paved', 692, -32, 764, 9], ['pen', 646, -60, 662, -46], ['grass', 694, 92, 718, 116],
];
export const HW = {
  x0: 250, x1: 800, z0: -82, z1: 152,
  lake: { x0: 600, z0: 34, x1: 792, z1: 150, y: -0.9 },
  check: { x0: 276, x1: 322 },
  gas: { x0: 330, z0: -24, x1: 384, z1: 11, pumps: [[341, -3], [351, -3], [361, -3], [371, -3]] },
  shop: [346, -24, 372, -14],
  rest: { x0: 386, z0: 31, x1: 432, z1: 58, seat: [[392, 40], [398, 40], [392, 46], [398, 46], [415, 49], [421, 49], [415, 54], [421, 54]], cook: [397, 53] },
  quarry: [450, -74, 530, -24],
  village: [556, -78, 646, -14],
  bus: [692, -32, 764, 9],
  pier: { x: 640, z0: 30, z1: 66 },
  island: [706, 104, 12],
  // أماكن الصيد: نهاية الجسر، الجزيرة، صخور الشاطئ الشرقي
  fishing: [[640, 65.2, 'نهاية الجسر الخشبي'], [630.6, 64, 'رصيف الزوارق'], [649.4, 64, 'رصيف الزوارق'], [706, 93.6, 'ساحل الجزيرة'], [786, 46, 'صخور الشاطئ']],
  fishMarket: [618, 27.5],
  boatRent: [648, 29.5],
  boatSpawn: [[630, 71, Math.PI], [652, 71, Math.PI]],
  kiosk: [682, 31.5],
  // مواقف النقل بين المدن (فيها تذكرة وانتقال)
  stops: [
    { id: 'city', name: 'موقف النقل — شارع أبي نؤاس', x: 206, z: 10.6 },
    { id: 'gas', name: 'موقف محطة الوقود', x: 388, z: 9.6 },
    { id: 'village', name: 'موقف قرية أم النخيل', x: 576, z: -4.6 },
    { id: 'lake', name: 'موقف بحيرة السمّاكة', x: 664, z: 31.4 },
    { id: 'bus', name: 'كراج النقل الخارجي', x: 728, z: 6.4 },
  ],
  raceStart: [384, 16.6], showroom: [178, 9.2], police: [260, 1.2],
};

// شرائح مستطيلة: نطرح الحفر من الأرض
function sub(rects, h) {
  const out = [];
  for (const r of rects) {
    if (h[0] >= r[2] || h[2] <= r[0] || h[1] >= r[3] || h[3] <= r[1]) { out.push(r); continue; }
    if (h[1] > r[1]) out.push([r[0], r[1], r[2], h[1]]); if (h[3] < r[3]) out.push([r[0], h[3], r[2], r[3]]);
    const z0 = Math.max(r[1], h[1]), z1 = Math.min(r[3], h[3]);
    if (h[0] > r[0]) out.push([r[0], z0, h[0], z1]); if (h[2] < r[2]) out.push([h[2], z0, r[2], z1]);
  }
  return out;
}
// ارتفاع قاع البحيرة والشاطئ (خط الماي متموّج)
export function lakeY(x, z) {
  const L = HW.lake, d = Math.min(x - L.x0, L.x1 - x, L.z1 - z), w = 2.4 * Math.sin(x * 0.07) + 1.2 * Math.sin(x * 0.19 + 1);
  return -Math.min(3.8, Math.max(0, (z - 31 - w) * 0.1), 0.4 + Math.max(0, d) * 0.14);
}

export function buildHighway(B, C) {
  const { T, palm, signs, MAT, F } = C, vis = B.vis;
  let sv = 5; const rv = () => { sv = (sv * 16807) % 2147483647; return sv / 2147483647; }; // عشوائية الرسوم بس
  const pk = a => a[Math.floor(rv() * a.length)];
  const box = (x0, y0, z0, x1, y1, z1, m, o) => B.box(x0, y0, z0, x1, y1, z1, m, o);
  const vbox = (x0, y0, z0, x1, y1, z1, m, o = {}) => { if (vis) B.box(x0, y0, z0, x1, y1, z1, m, { col: false, ...o }); };
  const geo = (g, m4, m, o) => { if (vis) B.geo(g, m4, m, o); };
  const sign = (text, x, y, z, ry, w, opt, h) => signs.push({ text, x, y, z, ry, w, h, opt });
  const SG = { bg: '#0f5a34', border: '#ffffff', fg: '#ffffff', nopoi: true }; // لافتة طريق خضراء
  // ===== الأرض =====
  let G = [[250, -82, 802, 152]];
  for (const h of [[250, 33.6, 270, 152], [HW.lake.x0, 31, HW.lake.x1, HW.lake.z1], HW.quarry, [520, -24, 530, -12]]) G = sub(G, h);
  for (const r of G) { B.col(r[0], -1, r[1], r[2], 0, r[3], MAT.sand); vbox(r[0], -0.4, r[1], r[2], 0, r[3], 'sand', { faces: 'py', ao: null, exact: true }); }
  // حدود غير مرئية
  B.col(250, 0, -86, 806, 40, -82, MAT.stone, F.NOBULLET); B.col(802, 0, -86, 806, 40, 156, MAT.stone, F.NOBULLET); B.col(266, -6, 152, 806, 40, 156, MAT.stone, F.NOBULLET);
  B.col(246, 0, -86, 250, 40, 8, MAT.stone, F.NOBULLET); B.col(266, -6, 50, 270, 40, 152, MAT.stone, F.NOBULLET);
  // ضفّة النهر الشرقية (نهاية دجلة) وأرض خلفها
  box(270, -3.6, 33.6, 273, 0.25, 86, 'stone', { ao: null }); vbox(250, -0.4, 86, 273, 0, 152, 'sand', { faces: 'py', ao: null });
  if (vis) for (let z = 36; z < 84; z += 4) box(272.6, 0.25, z, 272.9, 1.0, z + 0.12, 'iron', { col: false });
  vbox(272.6, 0.95, 34, 272.9, 1.05, 84, 'iron');
  // ===== الطريق السريع: 4 مسارات ووسطية، أكتاف وخطوط =====
  const ribbon = (xa, xb, oa, ob, y, m, step = 2) => {
    if (!vis) return;
    for (let c0 = xa; c0 < xb - 0.01; c0 += 24) {
      const c1 = Math.min(xb, c0 + 24), n = Math.max(1, Math.ceil((c1 - c0) / step)), pos = [], nor = [], uv = [], idx = [];
      for (let i = 0; i <= n; i++) { const x = c0 + (c1 - c0) * i / n; for (const o of [oa, ob]) { const [px, pz] = roadPt(x, o); pos.push(px, y, pz); nor.push(0, 1, 0); uv.push(px, pz); } }
      for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      B.geo(g, new THREE.Matrix4(), m, { ao: 1 });
    }
  };
  // تصادم على طول الطريق (يدمج القطع المستقيمة بصندوق واحد)
  const alongCol = (xa, xb, o, half, y0, y1, cm, fl = 0, step = 2) => {
    let [ax, az] = roadPt(xa, o); const n = Math.ceil((xb - xa) / step);
    for (let i = 1; i <= n; i++) {
      const x = Math.min(xb, xa + i * step), [bx, bz] = roadPt(x, o);
      if (Math.abs(bz - az) > 0.25 || i === n) { B.col(Math.min(ax, bx), y0, Math.min(az, bz) - half, Math.max(ax, bx), y1, Math.max(az, bz) + half, cm, fl); ax = bx; az = bz; }
    }
  };
  const ROAD = [250, 792];
  ribbon(ROAD[0], ROAD[1], -8, 8, 0.04, 'asphalt');
  ribbon(ROAD[0], ROAD[1], -10.6, -8, 0.03, 'graveDirt'); ribbon(ROAD[0], ROAD[1], 8, 10.6, 0.03, 'graveDirt');
  for (const o of [-7.55, 7.55]) ribbon(ROAD[0], ROAD[1], o - 0.09, o + 0.09, 0.055, 'paintWhite', 3);
  for (let x = ROAD[0] + 4; x < ROAD[1] - 4; x += 9) for (const o of [-4.2, 4.2]) ribbon(x, x + 3.2, o - 0.08, o + 0.08, 0.055, 'paintWhite', 3.2);
  // الوسطية والدرابزين انشالت (طلب المستخدم): خط أصفر مزدوج، وأعمدة إنارة بقاعدة صغيرة
  const MED = [[262, 788]];
  ribbon(ROAD[0], ROAD[1], -0.3, -0.18, 0.056, 'paintOrange', 3); ribbon(ROAD[0], ROAD[1], 0.18, 0.3, 0.056, 'paintOrange', 3);
  // أعمدة الإنارة بالوسطية (ذراعين)
  for (const [a, b] of MED) for (let x = a + 10; x < b - 6; x += 38) { if (x > 286 && x < 312) continue;
    const [px, pz] = roadPt(x, 0), [tx, tz] = roadDir(x), ry = -Math.atan2(tz, tx);
    B.col(px - 0.25, 0, pz - 0.25, px + 0.25, 9, pz + 0.25, MAT.metal);
    if (vis) { B.geo(() => new THREE.CylinderGeometry(0.4, 0.45, 0.35, 10), T(px, 0.17, pz), 'concrete'); B.geo(() => new THREE.CylinderGeometry(0.11, 0.17, 9.2, 8), T(px, 4.6, pz), 'iron');
      for (const s of [-1, 1]) { const [hx, hz] = roadPt(x, s * 2.6); B.geo(() => new THREE.BoxGeometry(0.09, 0.09, 2.7), T((px + hx) / 2, 9.05, (pz + hz) / 2, ry), 'iron'); B.geo(() => new THREE.BoxGeometry(0.75, 0.16, 0.36), T(hx, 8.98, hz, ry), 'lampWhite'); B.glow(hx, 8.88, hz, 1.1, 0xffe2b0); } }
    B.light(px, 8.6, pz, 0xffdcaa, 3.2, 22, 0);
  }
  // علامات الكيلومتر وإشارات السرعة
  for (let x = 300, k = 1; x < 790; x += 100, k++) { const [px, pz] = roadPt(x, 11.2); box(px - 0.15, 0, pz - 0.08, px + 0.15, 0.9, pz + 0.08, 'paintWhite'); sign(`كم ${k}`, px, 0.72, pz - 0.09, Math.PI, 0.32, { bg: '#ffffff', border: '#111', fg: '#111' }, 0.2); }
  const sp = (x, o, text, ry) => { const [px, pz] = roadPt(x, o); box(px - 0.05, 0, pz - 0.05, px + 0.05, 2.4, pz + 0.05, 'iron'); sign(text, px + Math.sin(ry) * 0.07, 2.3, pz + Math.cos(ry) * 0.07, ry, 1.4, { bg: '#ffffff', border: '#c01818', fg: '#111' }, 0.5); };
  sp(268, 11, 'السرعة 60', -Math.PI / 2); sp(330, 11, 'السرعة 110', -Math.PI / 2); sp(778, -11, 'السرعة 110', Math.PI / 2); sp(442, 11, 'منعطف خطِر', -Math.PI / 2); sp(660, -11, 'منعطف خطِر', Math.PI / 2);
  // بوابات اللافتات الخضراء فوق الطريق
  const gantry = (x, face, lines) => {
    const [ax, az] = roadPt(x, -10.2), [bx, bz] = roadPt(x, 10.2);
    for (const [px, pz] of [[ax, az], [bx, bz]]) { B.col(px - 0.25, 0, pz - 0.25, px + 0.25, 7.2, pz + 0.25, MAT.metal); vbox(px - 0.2, 0, pz - 0.2, px + 0.2, 7.4, pz + 0.2, 'iron'); }
    vbox(x - 0.2, 6.6, Math.min(az, bz), x + 0.2, 7.2, Math.max(az, bz), 'iron');
    lines.forEach((L, i) => sign(L, x + face * 0.25, 5.8 - i * 0.95, roadZ(x) + (i % 2 ? 0 : 0) + (lines.length > 2 ? 0 : 0), face < 0 ? -Math.PI / 2 : Math.PI / 2, 15, SG, 0.85));
  };
  gantry(258, -1, ['طريق الرافدين السريع', 'محطة الوقود · المقلع · قرية أم النخيل', 'بحيرة السمّاكة · كراج النقل الخارجي']);
  gantry(782, 1, ['بغداد — شارع أبي نؤاس', 'محلة المجاهدين']);
  gantry(560, -1, ['قرية أم النخيل — يميناً', 'بحيرة السمّاكة ٢٠٠ م']);

  // ===== 0) مركز شرطة الرافدين (القسم 6) =====
  {
    const x0 = 252, x1 = 268, z0 = -16, z1 = 6;
    box(x0, 0, z0, x1, 0.3, z1, 'concrete');
    box(x0 + 1, 0.3, z0 + 1, x1 - 1, 7, z0 + 11, 'plasterWhite'); vbox(x0 + 0.9, 7, z0 + 0.9, x1 - 0.9, 7.4, z0 + 11.1, 'tileBlue');
    if (vis) { for (const fy of [1.2, 4.4]) for (let x = x0 + 2; x < x1 - 2; x += 2.6) vbox(x, fy, z0 + 11.02, x + 1.4, fy + 1.6, z0 + 11.06, 'glassDark'); vbox(x0 + 1, 3.5, z0 + 11, x1 - 1, 3.8, z0 + 11.3, 'tileBlue'); vbox(258.8, 0.3, z0 + 11.01, 261.2, 2.9, z0 + 11.05, 'glassDark'); }
    sign('مركز شرطة الرافدين', 260, 6.2, z0 + 11.12, 0, 9, { bg: '#123a8a', border: '#ffffff', fg: '#ffffff' });
    sign('الشرطة في خدمة الشعب', 260, 3.15, z0 + 11.32, 0, 6, { bg: '#ffffff', border: '#123a8a', fg: '#123a8a', nopoi: true });
    B.col(266.3, 0.3, 3.3, 266.7, 9.5, 3.7, MAT.metal); vbox(266.4, 0.3, 3.4, 266.6, 9.6, 3.6, 'chrome');
    if (vis) { vbox(266.65, 8.0, 3.48, 268.9, 8.5, 3.52, 'paintRed'); vbox(266.65, 7.5, 3.48, 268.9, 8.0, 3.52, 'paintWhite'); vbox(266.65, 7.0, 3.48, 268.9, 7.5, 3.52, 'dark'); }
    for (let x = x0 + 1.5; x < x1 - 1; x += 3.2) ribbon(x, x + 0.12, -21 + 1, -21 + 6, 0.32, 'paintWhite');
    B.light(260, 5.2, z0 + 13, 0xdfe8ff, 2.2, 12, 0); B.glow(258, 3.6, z0 + 11.4, 0.6, 0x4a7aff); B.glow(262, 3.6, z0 + 11.4, 0.6, 0xff4a4a);
  }
  // ===== 1) السيطرة =====
  {
    const X0 = HW.check.x0, X1 = HW.check.x1;
    // جدران «تي وول» على الجانبين
    for (const zs of [10.6, 31.4]) for (let x = X0; x < X1; x += 1.55) {
      box(x, 0, zs - 0.35, x + 1.5, 0.45, zs + 0.35, 'concrete'); box(x + 0.05, 0.45, zs - 0.13, x + 1.45, 3.7, zs + 0.13, 'concrete');
      if (vis && ((x - X0) / 1.55 | 0) % 5 === 2) vbox(x + 0.3, 1.6, zs + (zs < 20 ? 0.135 : -0.145), x + 1.2, 2.4, zs + (zs < 20 ? 0.14 : -0.14), 'paintRed');
    }
    // حواجز متعرّجة تجبر السيارات تبطّئ
    const jb = (x, z0, z1) => { box(x - 0.32, 0, z0, x + 0.32, 0.85, z1, 'concrete'); if (vis) for (let z = z0; z < z1 - 0.5; z += 1) vbox(x - 0.34, 0.55, z, x + 0.34, 0.72, z + 0.5, 'paintRed'); };
    jb(289, 25.2, 29); jb(301, 21.8, 25.6); jb(305, 13, 16.8); jb(293, 16.4, 20.2);
    // مطبّات
    for (const x of [283, 314]) { box(x - 0.35, 0, 13, x + 0.35, 0.07, 29, 'paintOrange', { ao: null }); if (vis) for (let z = 13.5; z < 29; z += 1.4) vbox(x - 0.36, 0.06, z, x + 0.36, 0.075, z + 0.7, 'dark', { faces: 'py' }); }
    // كشك الحرس بالوسطية وسقف معدني فوق المسارات
    box(292, 0, 19.6, 302, 0.22, 22.4, 'concrete');
    box(295, 0.22, 20.1, 299, 2.6, 21.9, 'paintWhite'); vbox(294.9, 2.6, 20, 299.1, 2.85, 22, 'iron');
    if (vis) { for (const s of [-1, 1]) vbox(295.4, 1.2, 21 + s * 0.91, 298.6, 2.2, 21 + s * 0.92, 'glassDark'); vbox(294.95, 1.2, 20.4, 294.96, 2.2, 21.6, 'glassDark'); }
    for (const z of [11.8, 30.2]) for (const x of [296, 300]) { B.col(x - 0.15, 0, z - 0.15, x + 0.15, 6.2, z + 0.15, MAT.metal); vbox(x - 0.12, 0, z - 0.12, x + 0.12, 6.2, z + 0.12, 'iron'); }
    vbox(295.6, 6.2, 11.6, 300.4, 6.6, 30.4, 'paintWhite'); vbox(295.5, 6.05, 11.5, 300.5, 6.2, 30.5, 'iron');
    for (const z of [14, 18, 24, 28]) { B.light(298, 5.9, z, 0xf4f8ff, 2.4, 13, 0); B.glow(298, 6.0, z, 0.8, 0xf4f8ff); }
    sign('سيطرة الرافدين', 295.55, 6.4, 21, -Math.PI / 2, 8, { bg: '#1a2a1a', border: '#d8b44a', fg: '#ffffff' }, 0.7); sign('سيطرة الرافدين', 300.45, 6.4, 21, Math.PI / 2, 8, { bg: '#1a2a1a', border: '#d8b44a', fg: '#ffffff' }, 0.7);
    sp(270, 11.2, 'قف — سيطرة', -Math.PI / 2); sp(326, -11.2, 'قف — سيطرة', Math.PI / 2);
    // العلم العراقي
    B.col(301.6, 0.22, 20.8, 302, 9, 21.2, MAT.metal); vbox(301.7, 0.22, 20.9, 301.9, 9.2, 21.1, 'chrome');
    if (vis) { vbox(301.95, 7.6, 21.02, 304.4, 8.1, 21.06, 'paintRed'); vbox(301.95, 7.1, 21.02, 304.4, 7.6, 21.06, 'paintWhite'); vbox(301.95, 6.6, 21.02, 304.4, 7.1, 21.06, 'dark'); }
    sign('الله أكبر', 303.18, 7.35, 21.08, 0, 2.1, { bg: '#ffffff', border: '#ffffff', fg: '#0a7a2a' }, 0.42); sign('الله أكبر', 303.18, 7.35, 21.0, Math.PI, 2.1, { bg: '#ffffff', border: '#ffffff', fg: '#0a7a2a' }, 0.42);
    // دشمة أكياس رمل وبرج حراسة
    for (let a = 0; a < 8; a++) { const ang = a / 8 * Math.PI * 1.4 + 0.9, x = 284 + Math.cos(ang) * 2.4, z = 6 + Math.sin(ang) * 2.4; box(x - 0.55, 0, z - 0.55, x + 0.55, 1.35, z + 0.55, 'sack'); }
    vbox(282, 1.9, 4, 286, 2.05, 8, 'olive'); for (const [x, z] of [[282.1, 4.1], [285.9, 4.1], [282.1, 7.9], [285.9, 7.9]]) vbox(x - 0.06, 0, z - 0.06, x + 0.06, 1.95, z + 0.06, 'wood');
    for (const [x, z] of [[314, 4], [318, 4], [314, 8], [318, 8]]) { B.col(x - 0.15, 0, z - 0.15, x + 0.15, 5, z + 0.15, MAT.metal); vbox(x - 0.1, 0, z - 0.1, x + 0.1, 5, z + 0.1, 'iron'); }
    box(313.6, 5, 3.6, 318.4, 5.2, 8.4, 'woodDark'); box(313.6, 5.2, 3.6, 318.4, 6.3, 3.75, 'woodDark'); box(313.6, 5.2, 8.25, 318.4, 6.3, 8.4, 'woodDark'); box(313.6, 5.2, 3.6, 313.75, 6.3, 8.4, 'woodDark'); box(318.25, 5.2, 3.6, 318.4, 6.3, 8.4, 'woodDark');
    vbox(313.4, 7.5, 3.4, 318.6, 7.7, 8.6, 'iron'); for (const [x, z] of [[313.7, 3.7], [318.3, 3.7], [313.7, 8.3], [318.3, 8.3]]) vbox(x - 0.05, 6.3, z - 0.05, x + 0.05, 7.5, z + 0.05, 'iron');
    for (let i = 0; i < 9; i++) box(318.6, i * 0.55, 6 + i * 0.25, 319.6, i * 0.55 + 0.08, 6.35 + i * 0.25, 'iron', { ao: null }); // سلّم
    B.light(316, 7.2, 6, 0xfff4d8, 2.6, 16, 0);
    B.node(284, 0, 9.5); B.node(310, 0, 9.5);
  }

  // ===== 2) محطة وقود الرافدين =====
  {
    const g = HW.gas;
    vbox(g.x0, 0, -16, g.x1, 0.035, 10.5, 'concrete', { faces: 'py', ao: null, exact: true });
    // جزر المضخّات
    for (const [x, z] of g.pumps) {
      box(x - 1.1, 0, z - 4, x + 1.1, 0.2, z + 4, 'concrete');
      for (const dz of [-1.8, 1.8]) {
        box(x - 0.4, 0.2, z + dz - 0.32, x + 0.4, 2.0, z + dz + 0.32, 'paintRed'); vbox(x - 0.41, 1.25, z + dz - 0.25, x + 0.41, 1.75, z + dz + 0.25, 'paintWhite');
        if (vis) { for (const s of [-1, 1]) vbox(x + s * 0.41, 1.35, z + dz - 0.17, x + s * 0.415, 1.65, z + dz + 0.17, 'glassDark'); B.geo(() => new THREE.TorusGeometry(0.28, 0.025, 6, 14, Math.PI * 1.3), T(x + 0.43, 1.0, z + dz, Math.PI / 2), 'rubber'); B.geo(() => new THREE.TorusGeometry(0.28, 0.025, 6, 14, Math.PI * 1.3), T(x - 0.43, 1.0, z + dz, -Math.PI / 2), 'rubber'); }
      }
      vbox(x - 0.25, 0.2, z - 3.8, x + 0.25, 0.9, z - 3.3, 'paintOrange'); // حاجز صغير
    }
    // المظلّة
    for (const x of [338, 356, 374]) for (const z of [-6.5, 0.5]) { B.col(x - 0.3, 0, z - 0.3, x + 0.3, 5.6, z + 0.3, MAT.metal); vbox(x - 0.28, 0, z - 0.28, x + 0.28, 5.6, z + 0.28, 'paintWhite'); }
    vbox(334, 5.6, -10, 378, 6.5, 4, 'paintWhite'); vbox(333.9, 5.75, -10.1, 378.1, 6.25, 4.1, 'paintRed');
    for (const [x, z] of g.pumps) { B.light(x, 5.4, z, 0xf4f8ff, 2.8, 12, 0); B.glow(x - 2.5, 5.55, z, 0.9, 0xf4f8ff); B.glow(x + 2.5, 5.55, z, 0.9, 0xf4f8ff); }
    sign('محطة وقود الرافدين', 356, 6.0, 4.12, 0, 12, { bg: '#b01818', border: '#ffffff', fg: '#ffffff' }, 0.85);
    // البرج وأسعار الوقود
    B.col(384.6, 0, 9.6, 385.4, 9, 10.4, MAT.metal); vbox(384.7, 0, 9.7, 385.3, 7, 10.3, 'iron');
    vbox(383.4, 7, 9.9, 386.6, 11.2, 10.1, 'paintRed');
    sign('وقود الرافدين', 385, 10.5, 10.12, 0, 3, { bg: '#b01818', border: '#ffffff', fg: '#ffffff', nopoi: true }); sign('بنزين محسّن 850', 385, 9.4, 10.12, 0, 3, { bg: '#111', border: '#ffd21e', fg: '#ffd21e' }); sign('بنزين عادي 650', 385, 8.5, 10.12, 0, 3, { bg: '#111', border: '#ffd21e', fg: '#ffd21e' }); sign('زيت الغاز 500', 385, 7.6, 10.12, 0, 3, { bg: '#111', border: '#ffd21e', fg: '#ffd21e' });
    sign('وقود الرافدين', 385, 10.5, 9.88, Math.PI, 3, { bg: '#b01818', border: '#ffffff', fg: '#ffffff' });
    // المتجر: مفتوح من الأمام (باب زجاجي)
    const [sx0, sz0, sx1, sz1] = HW.shop;
    box(sx0, 0, sz0, sx1, 4.2, sz0 + 0.3, 'plasterWhite'); box(sx0, 0, sz0, sx0 + 0.3, 4.2, sz1, 'plasterWhite'); box(sx1 - 0.3, 0, sz0, sx1, 4.2, sz1, 'plasterWhite');
    box(sx0, 4.2, sz0, sx1, 4.6, sz1 + 1.4, 'paintWhite'); vbox(sx0, 0.01, sz0, sx1, 0.03, sz1, 'tileTurq', { faces: 'py', ao: null });
    box(sx0 + 0.3, 0, sz1 - 0.1, 357.6, 3.3, sz1, 'glass'); box(361.4, 0, sz1 - 0.1, sx1 - 0.3, 3.3, sz1, 'glass'); box(sx0, 3.3, sz1 - 0.15, sx1, 4.2, sz1, 'paintRed');
    if (vis) for (const x of [sx0 + 0.3, 357.6, 361.4, sx1 - 0.3]) vbox(x - 0.06, 0, sz1 - 0.14, x + 0.06, 3.3, sz1 + 0.02, 'chrome');
    sign('متجر المحطة', (sx0 + sx1) / 2, 3.75, sz1 + 0.02, 0, 5, { bg: '#b01818', border: '#ffffff', fg: '#ffffff' });
    box(363, 0, -21.5, 370, 1.05, -20.5, 'woodDark'); vbox(362.9, 1.05, -21.6, 370.1, 1.1, -20.4, 'marble'); // الكاونتر
    for (const x of [348, 352]) box(x, 0, -23.6, x + 3, 2.1, -22.8, 'metal'); // رفوف خلفية
    box(347, 0, -18.6, 347.8, 2.2, -16.4, 'glassDark'); B.glow(347.85, 1.4, -17.5, 1.2, 0xbfe8ff); // ثلاجة مرطّبات
    B.light(359, 4, -19, 0xf4f8ff, 2.2, 10, 0);
    B.npc({ x: 366.5, z: -22.2, yaw: 0, pose: 'stand', look: 'repair', stool: false });
    B.npc({ x: 344.5, z: 1.5, yaw: Math.PI / 2, pose: 'stand', look: 'youth', stool: false }); // عامل المضخّة
    // غسيل السيارات وتصليح الإطارات
    box(374, 0, -22, 382, 0.15, -12, 'concrete'); box(374, 0, -22, 374.3, 4, -12, 'paintWhite'); box(381.7, 0, -22, 382, 4, -12, 'paintWhite'); vbox(374, 4, -22, 382, 4.3, -12, 'paintRed');
    if (vis) for (const z of [-19, -15]) for (const x of [375.2, 380.8]) B.geo(() => new THREE.CylinderGeometry(0.4, 0.4, 2.6, 10), T(x, 1.5, z), 'clothGreen');
    sign('غسيل السيارات', 378, 3.6, -11.9, 0, 4, { bg: '#1e4fb0', border: '#ffffff', fg: '#ffffff' });
    box(332, 0, -20, 340, 2.8, -14, 'plasterOchre'); vbox(331.9, 2.8, -20.1, 340.1, 3.05, -13.9, 'iron'); sign('إطارات — تصليح وتبديل', 336, 2.3, -13.85, 0, 5, { bg: '#2a2a2a', border: '#ffb04a', fg: '#ffd76a' });
    if (vis) for (let i = 0; i < 5; i++) B.geo(() => new THREE.TorusGeometry(0.36, 0.14, 8, 16), T(333 + (i % 3) * 0.95, 0.14 + Math.floor(i / 3) * 0.28, -12.6, 0, 1, 1, 1, Math.PI / 2), 'rubber');
    B.chain([344, 0, 6], [356, 0, 6], [368, 0, 6]); B.chain([359.5, 0, -11.6], [359.5, 0, -17.5]);
  }

  // ===== 3) مطعم الطريق (جنوب الطريق) =====
  {
    const R0 = HW.rest;
    vbox(R0.x0, 0, R0.z0 + 0.5, R0.x1, 0.03, R0.z1, 'paving', { faces: 'py', ao: null, exact: true });
    // القاعة: مفتوحة من الشمال
    const hx0 = 406, hx1 = 431, hz0 = 43, hz1 = 58;
    box(hx0, 0, hz1 - 0.3, hx1, 4.6, hz1, 'brickPale'); box(hx0, 0, hz0, hx0 + 0.3, 4.6, hz1, 'brickPale'); box(hx1 - 0.3, 0, hz0, hx1, 4.6, hz1, 'brickPale');
    box(hx0, 3.4, hz0, hx1, 4.6, hz0 + 0.3, 'brickPale'); for (const x of [412, 418.5, 425]) box(x - 0.3, 0, hz0, x + 0.3, 3.4, hz0 + 0.3, 'brickPale');
    box(hx0 - 0.2, 4.6, hz0 - 1.8, hx1 + 0.2, 5.0, hz1 + 0.2, 'paintWhite');
    vbox(hx0, 0.031, hz0, hx1, 0.04, hz1, 'tileBlue', { faces: 'py', ao: null });
    sign('مطعم الطريق', (hx0 + hx1) / 2, 4.0, hz0 - 0.02, Math.PI, 9, { bg: '#5a1a14', border: '#ffd76a', fg: '#ffffff', nopoi: true });
    sign('مطعم الطريق — سمك مسقوف وكباب', 409, 6.4, 33.2, Math.PI, 10, { bg: '#5a1a14', border: '#ffd76a', fg: '#ffffff', glow: 0.4 });
    B.col(408.8, 0, 33.4, 409.2, 6, 33.8, MAT.metal); vbox(408.85, 0, 33.45, 409.15, 5.6, 33.75, 'iron');
    for (const x of [410, 416, 422, 428]) { B.light(x, 4.2, 50.5, 0xffd8a0, 2, 10, 0); B.glow(x, 4.35, 50.5, 0.7, 0xffd8a0); }
    // مطبخ ومشواة بالخلف
    box(426, 0, 54, 430.6, 1.0, 57.6, 'brick'); vbox(426.1, 1.0, 54.1, 430.5, 1.06, 57.5, 'iron'); B.glow(428.3, 1.1, 55.8, 1.4, 0xff6a20, 1); B.light(428.3, 1.6, 55.8, 0xff7a30, 2.2, 7, 1);
    box(408, 0, 56.4, 416, 2.1, 57.6, 'metal'); // ثلاجات وأرفف
    // الجلسة الخارجية تحت مظلّة قماش
    for (const [x, z] of [[389, 35], [401, 35], [389, 50], [401, 50]]) { B.col(x - 0.1, 0, z - 0.1, x + 0.1, 3.2, z + 0.1, MAT.wood); vbox(x - 0.08, 0, z - 0.08, x + 0.08, 3.2, z + 0.08, 'woodDark'); }
    vbox(388.6, 3.2, 34.6, 401.4, 3.28, 50.4, 'clothCream'); if (vis) for (let x = 389; x < 401; x += 2) vbox(x, 3.0, 34.5, x + 1, 3.2, 34.6, 'clothRed');
    // المسقوف: دائرة نار وحولها السمك على عصي
    { const [cx, cz] = HW.rest.cook; box(cx - 1.4, 0, cz - 1.4, cx + 1.4, 0.4, cz + 1.4, 'brick'); vbox(cx - 1.1, 0.4, cz - 1.1, cx + 1.1, 0.42, cz + 1.1, 'charred'); B.glow(cx, 0.75, cz, 2, 0xff6a20, 1); B.light(cx, 1.3, cz, 0xff8a3a, 2.8, 9, 1);
      if (vis) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, x = cx + Math.cos(a) * 1.8, z = cz + Math.sin(a) * 1.8;
        B.geo(() => new THREE.CylinderGeometry(0.02, 0.02, 1.4, 5), T(x, 0.7, z, 0, 1, 1, 1, Math.cos(a) * 0.35, -Math.sin(a) * 0.35), 'deadwood');
        B.geo(() => { const g = new THREE.SphereGeometry(0.3, 10, 6); g.scale(0.25, 1.0, 0.55); return g; }, T(x - Math.cos(a) * 0.15, 1.05, z - Math.sin(a) * 0.15, -a + Math.PI / 2), 'tan'); } }
    // تنّور
    { box(392, 0, 54, 393.6, 1.1, 55.6, 'clay'); if (vis) B.geo(() => new THREE.CylinderGeometry(0.5, 0.75, 1.15, 14), T(392.8, 0.58, 54.8), 'clay'); }
    B.npc({ x: 397, z: 55.6, yaw: Math.PI, pose: 'stand', look: 'baker', stool: false });
    B.npc({ x: 419, z: 46.5, yaw: Math.PI, pose: 'stand', look: 'lablabi', stool: false });
    B.npc({ x: 421.6, z: 54.6, yaw: 0, pose: 'sit', look: 'citizen' }); B.npc({ x: 390.4, z: 46.4, yaw: Math.PI / 2, pose: 'sit', look: 'elder2' });
    B.chain([400, 0, 33], [404, 0, 42], [418, 0, 46], [424, 0, 52]); B.chain([404, 0, 42], [395, 0, 43]);
  }

  // ===== 4) مقلع الرافدين للحصى (حفرة بمدرّجات وطريق ينزل لها) =====
  {
    const [X0, Z0, X1, Z1] = HW.quarry, Y = [0, -1.6, -3.2, -4.8, -6.4];
    const Rk = k => [X0 + 5 * k, Z0 + 5 * k, X1 - 5 * k, Z1 - 5 * k];
    const top = (x0, z0, x1, z1, y, m) => box(x0, -8, z0, x1, y, z1, m, { ao: null });
    for (let k = 1; k <= 3; k++) { const [a0, b0, a1, b1] = Rk(k - 1), [c0, d0, c1, d1] = Rk(k), y = Y[k], m = k % 2 ? 'graveDirt' : 'mud';
      top(a0, b0, a1, d0, y, m); top(a0, d1, a1, b1, y, m); top(a0, d0, c0, d1, y, m); top(c1, d0, a1, d1, y, m); }
    { const [a0, b0, a1, b1] = Rk(3); top(a0, b0, a1, b1, Y[4], 'sand'); }
    // جدار الحافة الخارجي وسياج
    vbox(X0 - 0.2, -1.6, Z0 - 0.2, X1 + 0.2, 0.02, Z0, 'graveDirt'); vbox(X0 - 0.2, -1.6, Z1, X1 + 0.2 - 10, 0.02, Z1 + 0.2, 'graveDirt'); vbox(X0 - 0.2, -1.6, Z0, X0, 0.02, Z1, 'graveDirt'); vbox(X1, -1.6, Z0, X1 + 0.2, 0.02, Z1, 'graveDirt');
    for (const [x0, z0, x1, z1] of [[X0 - 1, Z0 - 1, X1 + 1, Z0 - 0.9], [X0 - 1, Z0 - 1, X0 - 0.9, Z1 + 1], [X1 + 0.9, Z0 - 1, X1 + 1, Z1 + 1], [X0 - 1, Z1 + 0.9, X1 - 11, Z1 + 1]]) {
      B.col(x0, 0, z0, x1, 1.4, z1, MAT.metal, F.THIN);
      if (vis) { vbox(x0, 1.2, z0, x1, 1.25, z1, 'iron'); for (let t = 0; t < Math.max(x1 - x0, z1 - z0); t += 3) { const x = x1 - x0 > 1 ? x0 + t : x0, z = x1 - x0 > 1 ? z0 : z0 + t; vbox(x - 0.04, 0, z - 0.04, x + 0.04, 1.45, z + 0.04, 'iron'); } }
    }
    // المنحدرات: 8 درجات كل واحدة 0.2
    const ramp = (ax, az, bx, bz, w, ya, yb, base) => { const n = 8; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, y = ya + (yb - ya) * (i + 0.5) / n, x0 = ax + (bx - ax) * t0, x1 = ax + (bx - ax) * t1, z0 = az + (bz - az) * t0, z1 = az + (bz - az) * t1;
      if (ax === bx) box(ax - w / 2, base, Math.min(z0, z1), ax + w / 2, y, Math.max(z0, z1), 'graveDirt', { ao: null }); else box(Math.min(x0, x1), base, az - w / 2, Math.max(x0, x1), y, az + w / 2, 'graveDirt', { ao: null }); } };
    ramp(525, -12, 525, -27, 10, 0, -1.6, -8); ramp(525, -31.5, 509, -31.5, 5, -1.6, -3.2, -3.4); ramp(460, -36.5, 476, -36.5, 5, -3.2, -4.8, -5); ramp(510, -39, 510, -51, 10, -4.8, -6.4, -6.6);
    vbox(519.6, -1.6, -24, 520, 0.02, -12, 'stone'); vbox(530, -1.6, -24, 530.4, 0.02, -12, 'stone');
    vbox(520, 0.03, -12, 530, 0.05, -1.5, 'graveDirt', { faces: 'py', ao: null }); // طريق ترابي من الشارع
    sign('مقلع الرافدين للحصى والرمل', 525, 3.4, -11.6, 0, 7, { bg: '#5a4a2a', border: '#ffd21e', fg: '#ffffff' });
    sign('ممنوع الدخول لغير العاملين', 525, 2.5, -11.6, 0, 5, { bg: '#ffd21e', border: '#111', fg: '#111' });
    for (const x of [519.4, 530.6]) { B.col(x - 0.15, 0, -11.8, x + 0.15, 3.8, -11.4, MAT.metal); vbox(x - 0.12, 0, -11.75, x + 0.12, 3.8, -11.45, 'iron'); }
    // أكوام حصى ورمل وكسّارة وحزام ناقل وحفّارة
    const pile = (x, y, z, r, h, m) => { B.col(x - r * 0.5, y, z - r * 0.5, x + r * 0.5, y + h * 0.55, z + r * 0.5, MAT.sand); geo(() => new THREE.ConeGeometry(r, h, 14, 1), T(x, y + h / 2, z, rv() * 6), m); };
    pile(478, -6.4, -52, 5, 4, 'graveDirt'); pile(490, -6.4, -48, 4, 3.2, 'sand'); pile(470, -6.4, -44, 3.4, 2.6, 'basalt'); pile(500, -6.4, -56, 3, 2.4, 'sand');
    pile(462, 0, -16, 5, 3.6, 'sand'); pile(474, 0, -18, 4, 3, 'graveDirt'); pile(540, 0, -40, 5.5, 4.5, 'graveDirt'); pile(544, 0, -56, 4.5, 3.6, 'sand');
    box(486, -6.4, -58, 492, -2.4, -53, 'rust'); box(487, -2.4, -57.5, 491, -1.2, -53.5, 'iron'); vbox(486.5, -1.2, -57, 490.5, -0.9, -54, 'paintOrange');
    if (vis) { const L = 22, a = Math.atan2(6.4, L); B.geo(() => new THREE.BoxGeometry(1.2, 0.2, L), T(489, -3.2 + 0.0, -45, 0, 1, 1, 1, a, 0), 'rubber'); for (let i = 0; i < 4; i++) B.geo(() => new THREE.BoxGeometry(0.16, 3.6, 0.16), T(489, -4.8 + i * 1.4, -51 + i * 5, 0), 'iron'); }
    // حفّارة صفراء متروكة (ديكور)
    { const ex = 500, ez = -44, y = -6.4; box(ex - 1.4, y, ez - 2, ex + 1.4, y + 0.9, ez + 2, 'dark'); box(ex - 1.3, y + 0.9, ez - 1.6, ex + 1.3, y + 2.2, ez + 1.4, 'paintOrange'); vbox(ex - 1.1, y + 2.2, ez - 1.4, ex + 0.2, y + 3.4, ez + 0.1, 'paintOrange'); vbox(ex - 1.05, y + 2.4, ez - 1.41, ex + 0.15, y + 3.2, ez - 1.38, 'glassDark');
      if (vis) { B.geo(() => new THREE.BoxGeometry(0.5, 0.5, 4.2), T(ex + 0.6, y + 3.0, ez - 3.2, 0, 1, 1, 1, -0.5, 0), 'paintOrange'); B.geo(() => new THREE.BoxGeometry(0.4, 0.4, 3), T(ex + 0.6, y + 2.6, ez - 5.6, 0, 1, 1, 1, 0.9, 0), 'paintOrange'); B.geo(() => new THREE.BoxGeometry(1.4, 0.9, 0.9), T(ex + 0.6, y + 0.9, ez - 6.4), 'gunmetal'); } }
    // كرفان العمّال
    box(534, 0, -30, 542, 2.8, -26, 'paintWhite'); vbox(533.9, 2.8, -30.1, 542.1, 2.95, -25.9, 'iron'); vbox(536, 1.2, -25.99, 538, 2.1, -25.95, 'glassDark'); vbox(539.5, 0, -25.99, 540.6, 2.1, -25.95, 'woodDark');
    B.npc({ x: 537, z: -24.6, yaw: Math.PI, pose: 'sit', look: 'repair' });
    for (const [x, z] of [[455, -22], [532, -70]]) { B.col(x - 0.2, 0, z - 0.2, x + 0.2, 8, z + 0.2, MAT.metal); vbox(x - 0.12, 0, z - 0.12, x + 0.12, 8, z + 0.12, 'iron'); vbox(x - 1, 7.6, z - 0.2, x + 1, 8.3, z + 0.2, 'lampWhite'); B.light(x, 7.4, z + (z < -40 ? 2 : -2), 0xf4f8ff, 3, 26, 0); }
  }

  // ===== 5) قرية أم النخيل =====
  {
    const [X0, Z0, X1, Z1] = HW.village;
    vbox(560, 0.03, -16, 570, 0.05, -2, 'graveDirt', { faces: 'py', ao: null }); vbox(X0, 0.03, -26, X1, 0.05, -16, 'graveDirt', { faces: 'py', ao: null }); vbox(596, 0.03, Z0, 604, 0.05, -26, 'graveDirt', { faces: 'py', ao: null });
    sign('قرية أم النخيل ترحّب بكم', 565, 3.1, -3.4, 0, 6, { bg: '#2a5a2a', border: '#ffffff', fg: '#ffffff' }); for (const x of [562, 568]) { B.col(x - 0.1, 0, -3.6, x + 0.1, 3.6, -3.2, MAT.metal); vbox(x - 0.08, 0, -3.55, x + 0.08, 3.6, -3.25, 'iron'); }
    // بيت طين بحوش: الجدران حوله وباب
    const house = (x0, z0, x1, z1, h, gate, m) => {
      box(x0 + 2, 0, z0 + 2, x1 - 2, h, z1 - 2, m); vbox(x0 + 1.9, h, z0 + 1.9, x1 - 1.9, h + 0.45, z1 - 1.9, m);
      // الحوش (ارتفاع 2) مع فتحة الباب
      const gw = 1.6, gx = (x0 + x1) / 2;
      if (gate === 's') { box(x0, 0, z1 - 0.3, gx - gw / 2, 2, z1, m); box(gx + gw / 2, 0, z1 - 0.3, x1, 2, z1, m); } else box(x0, 0, z1 - 0.3, x1, 2, z1, m);
      if (gate === 'n') { box(x0, 0, z0, gx - gw / 2, 2, z0 + 0.3, m); box(gx + gw / 2, 0, z0, x1, 2, z0 + 0.3, m); } else box(x0, 0, z0, x1, 2, z0 + 0.3, m);
      box(x0, 0, z0, x0 + 0.3, 2, z1, m); box(x1 - 0.3, 0, z0, x1, 2, z1, m);
      if (vis) {
        vbox(gx - 0.6, 0, (gate === 's' ? z1 - 2.02 : z0 + 1.98), gx + 0.6, 2.1, (gate === 's' ? z1 - 1.98 : z0 + 2.02), 'woodBlue'); // باب البيت
        for (const s of [-1, 1]) vbox(gx + s * 2.2 - 0.4, 1.3, (gate === 's' ? z1 - 2.03 : z0 + 1.97), gx + s * 2.2 + 0.4, 2.0, (gate === 's' ? z1 - 1.97 : z0 + 2.03), 'latticeBlue');
        // خزّانات ماي سود وصحن ستلايت على السطح
        B.geo(() => new THREE.CylinderGeometry(0.55, 0.55, 1.1, 12), T(x0 + 3, h + 0.55, z0 + 3), 'dark'); if (rv() < 0.7) B.geo(() => new THREE.CylinderGeometry(0.55, 0.55, 1.1, 12), T(x0 + 4.3, h + 0.55, z0 + 3), 'dark');
        const d = new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, 0.9); B.geo(d, T(x1 - 3, h + 0.7, z0 + 3, rv() * 6, 1, 1, 1, -0.9, 0), 'paintWhite');
        // تنّور وحبل غسيل
        B.geo(() => new THREE.CylinderGeometry(0.42, 0.62, 1.0, 12), T(x1 - 1, 0.5, z0 + 1, 0), 'clay');
        vbox(x0 + 0.8, 1.7, (z0 + z1) / 2 - 0.01, x0 + 0.84, 1.72, (z0 + z1) / 2 + 0.01, 'rubber');
      }
    };
    const HS = [[558, -76, 572, -62, 3.4, 's', 'mud'], [576, -76, 592, -60, 3.6, 's', 'clay'], [608, -76, 622, -62, 3.2, 's', 'mud'], [626, -76, 644, -62, 3.6, 's', 'plasterOchre'], [558, -48, 574, -32, 3.4, 'n', 'mud'], [578, -48, 592, -34, 3.2, 'n', 'plasterOchre'], [610, -50, 624, -34, 3.4, 'n', 'clay'], [628, -48, 644, -34, 3.6, 'n', 'mud']];
    for (const h of HS) house(...h);
    // الجامع بمنارة وقبّة
    { const mx = 600, mz = -46; box(mx - 4.5, 0, mz - 4.5, mx + 4.5, 5, mz + 4.5, 'plasterWhite'); vbox(mx - 4.6, 5, mz - 4.6, mx + 4.6, 5.35, mz + 4.6, 'tileTurq');
      geo(() => new THREE.SphereGeometry(3.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), T(mx, 5.3, mz), 'tileTurq'); geo(() => new THREE.CylinderGeometry(3.3, 3.3, 0.5, 18), T(mx, 5.4, mz), 'plasterWhite');
      geo(() => new THREE.SphereGeometry(0.16, 8, 6), T(mx, 8.75, mz), 'gold'); geo(() => new THREE.TorusGeometry(0.3, 0.05, 6, 14, Math.PI * 1.6), T(mx, 9.2, mz, 0, 1, 1, 1, 0, Math.PI * 0.7), 'gold');
      B.col(mx + 4.6, 0, mz + 2.6, mx + 6.4, 15, mz + 4.4, MAT.brick); geo(() => new THREE.CylinderGeometry(0.75, 0.95, 14, 12), T(mx + 5.5, 7, mz + 3.5), 'brickPale'); geo(() => new THREE.CylinderGeometry(1.25, 1.0, 0.6, 12), T(mx + 5.5, 11.4, mz + 3.5), 'tileTurq'); geo(() => new THREE.ConeGeometry(0.8, 2.4, 12), T(mx + 5.5, 15.2, mz + 3.5), 'tileTurq');
      vbox(mx - 1, 0, mz + 4.49, mx + 1, 2.6, mz + 4.53, 'woodGreen'); sign('جامع القرية', mx, 3.5, mz + 4.56, 0, 3, { bg: '#0f5a34', border: '#d8b44a', fg: '#ffffff' });
      B.light(mx, 3, mz + 6, 0xbfffd0, 1.6, 9, 0); B.npc({ x: mx - 2, z: mz + 5.6, yaw: Math.PI, pose: 'sit', look: 'sheikh' }); B.npc({ x: mx + 1.4, z: mz + 5.8, yaw: Math.PI, pose: 'sit', look: 'elder2' }); }
    // خزّان ماي القرية على أعمدة ومولّدة
    { for (const [x, z] of [[582, -24], [586, -24], [582, -20], [586, -20]]) { B.col(x - 0.15, 0, z - 0.15, x + 0.15, 9, z + 0.15, MAT.metal); vbox(x - 0.12, 0, z - 0.12, x + 0.12, 9, z + 0.12, 'iron'); } geo(() => new THREE.CylinderGeometry(2.6, 2.6, 3.4, 16), T(584, 10.7, -22), 'paintWhite'); geo(() => new THREE.ConeGeometry(2.7, 0.9, 16), T(584, 12.85, -22), 'paintWhite'); sign('أم النخيل', 584, 10.8, -19.38, 0, 4, { bg: '#ffffff', border: '#ffffff', fg: '#1e4fb0' }, 0.8); }
    { box(616, 0, -24, 621, 2, -21, 'paintOrange'); vbox(615.9, 2, -24.1, 621.1, 2.1, -20.9, 'iron'); sign('مولّدة أبو كرار', 618.5, 1.4, -20.88, 0, 3.4, { bg: '#2a2a2a', border: '#ffb04a', fg: '#ffd76a' });
      if (vis) for (let i = 0; i < 6; i++) { const x = 560 + i * 15; vbox(x - 0.08, 0, -27.2, x + 0.08, 7, -27, 'woodDark'); vbox(x - 7.5, 6.6, -27.12, x + 7.5, 6.63, -27.08, 'rubber'); } }
    // حظيرة غنم بسياج خشبي
    { const px0 = 646, pz0 = -60, px1 = 662, pz1 = -46; for (const [x0, z0, x1, z1] of [[px0, pz0, px1, pz0 + 0.12], [px0, pz1 - 0.12, px1 - 3, pz1], [px0, pz0, px0 + 0.12, pz1], [px1 - 0.12, pz0, px1, pz1]]) { B.col(x0, 0, z0, x1, 1.1, z1, MAT.wood, F.THIN); vbox(x0, 0.8, z0, x1, 0.9, z1, 'wood'); vbox(x0, 0.35, z0, x1, 0.45, z1, 'wood'); }
      if (vis) for (let i = 0; i < 9; i++) { const x = px0 + 2 + rv() * 12, z = pz0 + 2 + rv() * 10, ry = rv() * 6; B.geo(() => { const g = new THREE.SphereGeometry(0.42, 10, 8); g.scale(0.7, 0.62, 1.15); return g; }, T(x, 0.62, z, ry), 'porcelain'); B.geo(() => new THREE.SphereGeometry(0.16, 8, 6), T(x - Math.sin(ry) * 0.5, 0.78, z - Math.cos(ry) * 0.5, ry), 'dark'); for (const [a, b] of [[-0.15, -0.3], [0.15, -0.3], [-0.15, 0.3], [0.15, 0.3]]) B.geo(() => new THREE.CylinderGeometry(0.04, 0.04, 0.45, 5), T(x + Math.cos(ry) * a + Math.sin(ry) * b, 0.22, z - Math.sin(ry) * a + Math.cos(ry) * b), 'dark'); }
      if (vis) for (let i = 0; i < 4; i++) B.geo(() => new THREE.CylinderGeometry(0.7, 0.7, 1.1, 14), T(666 + i * 1.6, 0.55, -50 + (i % 2) * 1.5, 0, 1, 1, 1, Math.PI / 2, 0), 'dates'); // لفّات تبن
      B.npc({ x: 650, z: -44.5, yaw: Math.PI, pose: 'stand', look: 'shepherd', stool: false }); }
    // حقول خضراء
    for (const [x0, z0, x1, z1] of [[650, -78, 690, -64], [668, -44, 690, -16], [604, -12, 640, -4]]) { vbox(x0, 0.02, z0, x1, 0.05, z1, 'grass', { faces: 'py', ao: null }); if (vis) for (let z = z0 + 1; z < z1; z += 2) vbox(x0 + 0.5, 0.05, z, x1 - 0.5, 0.3, z + 0.35, 'leafGreen', { ao: null }); }
    // بستان نخيل القرية
    for (let i = 0; i < 26; i++) { const x = X0 + 3 + ((i * 37) % 88); if (x > 594 && x < 607) continue; palm(x, i % 3 === 0 ? -56 : -28.5 + (i % 2) * 1.5, 6 + (i % 4), 0.1, i); }
    for (const [x, z, yaw, look] of [[571, -59.6, Math.PI, 'elder2'], [612, -31.6, 0, 'citizen'], [632, -59.8, Math.PI, 'youth']]) B.npc({ x, z, yaw, pose: 'sit', look });
    B.chain([566, 0, -6], [566, 0, -20], [584, 0, -21], [600, 0, -30], [600, 0, -40]); B.chain([566, 0, -20], [575, 0, -28], [575, 0, -56]); B.chain([600, 0, -30], [618, 0, -28], [636, 0, -28]);
  }

  // ===== 6) البساتين جنوب الطريق =====
  {
    for (const [x0, z0, x1, z1] of [[282, 64, 380, 146], [442, 66, 588, 146]]) {
      box(x0, 0, z0, x1, 1.6, z0 + 0.35, 'mud'); box(x0, 0, z1 - 0.35, x1, 1.6, z1, 'mud'); box(x0, 0, z0, x0 + 0.35, 1.6, z1, 'mud');
      box(x1 - 0.35, 0, z0, x1, 1.6, (z0 + z1) / 2 - 2, 'mud'); box(x1 - 0.35, 0, (z0 + z1) / 2 + 2, x1, 1.6, z1, 'mud');
      vbox(x0, 0.02, z0, x1, 0.04, z1, 'graveDirt', { faces: 'py', ao: null });
      for (let x = x0 + 6; x < x1 - 4; x += 11) for (let z = z0 + 6; z < z1 - 4; z += 11) palm(x + ((x * 7 + z) % 3), z + ((x + z * 3) % 3), 6.5 + ((x + z) % 4), 0.08, x + z);
      vbox(x0 + 1, -0.3, (z0 + z1) / 2 - 0.6, x1 - 1, 0.02, (z0 + z1) / 2 + 0.6, 'mud', { faces: 'py', ao: null }); // ساقية
    }
    sign('بستان الحاج عبّاس', 380.4, 2.2, 105 + 3, Math.PI / 2, 4, { bg: '#3a2a14', border: '#d8b44a', fg: '#ffffff' });
  }

  // ===== 7) كراج النقل الخارجي =====
  {
    const [X0, Z0, X1, Z1] = HW.bus;
    vbox(X0, 0.03, Z0, X1, 0.05, Z1, 'asphalt', { faces: 'py', ao: null, exact: true });
    for (let x = X0 + 4; x < X1 - 4; x += 6) ribbon(x, x + 0.14, -13 - 30, -13 - 20, 0.06, 'paintWhite');
    box(704, 0, -32, 752, 4.2, -26, 'brickPale'); vbox(703.8, 4.2, -32.2, 752.2, 4.6, -25.8, 'concrete');
    if (vis) for (let x = 706; x < 750; x += 4) vbox(x, 1.2, -25.99, x + 2.2, 3, -25.95, 'glassDark');
    sign('كراج النقل الخارجي', 728, 5.2, -25.78, 0, 12, { bg: '#16324a', border: '#d8b44a', fg: '#ffffff' });
    sign('بغداد · تكريت · سامرّاء · البصرة · الموصل', 728, 3.6, -25.78, 0, 10, { bg: '#111', border: '#5ac8ff', fg: '#ffd76a', glow: 0.5 });
    // مظلّة الانتظار ومقاعد
    for (const x of [712, 724, 736, 748]) { B.col(x - 0.12, 0, 3.6, x + 0.12, 3.4, 3.84, MAT.metal); vbox(x - 0.1, 0, 3.62, x + 0.1, 3.4, 3.82, 'iron'); }
    vbox(710, 3.4, 2.2, 750, 3.55, 6.4, 'paintWhite');
    for (let x = 714; x < 748; x += 6) { box(x, 0, 3.8, x + 3.2, 0.48, 4.4, 'wood'); vbox(x, 0.48, 4.3, x + 3.2, 0.95, 4.4, 'wood'); }
    for (const [x, z, yaw, look] of [[715.5, 4.1, Math.PI, 'citizen'], [721.4, 4.1, Math.PI, 'pilgrim'], [733, 4.1, Math.PI, 'elder2']]) B.npc({ x, z, yaw, pose: 'sit', look });
    B.npc({ x: 740, z: -6, yaw: 0, pose: 'stand', look: 'youth', stool: false }); // سائق ينادي
    for (let x = 714; x < 750; x += 9) { B.light(x, 3.2, 4.3, 0xfff0d8, 1.6, 8, 0); B.glow(x, 3.3, 4.3, 0.6, 0xfff0d8); }
    B.chain([712, 0, 7.5], [728, 0, 7.5], [746, 0, 7.5]); B.chain([728, 0, 7.5], [728, 0, -20]);
  }
  // مواقف الانتظار على الطريق
  for (const s of HW.stops) {
    if (s.id === 'bus') continue;
    const f = s.z < roadZ(s.x) ? 1 : -1, x = s.x, z = s.z; // الوجه باتجاه الشارع
    B.col(x - 2.2, 0, z - 0.1 * f - 0.08, x - 2.0, 2.8, z - 0.1 * f + 0.08, MAT.metal); B.col(x + 2.0, 0, z - 0.1 * f - 0.08, x + 2.2, 2.8, z - 0.1 * f + 0.08, MAT.metal);
    vbox(x - 2.2, 0, z - 1.2 * f - 0.06, x + 2.2, 2.6, z - 1.2 * f + 0.06, 'glass'); vbox(x - 2.4, 2.6, z - 1.5 * f - 0.5, x + 2.4, 2.75, z + 0.4 * f, 'paintWhite');
    box(x - 1.6, 0, z - 0.8 * f - 0.2, x + 1.6, 0.48, z - 0.8 * f + 0.2, 'wood');
    sign(s.name, x, 3.05, z + 0.42 * f, f > 0 ? 0 : Math.PI, 4.2, { bg: '#1a4ac0', border: '#ffffff', fg: '#ffffff' });
  }

  // ===== 8) بحيرة السمّاكة =====
  {
    const L = HW.lake;
    B.water.push({ x: (L.x0 + L.x1) / 2, y: L.y, z: (L.z0 + L.z1) / 2, w: L.x1 - L.x0, d: L.z1 - L.z0 });
    // القاع والشاطئ: شبكة ارتفاعات للرسم، وصناديق تصادم (شرائح ضيقة قرب الشاطئ حتى المشي سلس)
    if (vis) { const nx = 64, nz = 50, g = new THREE.PlaneGeometry(L.x1 - L.x0, L.z1 - 31, nx, nz); g.rotateX(-Math.PI / 2); g.translate((L.x0 + L.x1) / 2, 0, (31 + L.z1) / 2);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, lakeY(p.getX(i), p.getZ(i)) + 0.02); g.computeVertexNormals(); B.geo(g, new THREE.Matrix4(), 'sand'); }
    for (let x = L.x0; x < L.x1; x += 6) for (let z = 31; z < L.z1;) {
      const dz = z < 56 ? 1.2 : 8, x1 = Math.min(L.x1, x + 6), z1 = Math.min(L.z1, z + dz), y = Math.max(lakeY(x, z), lakeY(x1, z), lakeY(x, z1), lakeY(x1, z1));
      B.col(x, -6, z, x1, y, z1, MAT.sand); z = z1;
    }
    // حواف الأرض حول البحيرة (شكل طبيعي بدل المستطيل)
    const blob = (x, z, r, top) => { B.col(x - r * 0.9, -6, z - r * 0.42, x + r * 0.9, top, z + r * 0.42, MAT.sand); B.col(x - r * 0.42, -6, z - r * 0.9, x + r * 0.42, top, z + r * 0.9, MAT.sand); B.col(x - r * 0.7, -6, z - r * 0.7, x + r * 0.7, top, z + r * 0.7, MAT.sand); geo(() => new THREE.CylinderGeometry(r, r * 1.25, 6.2, 20), T(x, top - 3.1, z), 'sand'); };
    for (let z = 46, i = 0; z < L.z1 + 4; z += 10, i++) { blob(L.x0 - 1, z, 7 + ((i * 5) % 4), 0.05); blob(L.x1 + 1, z, 7 + ((i * 3) % 5), 0.05); }
    for (let x = L.x0 + 6, i = 0; x < L.x1; x += 11, i++) blob(x, L.z1 + 1, 8 + ((i * 7) % 5), 0.05);
    // الجزيرة
    { const [ix, iz, ir] = HW.island; blob(ix, iz, ir, 0.4); geo(() => new THREE.CylinderGeometry(ir * 0.85, ir * 0.95, 0.4, 22), T(ix, 0.25, iz), 'grass');
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.4; palm(ix + Math.cos(a) * 4.5, iz + Math.sin(a) * 4.5, 6 + i % 3, 0.25, a); }
      box(ix - 1.6, 0.4, iz - 1.4, ix + 1.6, 2.6, iz + 1.4, 'woodDark'); vbox(ix - 2.2, 2.6, iz - 2, ix + 2.2, 2.8, iz + 2, 'sack'); sign('كوخ الصيّاد', ix, 2.2, iz - 1.42, Math.PI, 2.4, { bg: '#3a2a14', border: '#d8b44a', fg: '#ffffff' });
      B.npc({ x: ix - 3.2, z: iz - 6.8, yaw: Math.PI, pose: 'sit', look: 'fisher' }); }
    // الجسر الخشبي (فيه تصادم) ورصيف الزوارق بنهايته
    { const P = HW.pier, y = 0.32; box(P.x - 2, y - 0.14, P.z0, P.x + 2, y, P.z1 - 4, 'wood', { ao: null }); box(P.x - 10, y - 0.14, P.z1 - 4, P.x + 10, y, P.z1, 'wood', { ao: null });
      for (let z = P.z0; z < P.z1; z += 3) for (const s of [-1, 1]) vbox(P.x + s * 1.9 - 0.12, -4, z - 0.12, P.x + s * 1.9 + 0.12, y + 0.95, z + 0.12, 'woodDark');
      for (const s of [-1, 1]) { B.col(P.x + s * 2 - 0.06, y, P.z0, P.x + s * 2 + 0.06, y + 1, P.z1 - 4, MAT.wood, F.THIN); vbox(P.x + s * 1.97 - 0.05, y + 0.85, P.z0, P.x + s * 1.97 + 0.05, y + 0.95, P.z1 - 4, 'woodDark'); }
      for (let x = P.x - 10; x <= P.x + 10; x += 2.5) for (const z of [P.z1 - 4, P.z1]) vbox(x - 0.12, -4, z - 0.12, x + 0.12, y + 0.4, z + 0.12, 'woodDark');
      if (vis) for (let z = P.z0; z < P.z1 - 4; z += 0.5) vbox(P.x - 1.95, y, z, P.x + 1.95, y + 0.005, z + 0.04, 'woodDark', { faces: 'py' });
      for (const x of [P.x - 9, P.x + 9]) { B.light(x, 2.6, P.z1 - 1, 0xffd08a, 1.8, 10, 0); B.glow(x, 2.7, P.z1 - 1, 0.6, 0xffd08a); vbox(x - 0.06, y, P.z1 - 1.06, x + 0.06, 2.6, P.z1 - 0.94, 'iron'); }
      B.chain([P.x, y, P.z0 + 1], [P.x, y, P.z1 - 6], [P.x, y, P.z1 - 2]); }
    // الكورنيش والشاطئ
    vbox(652, 0.03, 29, 792, 0.06, 33, 'paving', { faces: 'py', ao: null, exact: true }); box(652, 0, 33, 792, 0.18, 33.3, 'concrete');
    for (let x = 671; x < 790; x += 22) { const [lx, lz] = [x, 30]; B.col(lx - 0.12, 0, lz - 0.12, lx + 0.12, 4.5, lz + 0.12, MAT.metal); vbox(lx - 0.08, 0, lz - 0.08, lx + 0.08, 4.5, lz + 0.08, 'iron'); vbox(lx - 0.25, 4.4, lz - 0.25, lx + 0.25, 4.7, lz + 0.25, 'lampWhite'); B.light(lx, 4.3, lz + 1, 0xffd8a8, 1.8, 12, 0); B.glow(lx, 4.55, lz, 0.7, 0xffd8a8); }
    for (let x = 670; x < 790; x += 22) palm(x, 31.2, 7 + (x % 3), 0.12, x);
    // مظلّات وكراسي بحر
    if (vis) for (let x = 662; x < 784; x += 13) { const z = 36.2 + (x % 2), y = lakeY(x, z); B.geo(() => new THREE.CylinderGeometry(0.04, 0.04, 2.8, 6), T(x, y + 1.2, z), 'chrome');
      const um = pk(['clothRed', 'clothGreen', 'tileBlue', 'clothCream']); B.geo(() => new THREE.ConeGeometry(1.6, 0.55, 12, 1, true), T(x, y + 2.45, z), um);
      for (const s of [-1, 1]) { const cy = lakeY(x + s, z); B.geo(() => new THREE.BoxGeometry(0.6, 0.08, 1.7), T(x + s * 1.0, cy + 0.3, z + 0.2, 0), 'woodBlue'); B.geo(() => new THREE.BoxGeometry(0.6, 0.06, 0.7), T(x + s * 1.0, cy + 0.58, z - 0.62, 0, 1, 1, 1, 0.9, 0), 'woodBlue'); }
      if (rv() < 0.5) B.geo(() => new THREE.SphereGeometry(0.17, 10, 8), T(x + 2.2, lakeY(x + 2.2, z + 1.4) + 0.17, z + 1.4), 'paintRed'); }
    for (let x = 662; x < 784; x += 13) { const z = 36.2 + (x % 2); B.col(x - 0.08, -0.4, z - 0.08, x + 0.08, 2.4, z + 0.08, MAT.metal, F.THIN); }
    // برج المنقذ
    { const lx = 724, lz = 35.5; for (const [x, z] of [[lx - 1, lz - 1], [lx + 1, lz - 1], [lx - 1, lz + 1], [lx + 1, lz + 1]]) { B.col(x - 0.1, -0.5, z - 0.1, x + 0.1, 3, z + 0.1, MAT.wood); vbox(x - 0.08, -0.5, z - 0.08, x + 0.08, 3, z + 0.08, 'woodDark'); }
      box(lx - 1.3, 3, lz - 1.3, lx + 1.3, 3.15, lz + 1.3, 'wood'); vbox(lx - 1.3, 3.15, lz - 1.3, lx + 1.3, 4, lz - 1.2, 'paintRed'); vbox(lx - 1.4, 5, lz - 1.4, lx + 1.4, 5.15, lz + 1.4, 'paintRed'); for (const [x, z] of [[lx - 1.25, lz - 1.25], [lx + 1.25, lz - 1.25], [lx - 1.25, lz + 1.25], [lx + 1.25, lz + 1.25]]) vbox(x - 0.04, 3.15, z - 0.04, x + 0.04, 5, z + 0.04, 'woodDark');
      sign('منقذ', lx, 3.6, lz - 1.32, Math.PI, 1.6, { bg: '#c01818', border: '#ffffff', fg: '#ffffff' }); B.npc({ x: lx, z: lz, y: 3.15, yaw: Math.PI, pose: 'sit', look: 'youth', stool: true }); }
    sign('بحيرة السمّاكة — شاطئ العائلات', 664, 3.2, 28.8, Math.PI, 7, { bg: '#1a6a9a', border: '#ffffff', fg: '#ffffff' }); for (const x of [661, 667]) { B.col(x - 0.1, 0, 28.6, x + 0.1, 3.6, 29, MAT.metal); vbox(x - 0.08, 0, 28.65, x + 0.08, 3.6, 28.95, 'iron'); }
    sp(700, 11.8, 'ممنوع السباحة بعد الغروب', Math.PI);
    // كشك المرطّبات
    { const [kx, kz] = HW.kiosk; box(kx - 2.5, 0, kz - 1.8, kx + 2.5, 2.7, kz + 0.2, 'plasterBlue'); vbox(kx - 2.7, 2.7, kz - 2, kx + 2.7, 2.9, kz + 1.2, 'paintWhite'); vbox(kx - 2.2, 1.0, kz + 0.2, kx + 2.2, 1.05, kz + 0.7, 'marble');
      sign('مرطّبات البحيرة', kx, 3.25, kz + 1.22, 0, 4, { bg: '#1a6a9a', border: '#ffffff', fg: '#ffffff' }); B.npc({ x: kx, z: kz - 0.8, yaw: 0, pose: 'stand', look: 'lablabi', stool: false }); }
    // سوق السمك (بسطيات تحت مظلّات) وتأجير الزوارق
    { const [fx, fz] = HW.fishMarket;
      for (let i = 0; i < 4; i++) { const x = fx - 9 + i * 6; box(x - 2, 0, fz - 0.6, x + 2, 0.95, fz + 0.6, 'woodDark'); vbox(x - 1.9, 0.95, fz - 0.5, x + 1.9, 1.0, fz + 0.5, 'porcelain');
        if (vis) for (let k = 0; k < 9; k++) B.geo(() => { const g = new THREE.SphereGeometry(0.22, 10, 6); g.scale(0.35, 0.22, 1.3); return g; }, T(x - 1.6 + (k % 5) * 0.75, 1.07, fz - 0.25 + Math.floor(k / 5) * 0.5, 0.3 * (k % 2)), pk(['chrome', 'olive', 'tan']));
        for (const [ax, az] of [[x - 2, fz - 1.5], [x + 2, fz - 1.5], [x - 2, fz + 1.5], [x + 2, fz + 1.5]]) vbox(ax - 0.05, 0, az - 0.05, ax + 0.05, 2.7, az + 0.05, 'wood');
        vbox(x - 2.3, 2.7, fz - 1.8, x + 2.3, 2.78, fz + 1.8, i % 2 ? 'clothGreen' : 'clothCream'); }
      sign('سوق السمك', fx, 3.3, fz - 1.85, Math.PI, 5, { bg: '#1a6a9a', border: '#ffffff', fg: '#ffffff' });
      B.npc({ x: fx - 6, z: fz + 1.4, yaw: 0, pose: 'stand', look: 'fisher', stool: false }); B.npc({ x: fx + 6, z: fz + 1.3, yaw: 0, pose: 'sit', look: 'elder2' });
      const [bx, bz] = HW.boatRent; box(bx - 2.2, 0, bz - 1.6, bx + 2.2, 2.6, bz + 1.6, 'woodBlue'); vbox(bx - 2.5, 2.6, bz - 1.9, bx + 2.5, 2.8, bz + 1.9, 'paintWhite');
      sign('تأجير الزوارق', bx, 2.1, bz - 1.62, Math.PI, 3.8, { bg: '#0d3a5a', border: '#ffffff', fg: '#ffffff' }); sign('تأجير الزوارق', bx, 2.1, bz + 1.62, 0, 3.8, { bg: '#0d3a5a', border: '#ffffff', fg: '#ffffff' });
      B.npc({ x: bx - 3, z: bz + 0.2, yaw: Math.PI / 2, pose: 'sit', look: 'citizen' }); }
    // قوارب خشبية مسحوبة على الرمل (ديكور)
    if (vis) for (const [x, z, ry] of [[614, 37.5, 0.3], [622, 38.4, -0.2], [776, 37, 1.2]]) { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(Math.sin(t * Math.PI) * 0.75 + 0.05, (t - 0.5) * 5)); } const g = new THREE.LatheGeometry(pts, 10, Math.PI, Math.PI); g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); B.geo(g, T(x, lakeY(x, z) + 0.55, z, ry, 1, 0.7, 1), 'woodDark'); }
    // جلوس على الشاطئ
    for (const [x, z, look] of [[669, 35.4, 'tourist'], [695, 35.6, 'citizen'], [708, 36.4, 'youth'], [747, 35.2, 'tourist'], [760, 36, 'elder2']]) B.npc({ x, z, y: lakeY(x, z), yaw: Math.PI, pose: 'sit', look, stool: false });
    // صخور الشاطئ الشرقي (مكان صيد)
    for (let i = 0; i < 6; i++) { const x = 780 + (i % 3) * 3, z = 42 + Math.floor(i / 3) * 3, r = 1 + (i % 2) * 0.6; B.col(x - r * 0.6, -3, z - r * 0.6, x + r * 0.6, 0.4 + r * 0.3, z + r * 0.6, MAT.stone); geo(() => new THREE.DodecahedronGeometry(r, 0), T(x, 0.1, z, i, 1.3, 0.8, 1.1), 'basalt'); }
    B.chain([656, 0, 31], [690, 0, 31], [724, 0, 31], [758, 0, 31], [786, 0, 31]); B.chain([618, 0, 24], [640, 0, 26], [656, 0, 31]);
  }

  // ===== 9) نهاية الطريق: مغلق للتوسعة =====
  {
    for (let z = 12; z < 31; z += 2.4) { box(790, 0, z, 790.7, 0.9, z + 2.2, 'concrete'); if (vis) vbox(789.9, 0.4, z, 790.8, 0.6, z + 2.2, 'paintOrange'); }
    sign('الطريق مغلق مؤقّتاً — أعمال توسعة', 789.8, 2.6, 21, -Math.PI / 2, 8, { bg: '#ffb000', border: '#111', fg: '#111' }); for (const z of [17.2, 24.8]) { B.col(789.9, 0, z - 0.1, 790.1, 3.2, z + 0.1, MAT.metal); vbox(789.92, 0, z - 0.08, 790.08, 3.2, z + 0.08, 'iron'); }
    if (vis) for (let i = 0; i < 9; i++) B.geo(() => new THREE.ConeGeometry(0.22, 0.7, 10), T(786 + (i % 3) * 0.6, 0.35, 14 + i * 1.8), i % 2 ? 'paintWhite' : 'paintOrange');
  }

  // ===== أفق: تلال بعيدة ونخيل =====
  if (vis) {
    for (let i = 0; i < 26; i++) { const x = 280 + i * 22 + rv() * 10, z = -120 - rv() * 40, r = 20 + rv() * 30; B.geo(() => new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), T(x, -2, z, 0, r, 6 + rv() * 10, r * 0.6), 'sand', { ao: 1 }); }
    for (let i = 0; i < 12; i++) { const z = -60 + i * 18, r = 24 + rv() * 20; B.geo(() => new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), T(850 + rv() * 30, -2, z, 0, r * 0.6, 8 + rv() * 10, r), 'sand', { ao: 1 }); }
  }
  // مناطق للبوتات/المارّة على الشاطئ والطريق
  return HW;
}
// مقطع حاجز «جيرسي» (أعرض من الأسفل)
function jersey(L) {
  const s = new THREE.Shape(); s.moveTo(-0.3, 0); s.lineTo(0.3, 0); s.lineTo(0.3, 0.08); s.lineTo(0.13, 0.32); s.lineTo(0.1, 0.85); s.lineTo(-0.1, 0.85); s.lineTo(-0.13, 0.32); s.lineTo(-0.3, 0.08); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false }); g.translate(0, 0, -L / 2); g.rotateY(Math.PI / 2); return g;
}
