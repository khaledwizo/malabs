// «محلة الجهاد» (القسم 11): غرب سوق المجاهدين خلف سور بغداد القديم — تُدخل من «بوابة حي الجهاد» على الشريعة
// أحياء طين وصفيح بلا كهرباء: سقوف چينكو صدئة، أبواب حديد ملوّنة، خزّانات ماي، صحون لاقطة، أسلاك متشابكة، براميل نار
// المعالم: سيطرة الغزاة، قهوة أبو علي، السوق السوداء، وكر الإبرة، صيدلية الشفاء الأخضر، بيت الوكيل، المعتقل، مقرّ الغزاة، المزارع المحرّمة، بيت أم حمزة
import * as THREE from 'three';

import { DC, DC_STREETS } from './dcdata.js';
export { DC, DC_STREETS };

export function buildDarkCity(B, H) {
  const { T, vis, MAT, F, signs } = H;
  let sd = 911; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, pick = a => a[Math.floor(R() * a.length)];
  const PI = Math.PI;
  const floor = (x0, z0, x1, z1, mat) => { if (vis) B.box(x0, -0.2, z0, x1, 0, z1, mat, { col: false, faces: 'py', ao: null }); };
  const graffiti = (text, x, y, z, ry, w = 2.4, o = {}) => { if (vis) signs.push({ text, x, y, z, ry, w, h: o.h || w * 0.375, rx: 0, opt: { graffiti: true, ...(o.opt || {}) } }); };
  const sign = (text, x, y, z, ry, w, opt) => { if (vis) signs.push({ text, x, y, z, ry, w, opt: opt || {} }); };

  // ================= الأرض والحدود =================
  B.col(-408, -1, -90, -100, 0, 34, MAT.sand);
  floor(-404, -88, -92, 34, 'graveDirt');
  // الشوارع الترابية (أغمق) والطريق المبلّط القديم من الباب
  floor(-392, -30.5, -140, -23.5, 'mud'); floor(-392, 22, -92, 29, 'mud'); floor(-392, -71, -146, -65, 'mud');
  for (const x of DC_STREETS.ns) floor(x - 3, -71, x + 3, 29, 'mud');
  if (vis) { for (let x = -120; x > -390; x -= 9) B.decal(x + R() * 4, 25.5 + (R() - 0.5) * 4, 2 + R() * 2, 1.4 + R(), R() * 3, -1, 0.013, 'puddle'); for (let x = -150; x > -390; x -= 11) B.decal(x, -27 + (R() - 0.5) * 4, 2.4, 1.6, R() * 3, -1, 0.013, 'puddle'); }
  // جدران حدودية غير مرئية (الجبال خلفها)
  B.col(-412, 0, -92, -110, 40, -88); B.col(-412, 0, -92, -404, 40, 38); B.col(-412, 0, 30.5, -110, 40, 38);
  // (الجيب خلف سور السوق الشمالي صار «طريق الشمال» — northroad.js)

  // ================= بوابة حي الجهاد (فتحة بسور بغداد القديم) =================
  if (vis) {
    B.box(-92.6, 4.1, 21.4, -89.4, 8.4, 29.6, 'brickPale', { col: false });
    for (let z = 21.6; z < 29.4; z += 1.4) B.box(-92.8, 8.4, z, -89.2, 9.1, z + 0.7, 'brickPale', { col: false });
    for (const z of [20.4, 29.6]) { B.box(-93.6, 0, z - 1, -88.4, 9.6, z + 1, 'brickPale', { col: false }); B.box(-93.8, 9.6, z - 1.2, -88.2, 10.1, z + 1.2, 'brick', { col: false }); }
    sign('بوابة حي الجهاد', -88.9, 6.4, 25.5, PI / 2, 4.2, { bg: '#2a2622', fg: '#e8d8a8' });
    sign('محلة الجهاد', -93.1, 6.4, 25.5, -PI / 2, 3.6, { bg: '#2a2622', fg: '#e8c888' });
  }
  B.col(-93.6, 4.1, 21.4, -88.4, 9.6, 29.6, MAT.brick);
  for (const z of [20.4, 29.6]) B.col(-93.6, 0, z - 1, -88.4, 9.6, z + 1, MAT.brick);

  // ================= مساعدات البيوت =================
  const DOORC = ['paintRed', 'woodBlue', 'woodGreen', 'iron', 'paintOrange', 'rust', 'woodBlue'];
  const WALL = ['mud', 'mud', 'brickBurnt', 'plasterBurnt', 'brickPale', 'mud', 'plaster'];
  const tank = (x, y, z) => { if (!vis) return; const black = R() < 0.6; B.geo(() => new THREE.CylinderGeometry(0.55, 0.55, 1.1, 14), T(x, y + 0.75, z), black ? 'dark' : 'plasterWhite'); for (const [a, b] of [[-0.35, -0.35], [0.35, 0.35], [-0.35, 0.35], [0.35, -0.35]]) B.box(x + a - 0.03, y, z + b - 0.03, x + a + 0.03, y + 0.2, z + b + 0.03, 'iron', { col: false }); };
  const dish = (x, y, z, ry) => { if (!vis) return; B.geo(() => new THREE.SphereGeometry(0.42, 12, 6, 0, PI * 2, 0, PI * 0.32), T(x, y + 0.65, z, ry, 1, 1, 1, PI / 2.6), 'paintWhite'); B.box(x - 0.03, y, z - 0.03, x + 0.03, y + 0.6, z + 0.03, 'iron', { col: false }); };
  const acUnit = (x, y, z, ry) => { if (vis) B.geo(() => new THREE.BoxGeometry(0.8, 0.5, 0.35), T(x, y, z, ry), R() < 0.5 ? 'paintWhite' : 'concrete'); };
  const tinRoof = (x0, z0, x1, z1, y, slope) => {
    if (!vis) return; const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    B.geo(() => new THREE.BoxGeometry(w + 0.5, 0.06, d + 0.5), T(cx, y + 0.12, cz, 0, 1, 1, 1, slope, 0), R() < 0.6 ? 'rust' : 'iron');
    for (let x = x0; x < x1; x += 0.6) B.box(x, y + 0.13 + (cz - z0) * Math.tan(slope) * 0, z0 - 0.25, x + 0.05, y + 0.17, z1 + 0.25, 'rust', { col: false, ao: null }); // أضلاع الچينكو
    if (R() < 0.6) for (let k = 0; k < 3; k++) B.geo(() => new THREE.TorusGeometry(0.3, 0.12, 6, 10), T(x0 + 0.8 + R() * (w - 1.6), y + 0.32, z0 + 0.8 + R() * (d - 1.6), 0, 1, 1, 1, PI / 2), 'rubber'); // تايرات على السقف
  };
  const laundry = (x0, z0, x1, z1, y) => { if (!vis) return; const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0); B.geo(() => new THREE.CylinderGeometry(0.008, 0.008, L, 3), T((x0 + x1) / 2, y, (z0 + z1) / 2, -a, 1, 1, 1, 0, PI / 2), 'dark'); for (let k = 0.6; k < L - 0.5; k += 0.7 + R() * 0.5) { const px = x0 + (x1 - x0) * k / L, pz = z0 + (z1 - z0) * k / L; B.geo(() => new THREE.BoxGeometry(0.5, 0.7, 0.012), T(px, y - 0.36, pz, -a), pick(['clothRed', 'clothCream', 'clothGreen', 'carpet', 'carpet2'])); } };
  // بيت طين/صفيح: صلب (ما يُدخل) بواجهة باب ونوافذ على جهة الشارع
  const shack = (x0, z0, x1, z1, side) => {
    const h = 2.9 + R() * 0.9 + (R() < 0.25 ? 3 : 0), wall = pick(WALL), two = h > 5;
    B.box(x0, 0, z0, x1, h, z1, wall);
    if (!vis) return;
    if (!two || R() < 0.5) tinRoof(x0, z0, x1, z1, h, (R() - 0.5) * 0.1); else B.box(x0 - 0.05, h, z0 - 0.05, x1 + 0.05, h + 0.5, z1 + 0.05, wall, { col: false });
    // الواجهة
    const f = side === 's' ? { L: x1 - x0, at: (u, n) => [x0 + u, z1 + n], ry: 0 } : side === 'n' ? { L: x1 - x0, at: (u, n) => [x1 - u, z0 - n], ry: PI } : side === 'e' ? { L: z1 - z0, at: (u, n) => [x1 + n, z0 + u], ry: PI / 2 } : { L: z1 - z0, at: (u, n) => [x0 - n, z1 - u], ry: -PI / 2 };
    const fb = (u0, u1, y0, y1, n0, n1, mat) => { const a = f.at(u0, n0), b = f.at(u1, n1); B.box(Math.min(a[0], b[0]), y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y1, Math.max(a[1], b[1]), mat, { col: false }); };
    const du = 0.8 + R() * Math.max(0.2, f.L - 2.6), dm = pick(DOORC);
    fb(du, du + 1.1, 0, 2.15, 0, 0.07, dm); fb(du - 0.08, du + 1.18, 2.15, 2.25, 0, 0.1, 'iron'); fb(du + 0.85, du + 0.92, 1.0, 1.08, 0.07, 0.12, 'brass');
    if (R() < 0.5) fb(du + 0.1, du + 1.0, 1.5, 1.95, 0.075, 0.09, 'dark'); // شبّاك الباب
    for (let u = 0.5; u < f.L - 1; u += 2.4 + R() * 1.6) { if (Math.abs(u - du) < 1.6) continue; if (R() < 0.6) { fb(u, u + 0.7, 1.3, 2.0, -0.02, 0.05, R() < 0.3 ? 'glassDark' : 'dark'); for (let k = 1; k < 4; k++) fb(u + k * 0.175 - 0.015, u + k * 0.175 + 0.015, 1.3, 2.0, 0.05, 0.08, 'iron'); if (R() < 0.3) fb(u - 0.05, u + 0.75, 1.25, 2.05, 0.08, 0.1, pick(['sack', 'clothRed', 'carpet'])); } }
    if (two) for (let u = 0.8; u < f.L - 1; u += 2.6) if (R() < 0.55) fb(u, u + 0.8, 4.0, 4.9, -0.02, 0.05, 'dark');
    // بقع وتشقّقات وآثار حريق
    if (R() < 0.35) fb(R() * (f.L - 2), f.L * 0.6, 2.2, h - 0.2, 0, 0.02, 'charred');
    // سقف وخزّان وصحن ومكيّف وأسلاك
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (R() < 0.75) tank(x0 + 0.8 + R() * (x1 - x0 - 1.6), h + (two ? 0.5 : 0.15), z0 + 0.8 + R() * (z1 - z0 - 1.6));
    if (R() < 0.5) dish(cx + (R() - 0.5) * 2, h + 0.15, cz + (R() - 0.5) * 2, R() * 6);
    if (R() < 0.4) { const p = f.at(f.L * (0.2 + R() * 0.6), 0.2); acUnit(p[0], 2.6, p[1], f.ry); }
    if (R() < 0.35) { const a = f.at(0.3, 0.6), b = f.at(f.L - 0.3, 0.6); laundry(a[0], a[1], b[0], b[1], Math.min(h - 0.3, 2.9)); }
    if (R() < 0.3) { const p = f.at(f.L * (0.3 + R() * 0.4), 0.03); graffiti(pick(['الجهاد صامدة', 'لا للمخدّرات', 'حمزة كان هنا', 'ممنوع الوقوف', 'للبيع', 'ارحلوا', 'بغداد لأهلها']), p[0], 1.5 + R() * 0.6, p[1], f.ry, 1.8); }
  };
  // صفّ بيوت داخل كتلة: على حافّتي الشارعين (الجنوب والشمال) والباقي حوش
  const row = (x0, x1, z0, z1, side, skip) => { let x = x0; while (x < x1 - 2) { const w = Math.min(x1 - x, 5 + R() * 4); if (x1 - x - w < 3) { /* يكمل */ } if (!(skip && skip(x, x + w))) shack(x, z0, x + w - 0.25, z1, side); x += w + (R() < 0.2 ? 1.8 : 0); } };
  // عمود كهرباء ميّت وأسلاك متدلّية
  const pole = (x, z, h = 7) => { B.col(x - 0.12, 0, z - 0.12, x + 0.12, h, z + 0.12, MAT.wood); if (!vis) return; B.geo(() => new THREE.CylinderGeometry(0.1, 0.14, h, 7), T(x, h / 2, z, 0, 1, 1, 1, (R() - 0.5) * 0.08), 'deadwood'); B.box(x - 0.8, h - 0.6, z - 0.06, x + 0.8, h - 0.48, z + 0.06, 'deadwood', { col: false }); B.geo(() => new THREE.CylinderGeometry(0.12, 0.12, 0.3, 8), T(x + 0.5, h - 0.8, z), 'concrete'); };
  const wire = (x0, z0, x1, z1, y0, y1) => { if (!vis) return; const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0); for (let k = 0; k < 3; k++) { const sag = 0.5 + k * 0.25 + R() * 0.3, mid = (y0 + y1) / 2 - sag; const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * (mid * 2 - (y0 + y1) / 2) + t * t * y1 - k * 0.12, z0 + (z1 - z0) * t + k * 0.12)); } B.geo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.012, 3, false), new THREE.Matrix4(), 'dark'); } };
  // برميل نار (الضوء الوحيد بالليل)
  const fireBarrel = (x, z) => { B.col(x - 0.3, 0, z - 0.3, x + 0.3, 0.9, z + 0.3, MAT.metal); if (vis) { B.geo(() => new THREE.CylinderGeometry(0.3, 0.3, 0.9, 12, 1, true), T(x, 0.45, z), 'rust'); B.geo(() => new THREE.CylinderGeometry(0.28, 0.28, 0.05, 12), T(x, 0.7, z), 'charred'); } B.glow(x, 1.05, z, 0.55, 0xff7a2a, 1); B.light(x, 1.4, z, 0xff8a3a, 2.2, 11, 1); };
  const burntCar = (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry), hw = 0.95, hl = 2.2; const ex = Math.abs(c) * hw + Math.abs(s) * hl, ez = Math.abs(s) * hw + Math.abs(c) * hl; B.col(x - ex, 0, z - ez, x + ex, 1.3, z + ez, MAT.metal); if (!vis) return; B.geo(() => new THREE.BoxGeometry(1.9, 0.75, 4.4), T(x, 0.55, z, ry), 'charred'); B.geo(() => new THREE.BoxGeometry(1.7, 0.55, 2.2), T(x, 1.15, z, ry), 'rust'); for (const [a, b] of [[-0.9, -1.4], [0.9, -1.4], [-0.9, 1.4], [0.9, 1.4]]) B.geo(() => new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), T(x + c * a + s * b, 0.18, z - s * a + c * b, ry, 1, 1, 1, 0, PI / 2), 'charred'); };
  const trash = (x, z) => { if (!vis) return; for (let k = 0; k < 5; k++) B.geo(() => new THREE.DodecahedronGeometry(0.25 + R() * 0.2, 0), T(x + (R() - 0.5) * 1.6, 0.15, z + (R() - 0.5) * 1.6, R() * 6, 1, 0.6, 1), pick(['dark', 'sack', 'clothGreen', 'rubber', 'paintWhite'])); };
  const tires = (x, z, n = 4) => { B.col(x - 0.4, 0, z - 0.4, x + 0.4, n * 0.24, z + 0.4, MAT.wood); if (vis) for (let i = 0; i < n; i++) B.geo(() => new THREE.TorusGeometry(0.33, 0.13, 8, 14), T(x + (R() - 0.5) * 0.06, 0.13 + i * 0.24, z, 0, 1, 1, 1, PI / 2), 'rubber'); };
  const sandbags = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); B.col(Math.min(x0, x1) - 0.3, 0, Math.min(z0, z1) - 0.3, Math.max(x0, x1) + 0.3, 1.1, Math.max(z0, z1) + 0.3, MAT.sand); if (vis) for (let y = 0; y < 3; y++) for (let k = 0; k < L / 0.6; k++) { const t = (k + (y % 2) * 0.5) / (L / 0.6); B.geo(() => new THREE.CapsuleGeometry(0.17, 0.32, 3, 6), T(x0 + (x1 - x0) * t, 0.2 + y * 0.32, z0 + (z1 - z0) * t, Math.atan2(x1 - x0, z1 - z0) + PI / 2, 1, 0.7, 1, 0, PI / 2), 'sack'); } };
  const tarp = (x0, z0, x1, z1, y, mat) => { B.col(x0, y, z0, x1, y + 0.05, z1, MAT.wood, F.THIN); if (!vis) return; B.box(x0, y, z0, x1, y + 0.04, z1, mat, { col: false }); for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { B.col(px - 0.05, 0, pz - 0.05, px + 0.05, y, pz + 0.05, MAT.wood); B.box(px - 0.04, 0, pz - 0.04, px + 0.04, y, pz + 0.04, 'deadwood', { col: false }); } };
  const crate = (x, z, s = 0.8, y = 0) => { B.col(x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2, MAT.wood); if (vis) B.box(x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2, 'wood', { col: false }); };
  const mat = (x, z, ry) => { if (vis) { B.geo(() => new THREE.BoxGeometry(0.9, 0.12, 1.9), T(x, 0.06, z, ry), pick(['carpet', 'carpet2', 'clothCream'])); B.geo(() => new THREE.BoxGeometry(0.5, 0.14, 0.3), T(x + Math.sin(ry) * -0.7, 0.18, z + Math.cos(ry) * -0.7, ry), 'clothCream'); } };
  // بيت يُدخل: جدران بسماكة، فتحة باب، وتقسيمات داخلية — rooms: [[axis,'x'|'z', pos, from, to, gap]]
  const hollow = (x0, z0, x1, z1, h, wall, doorSide, du, parts = []) => {
    const t = 0.3, dw = 1.2;
    const wallSeg = (ax, c, a0, a1, gap) => { const segs = gap ? [[a0, gap - dw / 2], [gap + dw / 2, a1]] : [[a0, a1]]; for (const [a, b] of segs) if (b - a > 0.05) { if (ax === 'x') B.box(a, 0, c - t / 2, b, h, c + t / 2, wall); else B.box(c - t / 2, 0, a, c + t / 2, h, b, wall); } if (gap) { if (ax === 'x') B.box(gap - dw / 2, 2.3, c - t / 2, gap + dw / 2, h, c + t / 2, wall); else B.box(c - t / 2, 2.3, gap - dw / 2, c + t / 2, h, gap + dw / 2, wall); } };
    wallSeg('x', z0 + t / 2, x0, x1, doorSide === 'n' ? du : 0); wallSeg('x', z1 - t / 2, x0, x1, doorSide === 's' ? du : 0);
    wallSeg('z', x0 + t / 2, z0 + t, z1 - t, doorSide === 'w' ? du : 0); wallSeg('z', x1 - t / 2, z0 + t, z1 - t, doorSide === 'e' ? du : 0);
    for (const [ax, c, a0, a1, gap] of parts) wallSeg(ax, c, a0, a1, gap);
    B.box(x0, h, z0, x1, h + 0.2, z1, 'concrete', { col: true }); if (vis) tinRoof(x0, z0, x1, z1, h + 0.2, 0.02);
    if (vis) B.box(x0 + t, 0.001, z0 + t, x1 - t, 0.012, z1 - t, 'concrete', { col: false, faces: 'py', ao: null });
  };

  // ================= سيطرة الغزاة على المدخل =================
  burntCar(-128, 21.6, 0.4); tires(-131.5, 28.2, 5); tires(-133, 23.6, 3); sandbags(-136, 21.2, -136, 23.2); sandbags(-136, 27.8, -136, 29.6);
  fireBarrel(-134.5, 23.9); pole(-138, 21.2, 6.5);
  if (vis) { B.geo(() => new THREE.BoxGeometry(0.1, 1.4, 2.2), T(-136.4, 1.6, 22.2), 'paintWhite'); sign('CHECKPOINT — STOP', -136.33, 1.6, 22.2, PI / 2, 2.0, { bg: '#c8b020', fg: '#111111' }); }

  // ================= الكتل =================
  const COLS = [[-200, -146], [-260, -206], [-320, -266], [-386, -326]];
  // A1: بيوت + قهوة أبو علي
  row(-200, -165, -36.5, -30.5, 's'); row(-200, -146, -66, -60, 'n');
  for (let z = -59; z < -38; z += 7) { shack(-200, z, -194, z + 6.5, 'w'); shack(-152, z, -146, z + 6.5, 'e'); }
  // قهوة أبو علي: سقيفة چينكو، تخوت وكراسي بلاستك، سماور على الفحم
  B.box(-162, 0, -37, -147, 3.0, -34, 'mud'); tarp(-162, -34, -147, -30.6, 2.6, 'rust');
  if (vis) {
    sign('قهوة أبو علي', -154.5, 3.3, -33.95, 0, 3.4, { bg: '#3a2a1a', fg: '#f0d8a0' });
    for (const [x, z] of [[-159, -32], [-155.6, -32], [-151.8, -32.4], [-149, -31.6]]) { B.geo(() => new THREE.CylinderGeometry(0.42, 0.42, 0.05, 12), T(x, 0.72, z), 'paintWhite'); B.geo(() => new THREE.CylinderGeometry(0.05, 0.08, 0.7, 6), T(x, 0.36, z), 'paintWhite'); for (const a of [0, 2.2, 4.1]) B.geo(() => new THREE.BoxGeometry(0.42, 0.06, 0.42), T(x + Math.cos(a) * 0.75, 0.44, z + Math.sin(a) * 0.75, a), pick(['paintRed', 'paintWhite', 'woodBlue'])); }
    B.geo(() => new THREE.CylinderGeometry(0.22, 0.28, 0.7, 12), T(-160.8, 1.15, -35.6), 'copper'); B.box(-161.4, 0, -36.4, -160.2, 0.8, -35, 'iron', { col: false });
  }
  B.col(-161.4, 0, -36.4, -160.2, 1.5, -35, MAT.metal);
  B.light(-155, 2.4, -32.3, 0xffb060, 1.6, 8, 1); B.glow(-155, 2.45, -32.3, 0.3, 0xffb060, 1);
  // B1: السوق السوداء (حوش بسطات تحت الشوادر) وبيوت حوله
  row(-200, -146, -24, -18, 'n'); row(-200, -146, 16, 22, 's');
  floor(-196, -17.5, -150, 15.5, 'graveDirt');
  for (let k = 0; k < 8; k++) { const x = -191 + (k % 4) * 10.5, z = k < 4 ? -11 : 7; tarp(x - 3.4, z - 2.4, x + 3.4, z + 2.4, 2.5, pick(['clothRed', 'clothGreen', 'clothCream', 'sack', 'carpet2']));
    B.box(x - 2.8, 0, z - 0.6, x + 2.8, 0.85, z + 0.6, 'wood'); if (vis) { for (let i = 0; i < 6; i++) B.geo(() => new THREE.BoxGeometry(0.3 + R() * 0.3, 0.2 + R() * 0.3, 0.3), T(x - 2.4 + i * 0.95, 0.98, z + (R() - 0.5) * 0.6, R()), pick(['sack', 'paintOrange', 'wood', 'dark', 'clothGreen', 'gunmetal'])); }
    if (k === 2 || k === 5) crate(x + 2, z + 1.6); }
  fireBarrel(-173, -1); fireBarrel(-158, -2); sign('السوق السوداء', -173, 3.2, -17.4, 0, 3, { bg: '#151515', fg: '#d07a3a' });
  // A2: وكر الإبرة + بيوت
  row(-260, -238, -36.5, -30.5, 's'); row(-220, -206, -36.5, -30.5, 's'); row(-260, -206, -66, -60, 'n');
  for (let z = -59; z < -46; z += 6.5) { shack(-260, z, -254, z + 6, 'w'); shack(-212, z, -206, z + 6, 'e'); }
  { const D = DC.den; hollow(D.x0, D.z0, D.x1, D.z1, 3.3, 'brickBurnt', 's', D.door[0], [['z', -230, D.z0 + 0.3, D.z1 - 0.3, -36], ['x', -38.5, D.x0 + 0.3, -230.15, -233]]);
    B.door({ x: D.door[0], z: D.z1 - 0.15, axis: 'x', w: 1.15, h: 2.25, swing: -1, mat: 'rust', name: 'وكر' });
    // الأثاث: طاولة برزم، فرش وإبر، دفتر حسابات، شموع وصحون قصدير
    B.box(-236.2, 0, -43.6, -233, 0.85, -41.6, 'wood'); mat(-224, -42.8, 0); mat(-226.6, -42.8, 0.2); mat(-235, -34.2, PI / 2); crate(-222.6, -33.2); crate(-222.6, -34.1, 0.6, 0.8);
    if (vis) { for (let i = 0; i < 7; i++) B.geo(() => new THREE.BoxGeometry(0.18, 0.06, 0.12), T(-235.6 + (i % 4) * 0.42, 0.9, -43 + Math.floor(i / 4) * 0.5, R()), 'paintWhite'); B.geo(() => new THREE.BoxGeometry(0.4, 0.02, 0.3), T(-234, 0.87, -42.2, 0.3), 'chrome');
      for (let i = 0; i < 6; i++) B.geo(() => new THREE.CylinderGeometry(0.008, 0.008, 0.13, 4), T(-224.4 + R() * 1.4, 0.15, -42 - R() * 1.6, R() * 6, 1, 1, 1, PI / 2), 'chrome');
      B.box(-236.9, 1.2, -37.4, -236.83, 2.0, -35.4, 'paintWhite', { col: false }); for (let i = 0; i < 6; i++) B.box(-236.82, 1.3 + i * 0.12, -37.2, -236.8, 1.33 + i * 0.12, -35.6 - R() * 0.8, 'dark', { col: false });
      graffiti('$$$', -235.2, 2.2, -38.33, 0, 1.0); graffiti('الدَّين = موت', -229.83, 1.7, -33.5, PI / 2, 1.8); }
    for (const [x, z] of [[-234.4, -42.4], [-225, -44.2], [-235.6, -35]]) { B.glow(x, 1.0, z, 0.12, 0xffc070, 1); } B.light(-230, 2.2, -40, 0xffa050, 1.1, 7, 1); }
  // B2: الصيدلية وبيت أم حمزة وبيوت
  row(-260, -236, -24, -18, 'n'); row(-218, -206, -24, -18, 'n'); row(-260, -217, 16, 22, 's');
  { B.box(-236, 0, -24, -218, 3.6, -15, 'plasterWhite'); B.box(-236, 3.6, -24, -218, 4.0, -15, 'concrete', { col: false });
    if (vis) { B.box(-232, 0.2, -24.06, -222, 2.9, -24.01, 'glassDark', { col: false }); sign('صيدلية الشفاء الأخضر', -227, 3.25, -24.08, PI, 4.6, { bg: '#e8f4ea', fg: '#127a3a' }); B.box(-219.4, 2.4, -24.2, -218.6, 3.2, -24.06, 'leafGreen', { col: false }); B.box(-219.75, 2.65, -24.2, -218.25, 2.95, -24.06, 'leafGreen', { col: false }); }
    B.light(-227, 3.0, -25, 0x9aff9a, 0.9, 6, 0); }
  { const U = DC.umm.house; B.box(U[0], 0, U[1], U[2], 3.2, U[3] - 0.3, 'mud'); if (vis) { tinRoof(U[0], U[1], U[2], U[3], 3.2, 0.03); B.box(-211.1, 0, 19.7, -209.9, 2.15, 19.78, 'woodGreen', { col: false }); laundry(-214.5, 20.6, -207, 20.6, 2.5); B.geo(() => new THREE.ConeGeometry(0.3, 0.5, 8), T(-207.5, 0.25, 20.5), 'clay'); } }
  for (let z = -15; z < 11; z += 6.5) { shack(-260, z, -254, z + 6, 'w'); shack(-212, z, -206, z + 6, 'e'); }
  // A3: بيت الوكيل — حوش مسوّر بباب حديد، نار بالوسط، الحرّاس نايمين، والكريستال بالغرفة الخلفية
  row(-320, -315, -36.5, -30.5, 's'); row(-273, -266, -36.5, -30.5, 's'); for (let z = -64; z < -40; z += 7) shack(-320, z, -314.6, z + 6.5, 'w');
  { const C = DC.crow, t = 0.35, gh = 3.4;
    B.box(C.x0, 0, C.z0, C.x1, gh, C.z0 + t, 'brickBurnt'); B.box(C.x0, 0, C.z0, C.x0 + t, gh, C.z1, 'brickBurnt'); B.box(C.x1 - t, 0, C.z0, C.x1, gh, C.z1, 'brickBurnt');
    B.box(C.x0, 0, C.z1 - t, C.gate[0] - 1.6, gh, C.z1, 'brickBurnt'); B.box(C.gate[0] + 1.6, 0, C.z1 - t, C.x1, gh, C.z1, 'brickBurnt');
    if (vis) { for (let x = C.x0; x < C.x1; x += 0.9) B.geo(() => new THREE.ConeGeometry(0.05, 0.35, 4), T(x, gh + 0.17, C.z1 - t / 2), 'iron'); B.box(C.gate[0] - 1.7, 0, C.z1 - 0.5, C.gate[0] - 1.5, 3.8, C.z1 + 0.1, 'iron', { col: false }); B.box(C.gate[0] + 1.5, 0, C.z1 - 0.5, C.gate[0] + 1.7, 3.8, C.z1 + 0.1, 'iron', { col: false });
      sign('PRIVATE — KEEP OUT', C.gate[0] - 5, 2.1, C.z1 + 0.03, 0, 2.6, { bg: '#d8d0b8', fg: '#8a1010' }); graffiti('خائن', C.gate[0] + 5, 1.8, C.z1 + 0.03, 0, 1.6); }
    hollow(C.hx0, C.hz0, C.hx1, C.hz1, 3.4, 'plasterBurnt', 's', C.door[0], [['z', -302, C.hz0 + 0.3, C.hz1 - 0.3, -56.5], ['z', -293, C.hz0 + 0.3, C.hz1 - 0.3, -55]]);
    B.door({ x: C.door[0], z: C.hz1 - 0.15, axis: 'x', w: 1.15, h: 2.25, swing: -1, mat: 'iron', name: 'بيت الوكيل' });
    B.box(-307.2, 0, -60.2, -304, 0.85, -58.2, 'wood'); crate(-309.5, -61.5); crate(-309.5, -60.6, 0.7, 0.8); crate(-287.5, -61.6); crate(-288.3, -61.6, 0.6); mat(-297, -60.5, PI / 2); mat(-290, -58, 0);
    if (vis) { for (let i = 0; i < 9; i++) B.geo(() => new THREE.OctahedronGeometry(0.07 + R() * 0.05, 0), T(-306 + (i % 3) * 0.3, 0.92, -59.6 + Math.floor(i / 3) * 0.25, R() * 3), 'glass'); B.geo(() => new THREE.BoxGeometry(0.5, 0.18, 0.35), T(-305, 0.94, -58.9, 0.2), 'paintWhite'); }
    B.glow(-305.6, 1.4, -59.2, 0.16, 0xaee6ff, 1); B.light(-305.6, 2.2, -59.2, 0x9ad0ff, 0.8, 5, 1); B.light(-297, 2.4, -56, 0xffa060, 0.9, 6, 1);
    // الحوش: نار وفرش الحرّاس وكراسي وقناني
    fireBarrel(...C.fire); for (const [x, z, a] of C.sleepers.slice(0, 3)) mat(x, z, a);
    if (vis) { B.geo(() => new THREE.BoxGeometry(0.5, 0.45, 0.5), T(-297.2, 0.23, -48.6), 'paintWhite'); for (let i = 0; i < 5; i++) B.geo(() => new THREE.CylinderGeometry(0.04, 0.05, 0.28, 6), T(-292 + (R() - 0.5) * 3, 0.14, -42 + (R() - 0.5) * 3, 0, 1, 1, 1, R() < 0.5 ? PI / 2 : 0), 'glassDark'); }
    burntCar(-279.5, -56, 0.1); }
  // B3: بيوت ومولّدة الحي وخزّان الماي
  row(-320, -266, -24, -18, 'n'); row(-320, -266, 16, 22, 's');
  for (let z = -15; z < 11; z += 6.5) { shack(-320, z, -314, z + 6, 'w'); shack(-272, z, -266, z + 6, 'e'); }
  { B.box(-301, 0, -6, -295, 1.6, -2.5, 'paintOrange'); if (vis) { B.box(-300.6, 1.6, -5.6, -300.2, 3.6, -5.2, 'iron', { col: false }); sign('مولّدة الحي — عاطلة', -298, 1.9, -2.45, 0, 2.2, { bg: '#e8d8b0', fg: '#3a2010' }); }
    B.col(-290.6, 0, -8.6, -285.4, 9, -3.4, MAT.metal); if (vis) { for (const [a, b] of [[-290.4, -8.4], [-285.6, -8.4], [-290.4, -3.6], [-285.6, -3.6]]) B.box(a - 0.15, 0, b - 0.15, a + 0.15, 7, b + 0.15, 'iron', { col: false }); B.geo(() => new THREE.CylinderGeometry(2.4, 2.4, 2.4, 16), T(-288, 8.2, -6), 'paintWhite'); } }
  // A4: مقرّ الغزاة — مقرّ الغزاة (مبنى خرساني بثلاث طوابق، سواتر، كتابات)
  row(-386, -381, -36.5, -30.5, 's');
  { const Q = DC.hq; B.box(Q.x0 + 4, 0, Q.z0 + 2, Q.x1 - 4, 10.5, Q.z1 - 6, 'concrete');
    if (vis) { for (let fl = 0; fl < 3; fl++) for (let x = Q.x0 + 6; x < Q.x1 - 6; x += 3.2) B.box(x, fl * 3.5 + 1.2, Q.z1 - 6.02, x + 1.6, fl * 3.5 + 2.6, Q.z1 - 5.96, R() < 0.3 ? 'glassDark' : 'dark', { col: false }); sign('RESTRICTED AREA', (Q.x0 + Q.x1) / 2, 6, Q.z1 - 5.95, 0, 5, { bg: '#c8b020', fg: '#111111' }); B.box(Q.x0 + 4, 10.5, Q.z0 + 2, Q.x1 - 4, 11.3, Q.z1 - 6, 'concrete', { col: false }); }
    sandbags(Q.x0 + 10, Q.z1 - 2.2, Q.x0 + 20, Q.z1 - 2.2); sandbags(Q.x1 - 20, Q.z1 - 2.2, Q.x1 - 10, Q.z1 - 2.2); fireBarrel(Q.x0 + 24, Q.z1 - 2); burntCar(Q.x1 - 6, Q.z1 - 2.5, PI / 2 + 0.2); }
  // B4: المعتقل — أسوار چينكو، برج حراسة، باب أمامي وخلفي، أربع زنازين بقضبان
  { const P = DC.prison, h = 3.6;
    const tin = (x0, z0, x1, z1) => { B.box(x0, 0, z0, x1, h, z1, 'rust'); if (vis) { const ax = x1 - x0 > z1 - z0; for (let u = ax ? x0 : z0; u < (ax ? x1 : z1); u += 0.5) ax ? B.box(u, 0, z0 - 0.03, u + 0.06, h, z1 + 0.03, 'iron', { col: false, ao: null }) : B.box(x0 - 0.03, 0, u, x1 + 0.03, h, u + 0.06, 'iron', { col: false, ao: null }); } };
    tin(P.x0, P.z0, P.gate[0] - 2.5, P.z0 + 0.2); tin(P.gate[0] + 2.5, P.z0, P.x1, P.z0 + 0.2);
    tin(P.x0, P.z1 - 0.2, P.back[0] - 1.5, P.z1); tin(P.back[0] + 1.5, P.z1 - 0.2, P.x1, P.z1);
    tin(P.x0, P.z0, P.x0 + 0.2, P.z1); tin(P.x1 - 0.2, P.z0, P.x1, P.z1);
    if (vis) { for (const s of [-1, 1]) B.box(P.gate[0] + s * 2.5 - 0.15, 0, P.z0 - 0.15, P.gate[0] + s * 2.5 + 0.15, 4.4, P.z0 + 0.35, 'iron', { col: false }); sign('NO ENTRY — ممنوع الاقتراب', P.gate[0] - 5, 2.4, P.z0 - 0.05, PI, 3.2, { bg: '#c0281e', fg: '#ffffff' }); sign('DETENTION', P.gate[0] + 5, 2.3, P.z0 - 0.05, PI, 2.2, { bg: '#1b1b1b', fg: '#e8e2d2' });
      for (let x = P.x0; x < P.x1; x += 0.8) B.geo(() => new THREE.TorusGeometry(0.22, 0.015, 4, 10), T(x, h + 0.2, P.z0 + 0.1, 0, 1, 1, 1, 0, PI / 2), 'iron'); }
    // الزنازين: جدار خلفي هو السور، جدران جانبية، وقضبان أمامية (الأبواب تنبني بالتشغيل وتنفتح)
    const cz0 = P.cells[0].z, cw = 8;
    for (let i = 0; i <= 4; i++) { const x = P.cells[0].x - cw / 2 + i * cw; B.box(x - 0.15, 0, cz0, x + 0.15, 3, P.z1 - 0.2, 'concrete'); }
    B.box(P.cells[0].x - cw / 2, 3, cz0, P.cells[3].x + cw / 2, 3.2, P.z1 - 0.2, 'concrete');
    for (const c of P.cells) { for (const s of [-1, 1]) { const a = c.x + s * 0.65, b = c.x + s * (cw / 2 - 0.15); B.col(Math.min(a, b), 0, cz0 - 0.08, Math.max(a, b), 3, cz0 + 0.08, MAT.metal, F.NOBULLET); if (vis) for (let x = Math.min(a, b) + 0.08; x < Math.max(a, b); x += 0.16) B.geo(() => new THREE.CylinderGeometry(0.025, 0.025, 3, 5), T(x, 1.5, cz0), 'iron'); }
      if (vis) { B.box(c.x - cw / 2 + 0.3, 2.9, cz0 - 0.1, c.x + cw / 2 - 0.3, 3.0, cz0 + 0.1, 'iron', { col: false }); mat(c.x + 2, 13, PI / 2); B.geo(() => new THREE.CylinderGeometry(0.18, 0.2, 0.4, 8), T(c.x - 2.6, 0.2, 15.5), 'rust'); } }
    // برج الحراسة وكشك وحمّامات
    { const [tx, tz] = P.tower; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(tx + a * 1.2 - 0.1, 0, tz + b * 1.2 - 0.1, tx + a * 1.2 + 0.1, 5.2, tz + b * 1.2 + 0.1, 'deadwood');
      B.box(tx - 1.6, 5.2, tz - 1.6, tx + 1.6, 5.4, tz + 1.6, 'wood'); if (vis) { B.box(tx - 1.6, 5.4, tz - 1.6, tx + 1.6, 6.3, tz - 1.5, 'wood', { col: false }); B.box(tx - 1.6, 5.4, tz + 1.5, tx + 1.6, 6.3, tz + 1.6, 'wood', { col: false }); tinRoof(tx - 1.6, tz - 1.6, tx + 1.6, tz + 1.6, 7.6, 0.05); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(tx + a * 1.5 - 0.05, 5.4, tz + b * 1.5 - 0.05, tx + a * 1.5 + 0.05, 7.7, tz + b * 1.5 + 0.05, 'deadwood', { col: false }); }
      for (let y = 0.4; y < 5.2; y += 0.45) B.box(tx + 1.3, y, tz - 0.3, tx + 1.5, y + 0.06, tz + 0.3, 'deadwood', { col: false }); B.col(tx + 1.3, 0, tz - 0.3, tx + 1.5, 5.3, tz + 0.3, MAT.wood, F.LADDER); }
    B.box(-382, 0, -16, -374, 2.8, -9, 'concrete'); if (vis) tinRoof(-382, -16, -374, -9, 2.8, 0.04);
    fireBarrel(...P.yard); fireBarrel(-346, -12); tires(-360, -14); crate(-376, -5); crate(-376.8, -5); crate(-376.4, -4.2, 0.7);
    B.light(-357, 3.3, 10.4, 0xffd090, 0.9, 9, 1); }
  // الشمال: المزارع المحرّمة (القسم 12 تنحرگ) وبيوت متفرّقة
  { const [x0, z0, x1, z1] = DC.farms; floor(x0, z0, x1, z1, 'mud'); if (vis) for (let x = x0 + 1; x < x1 - 1; x += 1.6) for (let z = z0 + 1.2; z < z1 - 0.8; z += 1.3) if (R() < 0.85) B.geo(() => new THREE.ConeGeometry(0.35 + R() * 0.2, 0.9 + R() * 0.6, 6), T(x + (R() - 0.5) * 0.4, 0.5, z, R() * 6), R() < 0.7 ? 'leafGreen' : 'leafDark');
    for (let x = x0; x < x1; x += 3) B.box(x, 0, z1 + 0.3, x + 0.1, 1.2, z1 + 0.4, 'deadwood', { col: false }); B.col(x0, 0, z1 + 0.25, x1, 1.2, z1 + 0.45, MAT.wood, F.NOBULLET); }
  row(-268, -150, -84, -78, 's');
  // ================= الشوارع: أعمدة ميّتة، أسلاك، براميل نار، سيارات محروقة، زبالة =================
  for (let x = -146; x > -390; x -= 18) { pole(x, -23.2); pole(x - 9, -30.8); wire(x, -23.2, x - 9, -30.8, 6.4, 6.4); if (x > -380) wire(x, -23.2, x - 18, -23.2, 6.4, 6.4); }
  for (let x = -110; x > -390; x -= 20) { pole(x, 29.4); if (x > -380) wire(x, 29.4, x - 20, 29.4, 6.4, 6.4); }
  for (const [x, z] of [[-176, -24.6], [-242, -24.4], [-268, -29.6], [-332, -29.8], [-150, 23], [-232, 27.8], [-300, 22.8], [-371, 28], [-141, -48], [-201, -50], [-261, 0], [-321, -50], [-387.5, -45]]) fireBarrel(x, z);
  burntCar(-190, -29.4, PI / 2 + 0.1); burntCar(-261.2, 10, 0.1); burntCar(-345, 23.2, PI / 2 - 0.05); burntCar(-215, -70, PI / 2);
  for (const [x, z] of [[-166, -29.5], [-214, -24.6], [-283, -29.8], [-318, 23.4], [-252, 27.8], [-146, -10], [-207, 1], [-366, -29.8], [-143.5, 12]]) trash(x, z);
  for (const [x, z] of [[-224, 27.6], [-276, -23.8], [-336, 28]]) tires(x, z);
  // ================= شبكة المشي (المارّة والغزاة) =================
  const ids = {};
  const node = (x, z) => { const k = x + ',' + z; return ids[k] ?? (ids[k] = B.node(x, 0.05, z)); };
  const line = pts => { for (let i = 1; i < pts.length; i++) B.link(node(...pts[i - 1]), node(...pts[i])); };
  const xs = [-143, -173, -203, -233, -263, -293, -323, -357, -389];
  line(xs.map(x => [x, -27])); line([[-92, 25.5], [-110, 25.5], [-125, 25.5], ...xs.map(x => [x, 25.5])]); line([-146, -173, -203, -233, -263, -293, -323, -357, -389].filter(x => x <= -146).map(x => [x, -68]));
  for (const x of DC_STREETS.ns) line([[x, -68], [x, -48], [x, -27], [x, 0], [x, 25.5]]);
  line([[-173, -27], [-173, -14], [-173, -1], [-173, 12]]); // السوق السوداء
  line([[-225, -27], [-225, -30], [-225, -33], [-226, -36], [-232, -36], [-233, -40]]); // باب الوكر وداخله
  line([[-294, -27], [-294, -34], [-294, -40], [-299, -47], [-299, -52], [-299, -56.5]]); // بيت الوكيل
  line([[-357, -27], [-357, -20], [-357, -6], [-357, 4], [-338, 4], [-338, 18], [-338, 25.5]]); // السجن
  // نربط بوابة حي الجهاد بأقرب عقدة من شبكة السوق
  { let best = -1, bd = 1e9; B.navN.forEach((n, i) => { if (n[0] < -91) return; const d = Math.hypot(n[0] + 86, n[2] - 25.5); if (d < bd) { bd = d; best = i; } }); if (best >= 0 && bd < 14) B.link(node(-92, 25.5), best); }
}
