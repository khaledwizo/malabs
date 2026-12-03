// «شارع أبي نؤاس» (القسم 4): حي جديد شرق السوق للسيارات — شارع عريض بوسطية نخيل، دوّار، كراج أبو جاسم (تصليح، صبغ، تعديل، حفظ)،
// معرض سيارات، موقف سيارات، كورنيش على دجلة، وبنايات بواجهات ولافتات. يتّصل بالسوق من الشريعة
import * as THREE from 'three';
export const EAST = { x0: 92, x1: 250, garage: [122, -5, 136, 7.5], parking: [198, -30, 238, 6], showroom: [168, -8, 188, 8] };
export function buildEastRoad(B, C) {
  const { T, R, pick, vis, palm, streetLamp, signs, MAT, F } = C;
  const X0 = 92, X1 = 250;
  // ===== الأرض والحدود =====
  B.col(92, -1, -50, 270, 0, 33.6, MAT.stone);
  // الحد الشرقي انفتح على الطريق السريع (القسم 5 — highway.js)
  B.col(92, 0, -50, 154, 40, -40, MAT.stone, F.NOBULLET); B.col(166, 0, -50, 270, 40, -40, MAT.stone, F.NOBULLET); // فتحة الشارع الشمالي نحو طريق الشمال
  // سور المدينة القديم بين السوق والحي الجديد، وبيه فتحة عند الشريعة
  B.box(92, 0, -40, 93.2, 6, 12, 'brickPale'); for (let z = -38; z < 12; z += 4) B.box(91.8, 6, z, 93.4, 6.7, z + 2, 'brickPale');
  const road = (x0, z0, x1, z1) => { if (vis) B.box(x0, -0.2, z0, x1, 0, z1, 'asphalt', { col: false, faces: 'py', ao: null }); };
  const walk = (x0, z0, x1, z1) => { B.box(x0, 0, z0, x1, 0.15, z1, 'paving', { ao: null }); };
  const curb = (x0, z0, x1, z1) => { if (vis) B.box(x0, 0, z0, x1, 0.16, z1, 'concrete', { col: false, ao: null }); };
  const line = (x0, z0, x1, z1) => { if (vis) B.box(x0, 0.004, z0, x1, 0.012, z1, 'paintWhite', { col: false, ao: null, faces: 'py' }); };
  // الشارع الرئيسي (شرق-غرب) z 13..29 ووسطية z 20.6..21.4
  road(92, 13, 250, 29); walk(93.2, 8, 250, 13); walk(92, 29, 250, 31.2);
  if (vis) B.box(92, -0.2, 31.2, 250, 0, 33.4, 'stone', { col: false, faces: 'py' }); // كورنيش
  for (let x = 96; x < 248; x += 6) { line(x, 16.9, x + 3, 17.1); line(x, 24.9, x + 3, 25.1); }
  for (let x = 100; x < 246; x += 1) { /* placeholder to keep R sequence stable */ }
  B.box(96, 0, 20.5, 152, 0.22, 21.5, 'concrete'); B.box(168, 0, 20.5, 246, 0.22, 21.5, 'concrete');
  for (let x = 100; x < 150; x += 12) palm(x, 21, 7 + R() * 2, 0.08, R() * 6);
  for (let x = 172; x < 246; x += 12) palm(x, 21, 7 + R() * 2, 0.08, R() * 6);
  // درابزين الكورنيش
  B.box(92, 0, 33.1, 250, 0.95, 33.35, 'iron', { col: true });
  if (vis) for (let x = 94; x < 250; x += 2.5) B.box(x, 0, 33.05, x + 0.12, 1.05, 33.4, 'iron', { col: false });
  // نصب صغير بوسطية الشارع عند x=160 والشارع الشمالي x 154..166
  road(154, -40, 166, 13);
  for (let z = -38; z < 12; z += 6) line(159.9, z, 160.1, z + 3);
  walk(148, -40, 154, 8); walk(166, -40, 172, 8);
  if (vis) { B.geo(() => new THREE.CylinderGeometry(2.5, 2.7, 0.3, 24), T(160, 0.15, 21), 'concrete'); B.geo(() => new THREE.CylinderGeometry(2.2, 2.2, 0.33, 24), T(160, 0.17, 21), 'grass'); }
  B.col(157.6, 0, 18.6, 162.4, 0.33, 23.4, MAT.stone); // دوّار صغير بوسط الشارع: المساران حوله يبقيان مفتوحين
  if (vis) { B.geo(() => new THREE.CylinderGeometry(0.9, 1.1, 2.2, 10), T(160, 1.4, 21), 'marble'); B.geo(() => new THREE.ConeGeometry(0.7, 1.8, 10), T(160, 3.4, 21), 'tileTurq'); }
  B.col(159, 0.38, 20, 161, 4, 22, MAT.stone);
  // أعمدة إنارة حديثة على الوسطية والأرصفة
  for (let x = 98; x < 248; x += 16) { if (Math.abs(x - 160) < 9 || (x > 119 && x < 139)) continue; streetLamp(x, 10.4, 0xffd6a0, 3, 14, 0, Math.PI / 2); streetLamp(x + 8, 30.4, 0xffd6a0, 3, 14, 0, -Math.PI / 2); }
  // ===== بنايات الواجهة الشمالية (z < 8) =====
  const bld = (x0, x1, z0, h, mat, sign, sbg) => {
    B.box(x0, 0, z0, x1, h, 8, mat);
    if (vis) {
      for (let fl = 1; fl < h / 3.4 - 0.2; fl++) for (let x = x0 + 1.4; x < x1 - 1.4; x += 2.6) B.box(x, fl * 3.4 + 0.6, 7.98, x + 1.3, fl * 3.4 + 2.2, 8.04, 'glassDark', { col: false });
      B.box(x0, h, z0, x1, h + 0.5, 8.2, 'concrete', { col: false });
      B.box(x0 + 0.6, 0.15, 7.96, x1 - 0.6, 2.9, 8.04, 'glassDark', { col: false }); B.box(x0, 3.0, 8, x1, 3.3, 9.6, 'iron', { col: false });
    }
    if (sign) signs.push({ text: sign, x: (x0 + x1) / 2, y: 3.75, z: 8.06, ry: 0, w: Math.min(7, x1 - x0 - 1.2), opt: { bg: sbg || '#16324a', border: '#d8b44a', fg: '#ffffff' } });
  };
  bld(94, 106, -6, 10.2, 'brickPale', 'مطعم الكورنيش', '#5a1a14'); bld(106, 120, -10, 13.6, 'plasterWhite', 'فندق دجلة', '#1d3d5a');
  bld(138, 148, -4, 6.8, 'plasterOchre', 'نادي الرافدين للحديد', '#2a2a2a');
  bld(172, 179, -14, 17, 'concrete', 'أزياء الرافدين', '#4a2a5a'); bld(179, 186, -14, 17, 'concrete', 'حلاق أبو كرار', '#1a3a4a'); bld(188, 196, -6, 10.2, 'brickPale', 'حلويات بغداد', '#7a2a4a');
  bld(240, 250, -10, 13.6, 'plaster', 'صيدلية الكورنيش', '#0f5a3a');
  // ===== كراج أبو جاسم (x 122..136, z -5..7.5) =====
  B.box(121.6, 0, -5.6, 136.4, 6, -5, 'brickRed'); B.box(121, 0, -5.6, 122, 6, 8, 'brickRed'); B.box(136, 0, -5.6, 137, 6, 8, 'brickRed');
  B.box(121, 6, -5.6, 137, 6.4, 8.4, 'iron');
  if (vis) {
    B.box(122, 0.005, -5, 136, 0.015, 7.6, 'concrete', { col: false, faces: 'py' });
    B.box(127.5, 0, -4.6, 130.5, 1.0, -3.6, 'iron'); B.box(123, 0, -4.8, 126, 2.2, -4.2, 'metal', { col: false }); // طاولة عدّة ورفوف
    for (let i = 0; i < 4; i++) B.geo(() => new THREE.TorusGeometry(0.33, 0.13, 8, 14), T(133.5, 0.15 + i * 0.26, -3.8, 0, 1, 1, 1, Math.PI / 2), 'rubber');
    B.box(124, 0, 6.8, 124.4, 5.6, 7.2, 'iron', { col: false }); B.box(133.6, 0, 6.8, 134, 5.6, 7.2, 'iron', { col: false });
    for (let k = 0; k < 6; k++) B.box(122.5 + k * 2.2, 5.7, 7.6, 123.6 + k * 2.2, 5.9, 8.0, k % 2 ? 'paintRed' : 'paintWhite', { col: false });
  }
  signs.push({ text: 'كراج أبو جاسم', x: 129, y: 6.9, z: 8.45, ry: 0, w: 9, opt: { bg: '#2a1a0e', border: '#ffb04a', fg: '#ffd76a' } });
  B.light(129, 5.4, 2, 0xfff0d0, 2.5, 14, 0);
  // ===== معرض سيارات الرافدين (زجاجي) =====
  B.box(168, 0, -8, 188, 0.15, 8, 'marble');
  if (vis) { B.box(168, 0.15, -8, 188, 5, -7.7, 'glassDark', { col: false }); B.box(168, 5, -8, 188, 5.4, 8, 'concrete', { col: false }); for (const x of [168, 178, 188]) B.box(x - 0.2, 0.15, 7.6, x + 0.2, 5, 8, 'chrome', { col: false }); }
  B.col(167.8, 0, -8, 168.2, 5, 8, MAT.glass); B.col(187.8, 0, -8, 188.2, 5, 8, MAT.glass); B.col(168, 0, -8, 188, 5, -7.6, MAT.glass);
  signs.push({ text: 'معرض سيارات الرافدين', x: 178, y: 5.9, z: 8.1, ry: 0, w: 12, opt: { bg: '#0d1a2a', border: '#5ac8ff', fg: '#ffffff' } });
  // ===== الموقف (x 198..238, z -30..6) =====
  if (vis) { B.box(198, -0.2, -30, 238, 0.002, 6, 'asphalt', { col: false, faces: 'py' }); for (let x = 200; x <= 236; x += 3.2) { line(x, -28, x + 0.12, -22.5); line(x, -10, x + 0.12, -4.5); } }
  signs.push({ text: 'موقف سيارات', x: 218, y: 2.6, z: 6.4, ry: 0, w: 4, opt: { bg: '#1a4a9a', border: '#ffffff', fg: '#ffffff' } });
  if (vis) B.box(217.9, 0, 6.3, 218.1, 2.3, 6.5, 'iron', { col: false });
  // ===== إشارات المرور وممرّات المشاة (القسم 6) — الأضوية نفسها تنرسم وتتحكّم بيها citylife.js =====
  for (const cx of [140, 212]) {
    if (vis) for (let z = 13.4; z < 28.8; z += 1.1) { if (z > 20.3 && z < 21.7) continue; B.box(cx - 1.5, 0.004, z, cx + 1.5, 0.013, z + 0.55, 'paintWhite', { col: false, ao: null, faces: 'py' }); }
    if (vis) { B.box(cx - 3.2, 0.004, 21.6, cx - 2.9, 0.013, 29, 'paintWhite', { col: false, ao: null, faces: 'py' }); B.box(cx + 2.9, 0.004, 13, cx + 3.2, 0.013, 20.4, 'paintWhite', { col: false, ao: null, faces: 'py' }); }
    B.col(cx - 2.95, 0, 29.65, cx - 2.75, 4.6, 29.85, MAT.metal); B.col(cx + 2.75, 0, 12.15, cx + 2.95, 4.6, 12.35, MAT.metal);
  }
  // نقاط تنقّل للمارّة والبوتات على الأرصفة
  let prev = null; for (let x = 96; x <= 246; x += 10) { const n = B.node(x, 0.15, 10.5); if (prev !== null) B.link(prev, n); prev = n; }
}
