// القسم 13 (أ): «جبهة الشمال» — منطقة ثلجية منفصلة شمال العالم (تنوصل بالطيارة):
// مدينة الثلج بشوارع مبلّطة بخطوط وإشارات وأرصفة وبنايات بثلج على السطوح، مطار الشمال، قرية، الوادي العميق
// وجسره الحديدي الكبير (قوسان وشبكة دعامات — قسمه الوسطاني يُرسم بالتشغيل حتى ينهار بمهمّة «نسف الجسر»)،
// وجسر حجري قديم، وطريق إمداد الغزاة ومعسكرهم وراء الوادي. التصادم حتمي (بذرة ثابتة) حتى يبني السيرفر نفس العالم
import * as THREE from 'three';
import { N, SOUTH_AIR } from './northdata.js';
export { N, SOUTH_AIR };

export function buildNorth(B, H) {
  const { T, vis, MAT, signs, streetLamp } = H;
  let sd = 1313; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, pick = a => a[Math.floor(R() * a.length)];
  // عشوائية للزينة فقط (حتى ما يختلف تسلسل R بين السيرفر بلا رسم والعميل — التصادم لازم يطابق)
  let sv = 7771; const Rv = () => { sv = (sv * 16807) % 2147483647; return sv / 2147483647; }, pickv = a => a[Math.floor(Rv() * a.length)];
  const PI = Math.PI, [X0, Z0, X1, Z1] = N.rect, G = N.gorge, hw = N.hw;
  const vbox = (x0, y0, z0, x1, y1, z1, m, o = {}) => { if (vis) B.box(x0, y0, z0, x1, y1, z1, m, { col: false, ...o }); };
  const floor = (x0, z0, x1, z1, m, y = 0) => vbox(x0, y - 0.2, z0, x1, y, z1, m, { faces: 'py', ao: null });
  const sign = (text, x, y, z, ry, w, opt) => { if (vis) signs.push({ text, x, y, z, ry, w, opt: opt || {} }); };
  // سياج شبكي: تصادم كامل، والرسم أعمدة وأسلاك أفقيّة وشبك رفيع (بدل لوح حديد أسود)
  const fence = (x0, y0, z0, x1, y1, z1) => { B.col(x0, y0, z0, x1, y1, z1, MAT.metal); if (!vis) return; const alongX = x1 - x0 >= z1 - z0, L = alongX ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const seg = (a0, a1, y, t) => alongX ? vbox(a0, y, cz - t, a1, y + t * 2, cz + t, 'iron', { ao: null }) : vbox(cx - t, y, a0, cx + t, y + t * 2, a1, 'iron', { ao: null });
    for (let k = 0; k <= Math.max(1, Math.round(L / 3)); k++) { const a = (alongX ? x0 : z0) + Math.min(L, k * 3); alongX ? vbox(a - 0.05, y0, cz - 0.05, a + 0.05, y1 + 0.1, cz + 0.05, 'iron') : vbox(cx - 0.05, y0, a - 0.05, cx + 0.05, y1 + 0.1, a + 0.05, 'iron'); }
    const a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1; for (const f of [0.08, 0.5, 0.96]) seg(a0, a1, y0 + (y1 - y0) * f, 0.035); for (let y = y0 + 0.25; y < y1 - 0.1; y += 0.32) seg(a0, a1, y, 0.008);
    if (y1 - y0 > 2) for (let a = a0; a < a1 - 0.2; a += 0.45) alongX ? vbox(a, y1 + 0.05, cz - 0.06, a + 0.18, y1 + 0.18, cz + 0.06, 'rust', { ao: null }) : vbox(cx - 0.06, y1 + 0.05, a, cx + 0.06, y1 + 0.18, a + 0.18, 'rust', { ao: null }); };

  // ================= الأرض والحدود =================
  // الأرض صلبة إلا الوادي (أرضه عميقة)
  const C = N.C, GU = C.gully, RD = C.road, bw = GU.bw / 2;
  B.col(X0, -1, G.z1, X1, 0, Z1, MAT.sand); B.col(X0, -1, GU.z1, X1, 0, G.z0, MAT.sand); B.col(X0, -1, Z0, X1, 0, GU.z0, MAT.sand);
  B.col(X0, G.y - 1, G.z0, X1, G.y, G.z1, MAT.stone); B.col(X0, GU.y - 1, GU.z0, X1, GU.y, GU.z1, MAT.stone);
  floor(X0, G.z1, X1, Z1, 'snow'); floor(X0, GU.z1, X1, G.z0, 'snow'); floor(X0, Z0, X1, GU.z0, 'snow'); floor(X0, G.z0, X1, G.z1, 'snowDirty', G.y); floor(X0, GU.z0, X1, GU.z1, 'ice', GU.y);
  // حدود غير مرئية (الجبال وراها)
  B.col(X0 - 6, 0, Z0 - 6, X1 + 6, 45, Z0); B.col(X0 - 6, 0, Z1, X1 + 6, 45, Z1 + 6); B.col(X0 - 6, 0, Z0, X0, 45, Z1); B.col(X1, 0, Z0, X1 + 6, 45, Z1);
  B.col(X0 - 6, G.y, G.z0, X0, 45, G.z1); B.col(X1, G.y, G.z0, X1 + 6, 45, G.z1); B.col(X0 - 6, GU.y, GU.z0, X0, 45, GU.z1); B.col(X1, GU.y, GU.z0, X1 + 6, 45, GU.z1);

  // ================= الوادي: جدران صخرية متكسّرة، ثلج بالحافّات، نهر متجمّد وصخور =================
  for (const [ze, s] of [[G.z0, 1], [G.z1, -1]]) { // s: اتجاه داخل الوادي
    for (let x = X0; x < X1; x += 6) {
      if (Math.abs(x + 3 - N.bridge.x) < 7 || Math.abs(x + 3 - N.oldBridge.x) < 4) { /* تحت الجسور تبقى الجدران */ }
      const j = R() * 1.6, steps = 4;
      for (let k = 0; k < steps; k++) { const y0 = G.y + (k / steps) * -G.y, y1 = G.y + ((k + 1) / steps) * -G.y, inset = (steps - k) * 0.6 + j * (k % 2);
        const za = s > 0 ? ze : ze - inset - 1.2, zb = s > 0 ? ze + inset + 1.2 : ze;
        B.box(x, y0, Math.min(za, zb), x + 6.05, y1, Math.max(za, zb), k % 2 ? 'rockGrey' : 'rockDark'); }
      vbox(x, -0.05, s > 0 ? ze - 1.4 : ze, x + 6.05, 0.12 + R() * 0.15, s > 0 ? ze : ze + 1.4, 'snow', { ao: null }); // ثلج على الحافّة
      { const on = R() < 0.35, rr = 0.8 + R() * 1.1, rz = ze - s * (2 + R() * 3); if (on && Math.abs(x + 3 - N.bridge.x) > 12 && Math.abs(x + 3 - N.oldBridge.x) > 10) { B.col(x + 3 - rr * 0.7, 0, rz - rr * 0.7, x + 3 + rr * 0.7, rr * 0.9, rz + rr * 0.7, MAT.stone); if (vis) B.geo(() => new THREE.DodecahedronGeometry(rr, 0), T(x + 3, rr * 0.25, rz, Rv() * 6, 1, 0.75, 1), 'rockGrey'); } } // صخور على الحافّة (صلبة)
    }
    // حاجز حجري واطئ على الحافّة (ما توقع بالصدفة) عدا عند الجسرين
    for (let x = X0; x < X1; x += 4) { if (Math.abs(x + 2 - N.bridge.x) < 8 || Math.abs(x + 2 - N.oldBridge.x) < 5) continue; B.box(x, 0, ze - (s > 0 ? 0.9 : -0.3), x + 3.6, 0.7, ze - (s > 0 ? 0.3 : -0.9), 'rockGrey'); }
  }
  // قاع الوادي: نهر متجمّد بالنص وصخور كبيرة
  vbox(X0, G.y, -1533, X1, G.y + 0.05, -1527, 'ice', { faces: 'py', ao: null });
  for (let i = 0; i < 60; i++) { const x = X0 + R() * (X1 - X0), z = G.z0 + 6 + R() * (G.z1 - G.z0 - 12), r = 0.8 + R() * 2.4; if (Math.abs(x - N.bridge.x) < 10 && i % 3) continue; B.col(x - r * 0.7, G.y, z - r * 0.7, x + r * 0.7, G.y + r * 1.1, z + r * 0.7, MAT.stone); if (vis) B.geo(() => new THREE.DodecahedronGeometry(r, 0), T(x, G.y + r * 0.45, z, Rv() * 6, 1, 0.8, 1), Rv() < 0.5 ? 'rockGrey' : 'rockDark'); }

  // ================= الجسر الحديدي الكبير (طريق الجسر x=80) =================
  { const Br = N.bridge, x0 = Br.x - Br.w / 2, x1 = Br.x + Br.w / 2, zA = G.z0 - 6, zB = G.z1 + 6, [m0, m1] = Br.mid;
    // سطح الجسر: التصادم كامل (القسم الوسطاني نفسه يُرسم بالتشغيل ويُحجز بحواجز إذا انهار)
    // الطرفان ثابتان، والقسم الوسطاني نسجّل أرقام صناديقه حتى نلغيها لمّا ينهار (src/game/north.js)
    for (const [a, b] of [[zA, m0], [m1, zB]]) { B.col(x0, -1.2, a, x1, 0, b, MAT.metal); B.col(x0 - 0.5, 0, a, x0, 1.2, b, MAT.metal); B.col(x1, 0, a, x1 + 0.5, 1.2, b, MAT.metal); }
    const W = B.w, k0 = W.mat.length; B.col(x0, -1.2, m0, x1, 0, m1, MAT.metal); B.col(x0 - 0.5, 0, m0, x0, 1.2, m1, MAT.metal); B.col(x1, 0, m0, x1 + 0.5, 1.2, m1, MAT.metal);
    W.northDeck = [k0, k0 + 1, k0 + 2];
    if (vis) {
      // الطرفان الثابتان: بلاطة خرسانية، عوارض حديد، دربزين، أعمدة إنارة
      for (const [a, b] of [[zA, m0], [m1, zB]]) {
        B.box(x0, -1.2, a, x1, 0.02, b, 'asphalt', { col: false });
        B.box(x0 - 0.6, -2.4, a, x0, 0.05, b, 'rust', { col: false }); B.box(x1, -2.4, a, x1 + 0.6, 0.05, b, 'rust', { col: false });
        for (let z = a; z < b; z += 2) for (const xx of [x0 - 0.35, x1 + 0.35]) B.box(xx - 0.06, 0, z, xx + 0.06, 1.15, z + 0.12, 'iron', { col: false });
        for (const xx of [x0 - 0.35, x1 + 0.35]) { B.box(xx - 0.09, 1.05, a, xx + 0.09, 1.2, b, 'iron', { col: false }); B.box(xx - 0.07, 0.55, a, xx + 0.07, 0.65, b, 'iron', { col: false }); }
        for (let z = a; z < b; z += 3) B.box(Br.x - 0.08, 0.021, z, Br.x + 0.08, 0.03, z + 1.5, 'paintWhite', { col: false, faces: 'py', ao: null });
      }
      // القوسان الحديديّان تحت السطح: من الدعامتين (عمق 26م) للنص، بمقاطع متتالية
      const arcY = t => -26 + 24 * Math.sin(Math.PI * t), aZ0 = G.z0 + 1, aZ1 = G.z1 - 1;
      for (const xr of [x0 + 0.6, x1 - 0.6]) {
        const n = 26; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, za = aZ0 + (aZ1 - aZ0) * t0, zb = aZ0 + (aZ1 - aZ0) * t1, ya = arcY(t0), yb = arcY(t1), L = Math.hypot(zb - za, yb - ya), ang = Math.atan2(yb - ya, zb - za);
          const zm = (za + zb) / 2; if (zm > m0 - 0.5 && zm < m1 + 0.5) continue; // قوس الوسط يُرسم بالتشغيل (ينهار ويّا الجسر)
          B.geo(() => new THREE.BoxGeometry(1.1, 1.3, L + 0.1), T(xr, (ya + yb) / 2, zm, 0, 1, 1, 1, -ang), 'rust');
          if (i % 2 === 0 && (za < m0 || za > m1)) { const yt = -1.2, h = yt - ya; if (h > 1) B.geo(() => new THREE.BoxGeometry(0.45, h, 0.45), T(xr, ya + h / 2, za), 'iron'); } }
        // دعامات خرسانية على جدار الوادي
        for (const zz of [aZ0, aZ1]) B.box(xr - 1.4, G.y, zz - 2, xr + 1.4, -24, zz + 2, 'concrete', { col: false });
      }
      // شبكة حديد بين القوسين (تقاطعات)
      for (let i = 1; i < 13; i++) { const t = i / 13, z = aZ0 + (aZ1 - aZ0) * t, y = arcY(t); if (z > m0 - 1 && z < m1 + 1) continue; B.box(x0 + 0.6, y - 0.2, z - 0.2, x1 - 0.6, y + 0.2, z + 0.2, 'iron', { col: false }); }
      // أعمدة إنارة على الجسر
      for (const z of [zA + 2, zB - 2]) for (const xx of [x0 - 0.4, x1 + 0.4]) { B.box(xx - 0.1, 0, z - 0.1, xx + 0.1, 6, z + 0.1, 'iron', { col: false }); B.glow(xx + (xx < Br.x ? 0.8 : -0.8), 6, z, 0.4, 0xffd8a0, 1); }
      sign('جسر الصمود', Br.x, 3.2, zB + 1.2, 0, 3.4, { bg: '#1d3a5a', fg: '#ffffff', nopoi: true });
    }
    // دعامات تصادم القوس (حتى ما تعبر من خلالها بقاع الوادي)
    for (const xr of [x0 + 0.6, x1 - 0.6]) for (const zz of [G.z0 + 1, G.z1 - 1]) B.col(xr - 1.4, G.y, zz - 2, xr + 1.4, -24, zz + 2, MAT.stone);
  }
  // الجسر الحجري القديم (غرب): ضيّق بثلاث قناطر
  { const x = N.oldBridge.x, w = N.oldBridge.w / 2, zA = G.z0 - 3, zB = G.z1 + 3;
    B.col(x - w, -1.4, zA, x + w, 0, zB, MAT.stone); B.col(x - w - 0.5, 0, zA, x - w, 0.9, zB, MAT.stone); B.col(x + w, 0, zA, x + w + 0.5, 0.9, zB, MAT.stone);
    if (vis) { B.box(x - w, -1.4, zA, x + w, 0.02, zB, 'stone', { col: false }); B.box(x - w - 0.5, 0, zA, x - w, 0.9, zB, 'brickPale', { col: false }); B.box(x + w, 0, zA, x + w + 0.5, 0.9, zB, 'brickPale', { col: false });
      for (const z of [G.z0 + 14, -1530, G.z1 - 14]) B.box(x - w, G.y, z - 3, x + w, -1.4, z + 3, 'brickPale', { col: false }); }
    for (const z of [G.z0 + 14, -1530, G.z1 - 14]) B.col(x - w, G.y, z - 3, x + w, -1.4, z + 3, MAT.stone);
  }

  // ================= مدينة الثلج =================
  const cx0 = -230, cx1 = 120, cz0 = -1476, cz1 = -1236;
  // الشوارع: إسفلت بخطوط وسط، أرصفة، أكوام ثلج
  for (const z of N.ew) { floor(cx0, z - hw, cx1 + (z === N.ew[0] ? 400 : 0), z + hw, 'asphalt', 0.01); if (vis) { for (let x = cx0 + 2; x < cx1 + (z === N.ew[0] ? 395 : 0); x += 6) vbox(x, 0.015, z - 0.08, x + 3, 0.02, z + 0.08, 'paintWhite', { faces: 'py', ao: null }); for (const s of [-1, 1]) vbox(cx0, 0, z + s * hw - (s > 0 ? 0 : 1.8), cx1, 0.16, z + s * hw + (s > 0 ? 1.8 : 0), 'concrete', { ao: null }); } }
  for (const x of N.ns) { floor(x - hw, cz0 - (x === N.bridge.x ? 24 : 0), x + hw, cz1 + hw, 'asphalt', 0.012); if (vis) for (let z = cz0; z < cz1; z += 6) vbox(x - 0.08, 0.017, z, x + 0.08, 0.022, z + 3, 'paintWhite', { faces: 'py', ao: null }); }
  // إشارات المرور على التقاطعات
  for (const x of N.ns) for (const z of N.ew) { const px = x + hw + 0.6, pz = z + hw + 0.6; B.col(px - 0.1, 0, pz - 0.1, px + 0.1, 4, pz + 0.1, MAT.metal);
    if (vis) { B.box(px - 0.08, 0, pz - 0.08, px + 0.08, 4, pz + 0.08, 'iron', { col: false }); B.box(px - 0.22, 3.1, pz - 0.18, px + 0.22, 4.3, pz + 0.18, 'dark', { col: false }); const on = Rv(); B.glow(px, 4.05, pz - 0.2, 0.16, on < 0.5 ? 0xff2a1a : 0x2a2a2a, 1); B.glow(px, 3.7, pz - 0.2, 0.16, on > 0.5 && on < 0.6 ? 0xffb020 : 0x2a2a2a, 1); B.glow(px, 3.35, pz - 0.2, 0.16, on >= 0.6 ? 0x2aff5a : 0x2a2a2a, 1); } }
  // إنارة الشوارع
  for (const z of N.ew) for (let x = cx0 + 8; x < cx1; x += 22) streetLamp(x, z - hw - 0.9, 0xffe2b8, 2.4, 13, 0, 0);
  // البنايات: كتل بين الشوارع، بنايات 2–5 طوابق بنوافذ وشرفات، وثلج على السطوح والحافّات
  const WALLS = ['brickPale', 'plasterWhite', 'concrete', 'brickRed', 'plasterBlue', 'plasterOchre'];
  const SHOPS = ['مطعم الثلج', 'حلاق الجبهة', 'أزياء الشمال الشتوية', 'نادي الصمود', 'بنادق ومسدسات الشمال', 'مقهى الشتاء', 'صيدلية الجبهة', 'مخبز الشمال', 'مطعم الجبل'];
  let shopI = 0;
  const bld = (x0, z0, x1, z1, face) => {
    const fl = 2 + Math.floor(R() * 4), h = fl * 3.3 + 0.6, wall = pick(WALLS);
    B.box(x0, 0, z0, x1, h, z1, wall);
    if (!vis) return;
    // الثلج على السطح وحافّته المتدلّية
    B.box(x0 - 0.15, h, z0 - 0.15, x1 + 0.15, h + 0.28, z1 + 0.15, 'snow', { col: false });
    for (let k = 0; k < 3; k++) if (Rv() < 0.6) B.geo(() => new THREE.SphereGeometry(0.6 + Rv() * 0.6, 7, 5, 0, PI * 2, 0, PI / 2), T(x0 + 1 + Rv() * (x1 - x0 - 2), h + 0.25, z0 + 1 + Rv() * (z1 - z0 - 2), 0, 1, 0.5, 1), 'snow');
    // الواجهة: نوافذ بكل طابق وحافّة ثلج تحت كل صف
    const fz = face === 's' ? z1 : z0, out = face === 's' ? 1 : -1, L = x1 - x0;
    for (let f = 0; f < fl; f++) { const y = f * 3.3 + 1.2; if (f === 0 && L > 7) continue;
      for (let u = 0.9; u < L - 1.4; u += 2.4) { vbox(x0 + u, y, fz - 0.04 * -out, x0 + u + 1.2, y + 1.5, fz + 0.05 * out, Rv() < 0.25 ? 'glow' : 'glassDark'); vbox(x0 + u - 0.1, y - 0.12, Math.min(fz, fz + 0.35 * out), x0 + u + 1.3, y, Math.max(fz, fz + 0.35 * out), 'snow'); }
      if (f > 0 && Rv() < 0.35) { const u = 1 + Rv() * (L - 4); vbox(x0 + u, y - 0.25, Math.min(fz, fz + 1.1 * out), x0 + u + 2.6, y - 0.1, Math.max(fz, fz + 1.1 * out), 'concrete'); vbox(x0 + u, y - 0.1, fz + 1.05 * out - 0.04, x0 + u + 2.6, y + 0.8, fz + 1.05 * out + 0.04, 'iron'); } }
    // الطابق الأرضي: محل بلافتة إذا الواجهة عريضة
    if (L > 7) { vbox(x0 + 1, 0, Math.min(fz, fz + 0.06 * out), x1 - 1, 2.6, Math.max(fz, fz + 0.06 * out), 'glassDark'); vbox(x0 + 0.6, 2.7, Math.min(fz, fz + 0.9 * out), x1 - 0.6, 2.85, Math.max(fz, fz + 0.9 * out), pickv(['paintRed', 'woodGreen', 'woodBlue', 'iron']));
      if (shopI < SHOPS.length && Rv() < 0.75) sign(SHOPS[shopI++], (x0 + x1) / 2, 3.35, fz + 0.12 * out, face === 's' ? 0 : PI, Math.min(5, L - 2), { bg: pickv(['#1d3a5a', '#5a1d1d', '#1d4a2a', '#3a2a1a']), fg: '#ffffff' }); }
    else { const u = L / 2 - 0.6; vbox(x0 + u, 0, Math.min(fz, fz + 0.07 * out), x0 + u + 1.2, 2.2, Math.max(fz, fz + 0.07 * out), pickv(['woodBlue', 'paintRed', 'woodDark'])); }
  };
  const xs = N.ns, zs = N.ew;
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const bx0 = xs[i] + hw + 2, bx1 = xs[i + 1] - hw - 2, bz0 = zs[j + 1] + hw + 2, bz1 = zs[j] - hw - 2; // (z سالب: zs[j] أكبر)
    if (bx1 - bx0 < 8) continue; const depth = Math.min(16, (bz1 - bz0) / 2 - 2);
    for (const face of ['s', 'n']) { let x = bx0; while (x < bx1 - 6) { const w = Math.min(bx1 - x, 8 + R() * 8); if (bx1 - x - w < 6) { bld(x, face === 's' ? bz1 - depth : bz0, bx1, face === 's' ? bz1 : bz0 + depth, face); break; } bld(x, face === 's' ? bz1 - depth : bz0, x + w - 0.3, face === 's' ? bz1 : bz0 + depth, face); x += w; } }
    // ساحة داخلية: ثلج وأشجار صنوبر عارية
    if (vis) for (let k = 0; k < 3; k++) { const tx = bx0 + 4 + Rv() * (bx1 - bx0 - 8), tz = (bz0 + bz1) / 2 + (Rv() - 0.5) * 4; B.geo(() => new THREE.ConeGeometry(1.2, 4.5, 7), T(tx, 2.6, tz), 'leafGreen'); B.geo(() => new THREE.ConeGeometry(1.25, 1.4, 7), T(tx, 4.4, tz), 'snow'); B.box(tx - 0.12, 0, tz - 0.12, tx + 0.12, 0.9, tz + 0.12, 'woodDark', { col: false }); }
  }
  // ساحة وسط المدينة ونصب ولافتة
  sign('مدينة الثلج — جبهة الشمال', -95, 4.2, N.ew[0] + hw + 0.2, PI, 6, { bg: '#1d3a5a', fg: '#ffffff', nopoi: true });
  // سيّارات واقفة مغطّاة ثلج (كتل) على جوانب الشوارع
  if (vis) for (let i = 0; i < 26; i++) { const z = pickv(zs), x = cx0 + 10 + Rv() * (cx1 - cx0 - 20), s = Rv() < 0.5 ? -1 : 1, zz = z + s * (hw - 1.3); if (N.ns.some(nx => Math.abs(nx - x) < hw + 4)) continue; const col = pickv(['paintRed', 'woodBlue', 'paintWhite', 'dark', 'iron']);
    B.box(x - 2.1, 0.25, zz - 0.85, x + 2.1, 1.05, zz + 0.85, col, { col: false }); B.box(x - 1.2, 1.05, zz - 0.8, x + 1.0, 1.55, zz + 0.8, 'glassDark', { col: false }); B.box(x - 1.25, 1.55, zz - 0.82, x + 1.05, 1.7, zz + 0.82, 'snow', { col: false });
    for (const a of [-1.4, 1.4]) for (const b of [-0.8, 0.8]) B.geo(() => new THREE.CylinderGeometry(0.33, 0.33, 0.22, 10), T(x + a, 0.33, zz + b, 0, 1, 1, 1, PI / 2), 'rubber'); }

  // ================= مطار الشمال =================
  { const A = N.airport;
    floor(A.x0, A.z0, A.x1, A.z1, 'asphalt', 0.02); floor(240, -1243, 410, A.z0, 'concrete', 0.015); // المدرج والساحة بينه وبين الشارع
    if (vis) { for (let x = A.x0 + 6; x < A.x1 - 6; x += 12) vbox(x, 0.025, -1205.3, x + 6, 0.03, -1204.7, 'paintWhite', { faces: 'py', ao: null });
      for (let x = A.x0; x <= A.x1; x += 10) for (const z of [A.z0 + 0.4, A.z1 - 0.4]) B.glow(x, 0.25, z, 0.22, 0xffe08a, 1);
      for (const x of [A.x0 + 4, A.x1 - 4]) for (let z = A.z0 + 2; z < A.z1 - 1; z += 2.2) vbox(x - 0.4, 0.025, z, x + 0.4, 0.03, z + 1.2, 'paintWhite', { faces: 'py', ao: null }); }
    // الحظيرة (ظهرها للشارع ومفتوحة صوب المدرج) وبرج المراقبة ومبنى المطار
    const hx0 = 290, hx1 = 322, hz0 = -1242, hz1 = -1220; B.box(hx0, 0, hz0, hx1, 9, hz0 + 0.6, 'iron'); B.box(hx0, 0, hz0, hx0 + 0.6, 9, hz1, 'iron'); B.box(hx1 - 0.6, 0, hz0, hx1, 9, hz1, 'iron');
    if (vis) { B.box(hx0 - 0.5, 9, hz0 - 0.5, hx1 + 0.5, 9.5, hz1 + 0.5, 'iron', { col: false }); B.box(hx0 - 0.6, 9.5, hz0 - 0.6, hx1 + 0.6, 9.8, hz1 + 0.6, 'snow', { col: false }); sign('حظيرة الطائرات', (hx0 + hx1) / 2, 8, hz1 + 0.1, 0, 4, { bg: '#2a2a2a', fg: '#ffffff', nopoi: true }); }
    B.box(352, 0, -1242, 360, 15, -1234, 'concrete'); if (vis) { B.box(350.5, 15, -1243.5, 361.5, 18, -1232.5, 'glassDark', { col: false }); B.box(350, 18, -1244, 362, 18.5, -1232, 'snow', { col: false }); B.glow(356, 19.2, -1238, 0.4, 0xff3020, 1); }
    B.box(372, 0, -1242, 396, 4.2, -1230, 'plasterWhite'); if (vis) { B.box(371.8, 4.2, -1242.2, 396.2, 4.5, -1229.8, 'snow', { col: false }); sign('مطار الشمال', 384, 3.4, -1229.9, 0, 5, { bg: '#1d3a5a', fg: '#ffffff' }); }
    sign('موقف النقل — مطار الشمال', A.kiosk[0], 2.4, A.kiosk[1] - 0.6, 0, 3.4, { bg: '#1d3a5a', fg: '#ffffff', nopoi: true });
    B.col(A.kiosk[0] - 1.2, 0, A.kiosk[1] - 1.6, A.kiosk[0] + 1.2, 2.2, A.kiosk[1] - 0.8, MAT.wood); vbox(A.kiosk[0] - 1.2, 0, A.kiosk[1] - 1.6, A.kiosk[0] + 1.2, 2.2, A.kiosk[1] - 0.8, 'woodBlue');
    // سياج وراء المدرج
    if (vis) for (let x = A.x0 - 6; x < A.x1 + 6; x += 3) vbox(x, 0, A.z1 + 5.9, x + 0.08, 2.2, A.z1 + 6.05, 'iron');
    B.col(A.x0 - 6, 0, A.z1 + 5.9, A.x1 + 6, 2.2, A.z1 + 6.05, MAT.metal, 0);
  }

  // ================= قرية الشمال (شرق المدينة) =================
  { const V = N.village; floor(V.x0, V.z0, V.x1, V.z1, 'snowDirty', 0.01);
    for (let i = 0; i < 11; i++) { const x = V.x0 + 6 + (i % 6) * 19 + R() * 3, z = i < 6 ? V.z0 + 6 : V.z1 - 18, w = 7 + R() * 4, d = 7 + R() * 4; B.box(x, 0, z, x + w, 3.2 + R() * 1.2, z + d, pick(['mud', 'brickPale', 'plasterWhite']));
      if (vis) { B.geo(() => new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.2, 4), T(x + w / 2, 5.1, z + d / 2, PI / 4), 'snow'); const dz = i < 6 ? z + d : z; B.box(x + w / 2 - 0.6, 0, dz - 0.05, x + w / 2 + 0.6, 2.1, dz + 0.05, pickv(['woodBlue', 'woodDark', 'paintRed']), { col: false }); } }
    floor(cx1, V.c[1] - 3.5, V.x0, V.c[1] + 3.5, 'snowDirty', 0.011); // درب ترابي من المدينة للقرية
    sign('قرية الجبل', V.x0 - 1, 2.6, V.c[1], -PI / 2, 3, { bg: '#3a2a1a', fg: '#fff0d0', nopoi: true });
  }

  // ================= طريق الإمداد ومعسكر الغزاة (شمال الوادي) =================
  { const S = N.supply; for (let i = 0; i < S.length - 1; i++) floor(Math.min(S[i][0], S[i + 1][0]), S[i][1] - 5, Math.max(S[i][0], S[i + 1][0]), S[i][1] + 5, 'snowDirty', 0.012);
    floor(N.bridge.x - 6, G.z0 - 16, N.bridge.x + 6, G.z0 - 6, 'snowDirty', 0.013); floor(N.oldBridge.x - 3, S[0][1] + 5, N.oldBridge.x + 3, G.z0 - 3, 'snowDirty', 0.013);
    const Bs = N.base; floor(Bs.x0, Bs.z0, Bs.x1, Bs.z1 - 3, 'snowDirty', 0.014);
    // سواتر رملية، أبراج، خيم، حاويات
    const bag = (x0, z0, x1, z1) => { B.box(x0, 0, z0, x1, 1.1, z1, 'sack'); if (vis) B.box(x0, 1.1, z0, x1, 1.25, z1, 'snow', { col: false }); };
    bag(Bs.x0, Bs.z1 - 3, Bs.c[0] - 8, Bs.z1 - 2); bag(Bs.c[0] + 8, Bs.z1 - 3, Bs.x1, Bs.z1 - 2); bag(Bs.x0, Bs.z0, Bs.x0 + 1, Bs.z1 - 3); bag(Bs.x1 - 1, Bs.z0, Bs.x1, Bs.z1 - 3);
    for (const [tx, tz] of [[Bs.x0 + 4, Bs.z1 - 6], [Bs.x1 - 4, Bs.z1 - 6]]) { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(tx + a * 1.3 - 0.12, 0, tz + b * 1.3 - 0.12, tx + a * 1.3 + 0.12, 6, tz + b * 1.3 + 0.12, 'iron'); B.box(tx - 1.8, 6, tz - 1.8, tx + 1.8, 6.2, tz + 1.8, 'wood'); if (vis) { B.box(tx - 1.8, 6.2, tz - 1.8, tx + 1.8, 7.2, tz - 1.7, 'sack', { col: false }); B.box(tx - 2, 8.4, tz - 2, tx + 2, 8.7, tz + 2, 'snow', { col: false }); for (const [a, b] of [[-1, -1], [1, 1]]) B.box(tx + a * 1.7 - 0.06, 6.2, tz + b * 1.7 - 0.06, tx + a * 1.7 + 0.06, 8.4, tz + b * 1.7 + 0.06, 'iron', { col: false }); } }
    for (let i = 0; i < 5; i++) { const x = Bs.x0 + 18 + i * 26, z = Bs.z0 + 14; B.box(x - 4, 0, z - 3, x + 4, 0.2, z + 3, 'wood'); if (vis) { B.geo(() => new THREE.CylinderGeometry(3, 3, 8, 3, 1, false, 0, PI), T(x, 0.2, z, PI / 2, 1, 1, 1, 0, PI / 2), 'clothGreen'); B.geo(() => new THREE.CylinderGeometry(3.05, 3.05, 7.6, 3, 1, false, PI / 3, PI / 3), T(x, 0.25, z, PI / 2, 1, 1, 1, 0, PI / 2), 'snow'); } B.col(x - 3.2, 0, z - 2.6, x + 3.2, 2.4, z + 2.6, MAT.cloth); }
    for (let i = 0; i < 4; i++) { const x = Bs.x0 + 30 + i * 30, z = Bs.z1 - 14; B.box(x - 1.2, 0, z - 3, x + 1.2, 2.6, z + 3, pick(['woodGreen', 'rust', 'iron'])); if (vis) B.box(x - 1.25, 2.6, z - 3.05, x + 1.25, 2.85, z + 3.05, 'snow', { col: false }); }
    sign('RESTRICTED — NO ENTRY', Bs.c[0], 2.2, Bs.z1 - 1.9, 0, 4, { bg: '#c8b020', fg: '#1a1a1a', nopoi: true });
    // عشّ القنّاص: برج حجري على حافّة الوادي الشمالية (غرب)
    // عشّ القنّاص: نصف دائرة أكياس رمل مفتوحة من الخلف، وسقيفة خشب مغطّاة ثلجاً، يطلّ على الوادي والجسر الحجري
    { const [sx, sz] = N.sniperNest; bag(sx - 3, sz + 1.6, sx + 3, sz + 2.4); bag(sx - 3, sz - 1.6, sx - 2.2, sz + 1.6); bag(sx + 2.2, sz - 1.6, sx + 3, sz + 1.6);
      for (const [a, b] of [[-2.6, -1.8], [2.6, -1.8], [-2.6, 2.0], [2.6, 2.0]]) B.box(sx + a - 0.08, 0, sz + b - 0.08, sx + a + 0.08, 2.4, sz + b + 0.08, 'wood');
      if (vis) { B.box(sx - 3, 2.4, sz - 2.2, sx + 3, 2.5, sz + 2.6, 'wood', { col: false }); B.box(sx - 3.1, 2.5, sz - 2.3, sx + 3.1, 2.75, sz + 2.7, 'snow', { col: false }); B.box(sx - 1, 1.1, sz + 2.0, sx + 1, 1.3, sz + 2.45, 'clothGreen', { col: false }); } }
  }
  // ================= القسم 13 (ب): مهابط الهليكوبتر، المستشفى الميداني، ورشة سلوان، المخفر الغربي، تلّ الصمود، خزّانات الوقود =================
  const pad = (x, z) => { floor(x - 6, z - 6, x + 6, z + 6, 'concrete', 0.022); if (vis) { vbox(x - 4.6, 0.03, z - 4.6, x + 4.6, 0.034, z - 4.2, 'paintWhite', { faces: 'py', ao: null }); vbox(x - 4.6, 0.03, z + 4.2, x + 4.6, 0.034, z + 4.6, 'paintWhite', { faces: 'py', ao: null }); vbox(x - 4.6, 0.03, z - 4.6, x - 4.2, 0.034, z + 4.6, 'paintWhite', { faces: 'py', ao: null }); vbox(x + 4.2, 0.03, z - 4.6, x + 4.6, 0.034, z + 4.6, 'paintWhite', { faces: 'py', ao: null });
    vbox(x - 1.6, 0.035, z - 2.2, x - 1.0, 0.04, z + 2.2, 'paintWhite', { faces: 'py', ao: null }); vbox(x + 1.0, 0.035, z - 2.2, x + 1.6, 0.04, z + 2.2, 'paintWhite', { faces: 'py', ao: null }); vbox(x - 1.0, 0.035, z - 0.3, x + 1.0, 0.04, z + 0.3, 'paintWhite', { faces: 'py', ao: null });
    for (const [a, b] of [[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5]]) B.glow(x + a, 0.25, z + b, 0.2, 0x40ff60, 1); } };
  pad(N.heliPad[0], N.heliPad[1]); pad(SOUTH_AIR.heliPad[0], SOUTH_AIR.heliPad[1]);
  if (vis) { sign('مهبط الهليكوبتر', N.heliPad[0], 2.2, N.heliPad[1] - 6.5, 0, 3, { bg: '#1d4a2a', fg: '#ffffff', nopoi: true }); B.box(N.heliPad[0] - 0.08, 0, N.heliPad[1] - 6.6, N.heliPad[0] + 0.08, 1.7, N.heliPad[1] - 6.4, 'iron', { col: false }); }
  // خزّانات وقود المطار
  { const [fx, fz] = N.fuel; for (const k of [0, 1]) { B.col(fx - 2.4 + k * 5, 0, fz - 1.6, fx + 0.6 + k * 5, 3.2, fz + 1.6, MAT.metal); if (vis) { B.geo(() => new THREE.CylinderGeometry(1.5, 1.5, 3, 16), T(fx - 0.9 + k * 5, 1.7, fz, 0, 1, 1, 1, 0, PI / 2), 'paintWhite'); B.box(fx - 2.4 + k * 5, 0, fz - 0.9, fx + 0.6 + k * 5, 0.25, fz + 0.9, 'iron', { col: false }); B.box(fx - 2.4 + k * 5, 3.15, fz - 0.6, fx + 0.6 + k * 5, 3.3, fz + 0.6, 'snow', { col: false }); } }
    sign('خزّانات وقود المطار', fx + 1.6, 3.6, fz + 1.75, 0, 3.2, { bg: '#b01818', fg: '#ffffff', nopoi: true }); }
  // المستشفى الميداني: ثلاث خيم بهلال أحمر، أسرّة، صناديق دواء، ومولّدة
  { const H = N.hospital; floor(H.x0, H.z0, H.x1, H.z1, 'snowDirty', 0.012);
    for (let i = 0; i < 3; i++) { const z = H.z0 + 5 + i * 10, x0 = H.x0 + 3, x1 = H.x1 - 3; B.box(x0, 0, z - 3.2, x0 + 0.3, 2.6, z + 3.2, 'clothCream'); B.box(x1 - 0.3, 0, z - 3.2, x1, 2.6, z + 3.2, 'clothCream'); B.box(x0, 0, z - 3.2, x1, 2.6, z - 2.9, 'clothCream');
      if (vis) { B.geo(() => new THREE.CylinderGeometry(3.4, 3.4, x1 - x0, 3, 1, true, -PI / 3, PI * 2 / 3), T((x0 + x1) / 2, 1.3, z, 0, 1, 1, 1, 0, PI / 2), 'clothCream'); B.box(x0, 2.6, z - 3.25, x1, 2.75, z + 3.25, 'snow', { col: false }); for (let b = 0; b < 3; b++) { const bx = x0 + 2 + b * ((x1 - x0 - 4) / 2); B.box(bx - 0.45, 0, z - 2.4, bx + 0.45, 0.55, z - 0.4, 'paintWhite', { col: false }); B.box(bx - 0.45, 0.55, z - 2.4, bx + 0.45, 0.65, z - 1.9, 'clothCream', { col: false }); } }
      sign('☾', (x0 + x1) / 2, 2.2, z + 3.25, 0, 1, { bg: '#ffffff', fg: '#c01818', nopoi: true }); }
    B.box(H.x1 - 2.6, 0, H.z1 - 2.6, H.x1 - 0.6, 1.3, H.z1 - 0.8, 'iron');
    sign('المستشفى الميداني', H.c[0], 3.2, H.z1 + 0.2, 0, 4.4, { bg: '#ffffff', fg: '#c01818', nopoi: true }); }
  // ورشة «سلوان للمقاولات»: كتل تي وول، رافعة، خلّاطة، وكرفان المكتب
  { const S0 = N.site; floor(S0.x0, S0.z0, S0.x1, S0.z1, 'snowDirty', 0.013);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { const x = S0.x0 + 6 + k * 3.2, z = S0.z0 + 8 + r * 7; B.box(x - 1.4, 0, z - 0.4, x + 1.4, 3.6, z + 0.4, 'concrete'); if (vis) { B.box(x - 1.45, 3.6, z - 0.45, x + 1.45, 3.75, z + 0.45, 'snow', { col: false }); B.box(x - 1.4, 0, z - 1.1, x + 1.4, 0.5, z + 1.1, 'concrete', { col: false }); } }
    for (let x = S0.x0; x < S0.x1; x += 3) { if (Math.abs(x + 1.5 - S0.gate[0]) < 5) continue; fence(x, 0, S0.z1 - 0.1, x + 2.9, 2.2, S0.z1); }
    const [ox, oz] = S0.office; B.box(ox - 5, 0, oz - 1.4, ox + 5, 2.8, oz - 1.2, 'woodBlue'); B.box(ox - 5, 0, oz + 1.2, ox + 5, 2.8, oz + 1.4, 'woodBlue'); B.box(ox + 4.8, 0, oz - 1.4, ox + 5, 2.8, oz + 1.4, 'woodBlue'); B.box(ox - 5, 0, oz - 1.4, ox - 4.8, 2.8, oz - 0.2, 'woodBlue');
    if (vis) { B.box(ox - 5.1, 2.8, oz - 1.5, ox + 5.1, 3.0, oz + 1.5, 'iron', { col: false }); B.box(ox - 5.2, 3.0, oz - 1.6, ox + 5.2, 3.2, oz + 1.6, 'snow', { col: false }); B.box(ox + 1, 0, oz - 0.9, ox + 3, 0.8, oz + 0.2, 'woodDark', { col: false }); B.box(ox + 1.4, 0.8, oz - 0.6, ox + 1.8, 0.85, oz - 0.2, 'paintWhite', { col: false }); }
    B.col(ox + 1, 0, oz - 0.9, ox + 3, 0.8, oz + 0.2, MAT.wood);
    { const cx = S0.x1 - 10, cz = S0.z0 + 10; B.box(cx - 0.6, 0, cz - 0.6, cx + 0.6, 22, cz + 0.6, 'paintOrange'); if (vis) { B.box(cx - 3, 22, cz - 0.5, cx + 18, 23, cz + 0.5, 'paintOrange', { col: false }); B.box(cx - 5, 21.5, cz - 1, cx - 2, 23, cz + 1, 'concrete', { col: false }); B.box(cx + 11.9, 12, cz - 0.03, cx + 12.1, 22, cz + 0.03, 'iron', { col: false }); B.box(cx + 10.6, 11, cz - 1.3, cx + 13.4, 12, cz + 1.3, 'concrete', { col: false }); B.box(cx - 1, 20, cz - 1, cx + 1, 21.5, cz + 1, 'glassDark', { col: false }); } }
    sign('شركة سلوان للمقاولات', S0.gate[0], 2.8, S0.z1 + 0.15, 0, 5, { bg: '#c8b020', fg: '#1a1a1a', nopoi: true });
    floor(S0.gate[0] - 4, S0.z1, S0.gate[0] + 4, N.supply[0][1] - 5, 'snowDirty', 0.013); }
  // المخفر الغربي: أكياس رمل، خيمتان، نار تدفئة، برج صغير
  { const O = N.outpost; floor(O.x0, O.z0, O.x1, O.z1, 'snowDirty', 0.014); floor(O.c[0] - 3, O.z1, O.c[0] + 3, N.supply[0][1] - 5, 'snowDirty', 0.013);
    const bagO = (x0, z0, x1, z1) => { B.box(x0, 0, z0, x1, 1.1, z1, 'sack'); if (vis) B.box(x0, 1.1, z0, x1, 1.25, z1, 'snow', { col: false }); };
    bagO(O.x0, O.z1 - 1, O.c[0] - 4, O.z1); bagO(O.c[0] + 4, O.z1 - 1, O.x1, O.z1); bagO(O.x0, O.z0, O.x0 + 1, O.z1); bagO(O.x1 - 1, O.z0, O.x1, O.z1); bagO(O.x0, O.z0, O.x1, O.z0 + 1);
    for (const tx of [O.x0 + 12, O.x1 - 12]) { B.col(tx - 3, 0, O.z0 + 4, tx + 3, 2.2, O.z0 + 10, MAT.cloth); if (vis) { B.geo(() => new THREE.CylinderGeometry(3, 3, 6, 3, 1, false, 0, PI), T(tx, 0.2, O.z0 + 7, PI / 2, 1, 1, 1, 0, PI / 2), 'clothGreen'); B.geo(() => new THREE.CylinderGeometry(3.05, 3.05, 5.8, 3, 1, false, PI / 3, PI / 3), T(tx, 0.25, O.z0 + 7, PI / 2, 1, 1, 1, 0, PI / 2), 'snow'); } }
    if (vis) { for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; B.box(O.c[0] + Math.cos(a) * 0.7 - 0.1, 0, O.c[1] + Math.sin(a) * 0.7 - 0.1, O.c[0] + Math.cos(a) * 0.7 + 0.1, 0.25, O.c[1] + Math.sin(a) * 0.7 + 0.1, 'rockDark', { col: false }); } B.light(O.c[0], 1, O.c[1], 0xff8a3a, 1.6, 9, 1); B.glow(O.c[0], 0.5, O.c[1], 0.7, 0xff8a3a, 1); }
    sign('NO ENTRY', O.c[0], 1.9, O.z1 + 0.05, 0, 2, { bg: '#c8b020', fg: '#1a1a1a', nopoi: true }); }
  // كومة حطب أبي مازن (غرب المدينة)
  { const wx = -246, wz = -1427; B.box(wx - 2, 0, wz - 1.6, wx + 2, 1.3, wz + 1.6, 'woodDark'); if (vis) { for (let k = 0; k < 9; k++) B.geo(() => new THREE.CylinderGeometry(0.2, 0.2, 3.4, 7), T(wx - 1.4 + (k % 3) * 1.4, 1.5 + Math.floor(k / 3) * 0.38, wz - 0.8 + Math.floor(k / 3) * 0.5, 0, 1, 1, 1, PI / 2), 'wood'); B.box(wx - 2.1, 2.4, wz - 1.7, wx + 2.1, 2.55, wz + 1.7, 'snow', { col: false }); } }
  // تلّ الصمود: موقع دفاعي بخنادق أكياس رمل وثلج متراكم حوله
  { const [hx, hz] = N.hill; floor(hx - 22, hz - 16, hx + 22, hz + 16, 'snowDirty', 0.012);
    for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2, r = 12; if (k === 7) continue; const x = hx + Math.cos(a) * r, z = hz + Math.sin(a) * r; B.box(x - 1.7, 0, z - 0.5, x + 1.7, 1.0, z + 0.5, 'sack'); if (vis) B.box(x - 1.7, 1.0, z - 0.5, x + 1.7, 1.15, z + 0.5, 'snow', { col: false }); }
    if (vis) for (let k = 0; k < 14; k++) { const a = k / 14 * PI * 2 + 0.2, r = 19 + Rv() * 3; B.geo(() => new THREE.SphereGeometry(2.4 + Rv() * 1.6, 8, 6, 0, PI * 2, 0, PI / 2), T(hx + Math.cos(a) * r, 0, hz + Math.sin(a) * r, Rv() * 3, 1.3, 0.55, 1), 'snow'); }
    sign('تلّ الصمود', hx, 1.8, hz + 12.6, 0, 2.6, { bg: '#1d3a5a', fg: '#ffffff', nopoi: true }); }

  // ================= القسم 14 (أ): مواقع الحلقة ب =================
  // مدرسة الشمال الابتدائية: بناية بطابقين حول ساحة، سور وبوّابة، ولافتة
  { const S0 = N.school; floor(S0.x0 - 1, S0.z0 - 1, S0.x1 + 1, S0.z1 + 1, 'concrete', 0.012);
    B.box(S0.x0, 0, S0.z0, S0.x1, 7, S0.z0 + 8, 'plasterOchre'); B.box(S0.x0, 0, S0.z0 + 8, S0.x0 + 7, 7, S0.z1 - 8, 'plasterOchre'); B.box(S0.x1 - 7, 0, S0.z0 + 8, S0.x1, 7, S0.z1 - 8, 'plasterOchre');
    for (const [a0, a1] of [[S0.x0, S0.c[0] - 3], [S0.c[0] + 3, S0.x1]]) B.box(a0, 0, S0.z1 - 0.4, a1, 2.2, S0.z1, 'brickPale');
    if (vis) { B.box(S0.x0 - 0.2, 7, S0.z0 - 0.2, S0.x1 + 0.2, 7.3, S0.z0 + 8.2, 'snow', { col: false }); for (const [a0, a1] of [[S0.x0 - 0.2, S0.x0 + 7.2], [S0.x1 - 7.2, S0.x1 + 0.2]]) B.box(a0, 7, S0.z0 + 8, a1, 7.3, S0.z1 - 8, 'snow', { col: false });
      for (let f = 0; f < 2; f++) for (let x = S0.x0 + 1.5; x < S0.x1 - 2; x += 3) vbox(x, 1.2 + f * 3.4, S0.z0 + 8, x + 1.5, 2.6 + f * 3.4, S0.z0 + 8.06, Rv() < 0.3 ? 'glow' : 'glassDark');
      B.box(S0.c[0] - 0.06, 0, S0.z0 + 14, S0.c[0] + 0.06, 6, S0.z0 + 14.12, 'iron', { col: false }); B.box(S0.c[0] + 0.06, 4.6, S0.z0 + 14, S0.c[0] + 1.6, 5.8, S0.z0 + 14.05, 'woodGreen', { col: false }); }
    sign('مدرسة الشمال الابتدائية', S0.c[0], 3, S0.z1 + 0.1, 0, 5, { bg: '#1d4a2a', fg: '#ffffff', nopoi: true }); }
  // مخزن قديم (راديو الخائن) — كوخ بباب
  { const S0 = N.shed; B.box(S0.x0, 0, S0.z0, S0.x1, 3, S0.z0 + 0.3, 'brickPale'); B.box(S0.x0, 0, S0.z0, S0.x0 + 0.3, 3, S0.z1, 'brickPale'); B.box(S0.x1 - 0.3, 0, S0.z0, S0.x1, 3, S0.z1, 'brickPale'); B.box(S0.x0, 0, S0.z1 - 0.3, S0.c[0] - 0.8, 3, S0.z1, 'brickPale'); B.box(S0.c[0] + 0.8, 0, S0.z1 - 0.3, S0.x1, 3, S0.z1, 'brickPale');
    if (vis) { B.box(S0.x0 - 0.3, 3, S0.z0 - 0.3, S0.x1 + 0.3, 3.25, S0.z1 + 0.3, 'iron', { col: false }); B.box(S0.x0 - 0.4, 3.25, S0.z0 - 0.4, S0.x1 + 0.4, 3.45, S0.z1 + 0.4, 'snow', { col: false }); B.box(S0.c[0] - 0.1, 3.4, S0.c[1] - 0.1, S0.c[0] + 0.1, 6.5, S0.c[1] + 0.1, 'iron', { col: false }); }
    B.box(S0.x0 + 1, 0, S0.z0 + 1, S0.x0 + 3, 0.8, S0.z0 + 2.2, 'woodDark'); }
  // مستودع وقود الغزاة: ثلاثة خزّانات كبيرة وسواتر وسياج
  { const S0 = N.depot; floor(S0.x0, S0.z0, S0.x1, S0.z1, 'snowDirty', 0.013); floor(S0.c[0] - 4, S0.z1, S0.c[0] + 4, N.supply[0][1] - 5, 'snowDirty', 0.013);
    for (const [tx, tz] of S0.tanks) { B.col(tx - 4.2, 0, tz - 4.2, tx + 4.2, 6, tz + 4.2, MAT.metal); if (vis) { B.geo(() => new THREE.CylinderGeometry(4.2, 4.2, 6, 20), T(tx, 3, tz), 'paintWhite'); B.geo(() => new THREE.CylinderGeometry(4.3, 4.3, 0.3, 20), T(tx, 6.1, tz), 'snow'); B.box(tx - 0.3, 0, tz + 4.1, tx + 0.3, 6, tz + 4.4, 'iron', { col: false }); } }
    for (let x = S0.x0; x < S0.x1; x += 3) { if (Math.abs(x + 1.5 - S0.c[0]) < 5) continue; fence(x, 0, S0.z1 - 0.1, x + 2.9, 2.4, S0.z1); }
    fence(S0.x0, 0, S0.z0, S0.x0 + 0.1, 2.4, S0.z1); fence(S0.x1 - 0.1, 0, S0.z0, S0.x1, 2.4, S0.z1);
    for (let k = 0; k < 4; k++) { const x = S0.x0 + 8 + k * 16; B.box(x - 1.2, 0, S0.z1 - 9, x + 1.2, 1.3, S0.z1 - 7.6, 'sack'); if (vis) B.box(x - 1.2, 1.3, S0.z1 - 9, x + 1.2, 1.45, S0.z1 - 7.6, 'snow', { col: false }); }
    sign('FUEL DEPOT — NO SMOKING', S0.c[0], 2.6, S0.z1 + 0.05, 0, 4, { bg: '#c8b020', fg: '#1a1a1a', nopoi: true }); }
  // معسكر الأسرى: سياج عالٍ، ثلاثة أقفاص، برجا حراسة، كوخ الحرّاس
  { const S0 = N.prison; floor(S0.x0, S0.z0, S0.x1, S0.z1, 'snowDirty', 0.013); floor(S0.gate[0] - 3, S0.z1, S0.gate[0] + 3, N.supply[0][1] - 5, 'snowDirty', 0.013);
    for (let x = S0.x0; x < S0.x1; x += 3) { if (Math.abs(x + 1.5 - S0.gate[0]) < 4) continue; fence(x, 0, S0.z1 - 0.12, x + 2.95, 3.2, S0.z1); }
    fence(S0.x0, 0, S0.z0, S0.x0 + 0.12, 3.2, S0.z1); fence(S0.x1 - 0.12, 0, S0.z0, S0.x1, 3.2, S0.z1); fence(S0.x0, 0, S0.z0, S0.x1, 3.2, S0.z0 + 0.12);
    if (vis) for (let x = S0.x0; x < S0.x1; x += 2) B.box(x, 3.2, S0.z1 - 0.15, x + 1.6, 3.5, S0.z1 + 0.05, 'rust', { col: false });
    for (const [cx, cz] of S0.cages) { B.box(cx - 4, 0, cz - 3, cx + 4, 2.8, cz - 2.85, 'iron'); B.box(cx - 4, 0, cz - 3, cx - 3.85, 2.8, cz + 3, 'iron'); B.box(cx + 3.85, 0, cz - 3, cx + 4, 2.8, cz + 3, 'iron');
      for (const [a0, a1] of [[cx - 4, cx - 1], [cx + 1, cx + 4]]) B.box(a0, 0, cz + 2.85, a1, 2.8, cz + 3, 'iron');
      if (vis) { for (let x = cx - 3.6; x < cx + 3.8; x += 0.5) B.box(x - 0.03, 0, cz + 2.86, x + 0.03, 2.8, cz + 2.94, 'iron', { col: false }); B.box(cx - 4.1, 2.8, cz - 3.1, cx + 4.1, 2.95, cz + 3.1, 'rust', { col: false }); B.box(cx - 4.1, 2.95, cz - 3.1, cx + 4.1, 3.1, cz + 3.1, 'snow', { col: false }); } }
    for (const tx of [S0.x0 + 4, S0.x1 - 4]) { const tz = S0.z1 - 5; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(tx + a * 1.2 - 0.1, 0, tz + b * 1.2 - 0.1, tx + a * 1.2 + 0.1, 5.5, tz + b * 1.2 + 0.1, 'wood'); B.box(tx - 1.6, 5.5, tz - 1.6, tx + 1.6, 5.7, tz + 1.6, 'wood'); if (vis) B.box(tx - 1.8, 7.4, tz - 1.8, tx + 1.8, 7.7, tz + 1.8, 'snow', { col: false }); }
    B.box(S0.x1 - 18, 0, S0.z0 + 4, S0.x1 - 8, 3, S0.z0 + 11, 'woodDark'); if (vis) B.box(S0.x1 - 18.2, 3, S0.z0 + 3.8, S0.x1 - 7.8, 3.3, S0.z0 + 11.2, 'snow', { col: false });
    sign('PRISONER HOLDING', S0.gate[0], 3.6, S0.z1 + 0.05, 0, 3.5, { bg: '#c8b020', fg: '#1a1a1a', nopoi: true }); }
  // محطّة التشويش: برج هوائيّات عالٍ ومولّدة وكابينة تحكّم
  { const S0 = N.jammer; floor(S0.x0, S0.z0, S0.x1, S0.z1, 'snowDirty', 0.013); floor(S0.c[0] - 3, S0.z1, S0.c[0] + 3, N.supply[0][1] - 5, 'snowDirty', 0.013);
    const [jx, jz] = S0.c; for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) B.box(jx + a - 0.1, 0, jz + b - 0.1, jx + a + 0.1, 18, jz + b + 0.1, 'iron');
    if (vis) { for (let y = 2; y < 18; y += 2.5) { B.box(jx - 1.3, y, jz - 1.3, jx + 1.3, y + 0.08, jz - 1.2, 'iron', { col: false }); B.box(jx - 1.3, y, jz + 1.2, jx + 1.3, y + 0.08, jz + 1.3, 'iron', { col: false }); } B.box(jx - 0.05, 18, jz - 0.05, jx + 0.05, 23, jz + 0.05, 'iron', { col: false }); for (const yy of [19, 20.5, 22]) B.box(jx - 1.4, yy, jz - 0.04, jx + 1.4, yy + 0.06, jz + 0.04, 'iron', { col: false }); B.glow(jx, 23.2, jz, 0.35, 0xff2020, 1); }
    B.box(jx + 5, 0, jz - 2, jx + 11, 2.8, jz + 2, 'paintWhite'); B.box(jx - 10, 0, jz - 1.5, jx - 6, 1.8, jz + 1.5, 'iron');
    if (vis) { B.box(jx + 4.9, 2.8, jz - 2.1, jx + 11.1, 3, jz + 2.1, 'snow', { col: false }); B.box(jx - 10.1, 1.8, jz - 1.6, jx - 5.9, 1.95, jz + 1.6, 'snow', { col: false }); }
    for (let x = S0.x0; x < S0.x1; x += 3) { if (Math.abs(x + 1.5 - S0.c[0]) < 4) continue; fence(x, 0, S0.z1 - 0.1, x + 2.9, 2.2, S0.z1); }
    sign('SIGNAL STATION', S0.c[0], 2.6, S0.z1 + 0.05, 0, 3, { bg: '#c8b020', fg: '#1a1a1a', nopoi: true }); }

  // ================= القسم 14 (ب): «تلّ الحسم» — المنطقة وراء معسكر الغزاة =================
  { const L = C.line, gapAt = x => L.gaps.some(g => Math.abs(x - g) < 4.5);
    const bag = (x0, z0, x1, z1, h) => { B.box(x0, 0, z0, x1, h, z1, 'sack'); if (vis) B.box(x0, h, z0, x1, h + 0.14, z1, 'snow', { col: false }); };
    // طريق الحسم (شمالاً من طريق الإمداد إلى القلعة) وطريق القافلة الأخيرة (شرق-غرب)
    floor(RD - 6, Z0 + 4, RD + 6, N.supply[0][1] - 5, 'snowDirty', 0.016); floor(X0 + 4, C.croad - 5, X1 - 4, C.croad + 5, 'snowDirty', 0.017);
    if (vis) for (let z = Z0 + 8; z < N.supply[0][1] - 8; z += 9) if (z > GU.z1 + 2 || z < GU.z0 - 2) vbox(RD - 0.1, 0.018, z, RD + 0.1, 0.022, z + 4, 'paintWhite', { faces: 'py', ao: null });
    // خطّ الخندق: جداران من أكياس الرمل والممرّ بينهما، وفتحات عند الطرق، ومخابئ خرسانية شماله
    for (let x = X0; x < X1; x += 4) { const cx = x + 2; if (gapAt(cx)) continue; bag(x, L.z1 - 1, x + 4.02, L.z1, 1.25); bag(x, L.z0, x + 4.02, L.z0 + 1, 1.5); }
    if (vis) for (let x = X0 + 2; x < X1 - 2; x += 6) if (!gapAt(x)) { B.box(x, 1.25, L.z1 - 0.6, x + 0.08, 2.2, L.z1 - 0.5, 'wood', { col: false }); B.box(x - 2.9, 1.95, L.z1 - 0.58, x + 3.0, 2.0, L.z1 - 0.52, 'rust', { col: false }); }
    for (const bx0 of L.bunkers) { const z0 = L.z0 - 9, z1 = L.z0 - 1; B.box(bx0 - 5, 0, z0, bx0 + 5, 2.4, z1, 'concrete'); if (vis) { B.box(bx0 - 5.3, 2.4, z0 - 0.3, bx0 + 5.3, 2.9, z1 + 0.3, 'snow', { col: false }); vbox(bx0 - 3, 1.3, z1, bx0 + 3, 1.6, z1 + 0.02, 'dark'); } }
    // بوّابة الخطّ (بوّابة فراس) عند طريق الحسم: كشك حارس وعمود حاجز
    { const gx = RD, gz = L.z1 + 3; B.box(gx + 7, 0, gz - 1.5, gx + 10, 2.6, gz + 1.5, 'woodDark'); if (vis) { B.box(gx + 6.8, 2.6, gz - 1.7, gx + 10.2, 2.9, gz + 1.7, 'snow', { col: false }); vbox(gx + 7, 1.2, gz + 1.5, gx + 10, 2.0, gz + 1.52, 'glassDark'); B.box(gx + 6.3, 0, gz - 0.15, gx + 6.7, 1.1, gz + 0.15, 'iron', { col: false }); } sign('BORDER GATE 7', gx + 8.5, 3.3, gz + 1.55, 0, 2.4, { bg: '#c8b020', fg: '#1a1a1a', nopoi: true }); }
    sign('خطّ الحسم', RD - 8, 2.2, L.z1 + 0.05, 0, 2.6, { bg: '#1d3a5a', fg: '#ffffff', nopoi: true }); }
  // برج المراقبة الكبير (يُرسم بالتشغيل حتّى يسقط) — هنا قاعدته الخرسانية وأكياس الرمل حوله
  { const [tx, tz] = C.tower; floor(tx - 14, tz - 14, tx + 14, tz + 14, 'snowDirty', 0.013);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.col(tx + a * 2.2 - 0.35, 0, tz + b * 2.2 - 0.35, tx + a * 2.2 + 0.35, 1.0, tz + b * 2.2 + 0.35, MAT.stone);
    for (let k = 0; k < 8; k++) { if (k === 2) continue; const a = k / 8 * PI * 2, x = tx + Math.cos(a) * 9, z = tz + Math.sin(a) * 9; B.box(x - 1.4, 0, z - 0.5, x + 1.4, 1.0, z + 0.5, 'sack'); if (vis) B.box(x - 1.4, 1.0, z - 0.5, x + 1.4, 1.12, z + 0.5, 'snow', { col: false }); }
    B.box(tx + 5, 0, tz - 9, tx + 9, 2.4, tz - 5, 'woodDark'); if (vis) B.box(tx + 4.8, 2.4, tz - 9.2, tx + 9.2, 2.65, tz - 4.8, 'snow', { col: false }); }
  // بطّارية المدفعية: منصّات بأكياس رمل (المدافع نفسها تُرسم بالتشغيل) وصناديق قذائف
  { const S0 = C.guns; floor(S0.c[0] - 34, S0.c[1] - 16, S0.c[0] + 34, S0.c[1] + 12, 'snowDirty', 0.013);
    for (const [gx, gz] of S0.list) { B.col(gx - 1.5, 0, gz - 2.6, gx + 1.5, 1.6, gz + 2.6, MAT.metal);
      for (let k = 0; k < 7; k++) { const a = PI * 0.2 + k / 6 * PI * 1.6 + PI / 2, x = gx + Math.cos(a) * 4.6, z = gz - Math.sin(a) * 4.6; B.box(x - 0.9, 0, z - 0.45, x + 0.9, 0.9, z + 0.45, 'sack'); } }
    for (let k = 0; k < 3; k++) B.box(S0.c[0] - 30 + k * 2.2, 0, S0.c[1] - 12, S0.c[0] - 28.4 + k * 2.2, 0.9, S0.c[1] - 10.6, 'ammo');
    sign('BATTERY 3', S0.c[0], 1.6, S0.c[1] + 10.5, 0, 2.2, { bg: '#c8b020', fg: '#1a1a1a', nopoi: true }); }
  // مستودع الذخيرة: سياج، ثلاثة ملاجئ ترابية مغطّاة بالثلج، بوّابة جنوبية
  { const S0 = C.ammo; floor(S0.x0, S0.z0, S0.x1, S0.z1, 'snowDirty', 0.013); floor(S0.c[0] - 4, S0.z1, S0.c[0] + 4, C.line.z0 - 10, 'snowDirty', 0.013);
    for (let x = S0.x0; x < S0.x1; x += 3) { if (Math.abs(x + 1.5 - S0.c[0]) < 5) continue; fence(x, 0, S0.z1 - 0.1, x + 2.95, 2.6, S0.z1); }
    fence(S0.x0, 0, S0.z0, S0.x0 + 0.1, 2.6, S0.z1); fence(S0.x1 - 0.1, 0, S0.z0, S0.x1, 2.6, S0.z1); fence(S0.x0, 0, S0.z0, S0.x1, 2.6, S0.z0 + 0.1);
    if (vis) for (let x = S0.x0; x < S0.x1; x += 2) B.box(x, 2.6, S0.z1 - 0.12, x + 1.6, 2.85, S0.z1 + 0.02, 'rust', { col: false });
    for (const [bx0, bz] of S0.bunkers) { B.box(bx0 - 6, 0, bz - 5, bx0 + 6, 3.2, bz + 3, 'concrete'); if (vis) { B.geo(() => new THREE.SphereGeometry(7, 14, 8, 0, PI * 2, 0, PI / 2), T(bx0, 0.2, bz - 1, 0, 1, 0.55, 0.72), 'snow'); vbox(bx0 - 1.6, 0, bz + 3, bx0 + 1.6, 2.4, bz + 3.04, 'rust'); } }
    sign('AMMUNITION — DANGER', S0.c[0], 2.8, S0.z1 + 0.05, 0, 3.6, { bg: '#c02020', fg: '#ffffff', nopoi: true }); }
  // مقرّ الاتصالات: مبنى بباب، صاري هوائيّات (يُرسم بالتشغيل حتى يسقط)، مولّدة، سياج
  { const S0 = C.comms; floor(S0.x0, S0.z0, S0.x1, S0.z1, 'concrete', 0.013);
    for (let x = S0.x0; x < S0.x1; x += 3) { if (Math.abs(x + 1.5 - S0.c[0]) < 4.5) continue; fence(x, 0, S0.z1 - 0.1, x + 2.95, 2.4, S0.z1); }
    fence(S0.x0, 0, S0.z0, S0.x0 + 0.1, 2.4, S0.z1); fence(S0.x1 - 0.1, 0, S0.z0, S0.x1, 2.4, S0.z1); fence(S0.x0, 0, S0.z0, S0.x1, 2.4, S0.z0 + 0.1);
    { const [hx, hz] = S0.hut, x0 = hx - 9, x1 = hx + 9, z0 = hz - 6, z1 = hz + 6, t = 0.3;
      B.box(x0, 0, z0, x1, 3.4, z0 + t, 'concrete'); B.box(x0, 0, z0, x0 + t, 3.4, z1, 'concrete'); B.box(x1 - t, 0, z0, x1, 3.4, z1, 'concrete'); B.box(x0, 0, z1 - t, hx - 1, 3.4, z1, 'concrete'); B.box(hx + 1, 0, z1 - t, x1, 3.4, z1, 'concrete'); B.box(hx - 1, 2.4, z1 - t, hx + 1, 3.4, z1, 'concrete');
      B.box(x0, 3.4, z0, x1, 3.6, z1, 'concrete'); if (vis) B.box(x0 - 0.2, 3.6, z0 - 0.2, x1 + 0.2, 3.85, z1 + 0.2, 'snow', { col: false });
      B.box(x0 + 1, 0, z0 + 1, x0 + 6, 0.85, z0 + 2.2, 'metal'); B.box(x1 - 6, 0, z0 + 1, x1 - 1, 0.85, z0 + 2.2, 'metal'); B.box(hx - 1.2, 0, z0 + 4.5, hx + 1.2, 0.8, z0 + 5.7, 'woodDark');
      if (vis) { for (const xx of [x0 + 3.5, x1 - 3.5]) vbox(xx - 1.5, 0.85, z0 + 1.2, xx + 1.5, 1.6, z0 + 1.6, 'dark'); B.light(hx, 3.0, hz, 0xd8e8ff, 1.2, 10, 0); } }
    { const [mx, mz] = S0.mast; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.col(mx + a * 1.1 - 0.15, 0, mz + b * 1.1 - 0.15, mx + a * 1.1 + 0.15, 1.0, mz + b * 1.1 + 0.15, MAT.metal); }
    B.box(S0.x1 - 9, 0, S0.z0 + 2, S0.x1 - 4, 1.8, S0.z0 + 5, 'iron'); if (vis) B.box(S0.x1 - 9.1, 1.8, S0.z0 + 1.9, S0.x1 - 3.9, 1.95, S0.z0 + 5.1, 'snow', { col: false });
    sign('SIGNALS HQ', S0.c[0], 2.6, S0.z1 + 0.05, 0, 2.6, { bg: '#c8b020', fg: '#1a1a1a', nopoi: true }); }
  // وادي الجليد: جدران مدرّجة، حاجز واطئ على الحافّة، درج للنزول بالطرفين، وجسر الحسم الثاني
  { const Y = GU.y;
    for (const [ze, s] of [[GU.z0, 1], [GU.z1, -1]]) {
      for (let x = X0; x < X1; x += 6) { const j = R() * 0.8, steps = 3;
        for (let k = 0; k < steps; k++) { const y0 = Y + (k / steps) * -Y, y1 = Y + ((k + 1) / steps) * -Y, inset = (steps - k) * 0.35 + j * (k % 2); const za = s > 0 ? ze : ze - inset - 0.6, zb = s > 0 ? ze + inset + 0.6 : ze; B.box(x, y0, Math.min(za, zb), x + 6.05, y1, Math.max(za, zb), k % 2 ? 'rockGrey' : 'rockDark'); } }
      for (let x = X0; x < X1; x += 4) { if (Math.abs(x + 2 - RD) < bw + 1.5) continue; if ((x < X0 + 14 || x > X1 - 16) && s < 0) continue; B.box(x, 0, ze - (s > 0 ? 0.9 : -0.3), x + 3.6, 0.7, ze - (s > 0 ? 0.3 : -0.9), 'rockGrey'); }
    }
    // درج للنزول: بالطرف الغربي والشرقي، ملاصق للجدار الجنوبي (ينزل نحو الوسط)
    for (const [xs, dir] of [[X0 + 2, 1], [X1 - 2, -1]]) for (let k = 0; k < 15; k++) { const xa = xs + dir * k * 1.6, xb = xa + dir * 1.6, top = -0.4 * (k + 1); if (top <= Y) break; B.box(Math.min(xa, xb), Y, GU.z1 - 4.2, Math.max(xa, xb), top, GU.z1 - 1.4, k % 2 ? 'rockGrey' : 'rockDark'); }
    // الجسر الثاني
    { const x0 = RD - bw, x1 = RD + bw, zA = GU.z0 - 3, zB = GU.z1 + 3; B.col(x0, -1.0, zA, x1, 0, zB, MAT.metal); B.col(x0 - 0.4, 0, zA, x0, 1.1, zB, MAT.metal); B.col(x1, 0, zA, x1 + 0.4, 1.1, zB, MAT.metal);
      if (vis) { B.box(x0, -1.0, zA, x1, 0.02, zB, 'concrete', { col: false }); for (const xx of [x0 - 0.2, x1 + 0.2]) { B.box(xx - 0.08, 0, zA, xx + 0.08, 1.1, zB, 'iron', { col: false }); for (let z = zA; z < zB; z += 2) B.box(xx - 0.05, 0, z, xx + 0.05, 1.1, z + 0.1, 'iron', { col: false }); }
        for (const z of [GU.z0 + 4, (GU.z0 + GU.z1) / 2, GU.z1 - 4]) for (const xx of [x0 + 1.2, x1 - 1.2]) B.box(xx - 0.5, Y, z - 0.5, xx + 0.5, -1.0, z + 0.5, 'concrete', { col: false }); }
      for (const z of [GU.z0 + 4, (GU.z0 + GU.z1) / 2, GU.z1 - 4]) for (const xx of [x0 + 1.2, x1 - 1.2]) B.col(xx - 0.5, Y, z - 0.5, xx + 0.5, -1.0, z + 0.5, MAT.stone);
      sign('جسر الحسم', RD - bw - 0.6, 1.6, zB + 0.2, 0, 2.4, { bg: '#1d3a5a', fg: '#ffffff', nopoi: true }); }
    for (let i = 0; i < 26; i++) { const x = X0 + 30 + R() * (X1 - X0 - 60), z = GU.z0 + 4 + R() * (GU.z1 - GU.z0 - 8), r = 0.6 + R() * 1.3; if (Math.abs(x - RD) < bw + 6) continue; B.col(x - r * 0.7, Y, z - r * 0.7, x + r * 0.7, Y + r * 1.1, z + r * 0.7, MAT.stone); if (vis) B.geo(() => new THREE.DodecahedronGeometry(r, 0), T(x, Y + r * 0.5, z, Rv() * 3, 1, 0.8, 1), 'rockDark'); }
    // عشّ الهاون في الطرف الشرقي من القاع
    { const [mx, mz] = GU.mortar; for (const [a, b] of [[-2.6, 0], [2.6, 0]]) B.box(mx + a - 0.5, Y, mz - 2, mx + a + 0.5, Y + 1.1, mz + 2, 'sack'); } }
  // الثلوج العالية: حقل ثلج مفتوح بكثبان (غطاء وحيد من الريح والرصاص)
  { const S0 = C.snow; for (const [dx, dz] of S0.drifts) { const w = 2.6 + R() * 1.6, d = 1.2 + R() * 0.8, h = 1.1 + R() * 0.5; B.col(dx - w, 0, dz - d, dx + w, h, dz + d, MAT.sand); if (vis) B.geo(() => new THREE.SphereGeometry(1, 12, 7, 0, PI * 2, 0, PI / 2), T(dx, 0, dz, 0, w * 1.25, h * 1.1, d * 1.5), 'snow'); }
    if (vis) for (let k = 0; k < 18; k++) { const x = S0.x0 + Rv() * (S0.x1 - S0.x0), z = S0.z0 + Rv() * (S0.z1 - S0.z0); B.geo(() => new THREE.SphereGeometry(1, 10, 6, 0, PI * 2, 0, PI / 2), T(x, 0, z, Rv() * 3, 2 + Rv() * 2, 0.35, 1.5 + Rv()), 'snow'); }
    { const [kx, kz] = [-170, -1868]; B.box(kx - 2.5, 0, kz - 1.5, kx + 2.5, 1.0, kz + 1.5, 'woodDark'); if (vis) B.box(kx - 2.6, 1.0, kz - 1.6, kx + 2.6, 1.15, kz + 1.6, 'snow', { col: false }); } }
  // المهبط: منصّتان بعلامة H، أضواء، خيمة صيانة، خزّان وقود
  { const S0 = C.pad; floor(S0.x0, S0.z0, S0.x1, S0.z1, 'asphalt', 0.015); floor(S0.c[0] - 5, S0.z1, S0.c[0] + 5, C.croad - 5, 'snowDirty', 0.016);
    for (const [px, pz] of S0.pads) { vbox(px - 9, 0.016, pz - 9, px + 9, 0.03, pz + 9, 'concrete', { faces: 'py', ao: null }); if (vis) { vbox(px - 3, 0.031, pz - 0.4, px + 3, 0.035, pz + 0.4, 'paintWhite', { faces: 'py', ao: null }); for (const s of [-1, 1]) vbox(px + s * 3 - 0.4, 0.031, pz - 3.5, px + s * 3 + 0.4, 0.035, pz + 3.5, 'paintWhite', { faces: 'py', ao: null }); for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2; B.glow(px + Math.cos(a) * 9, 0.2, pz + Math.sin(a) * 9, 0.18, 0xffc040, 1); } } }
    B.col(S0.x1 - 14, 0, S0.z0 + 3, S0.x1 - 4, 3.2, S0.z0 + 11, MAT.cloth); if (vis) { B.geo(() => new THREE.CylinderGeometry(4, 4, 10, 3, 1, false, 0, PI), T(S0.x1 - 9, 0.2, S0.z0 + 7, 0, 1.15, 1, 1, 0, PI / 2), 'clothGreen'); }
    B.col(S0.x0 + 4, 0, S0.z0 + 4, S0.x0 + 10, 3, S0.z0 + 8, MAT.metal); if (vis) { B.geo(() => new THREE.CylinderGeometry(1.8, 1.8, 6, 14), T(S0.x0 + 7, 1.8, S0.z0 + 6, 0, 1, 1, 1, 0, PI / 2), 'paintWhite'); }
    sign('LZ NORTH — RESTRICTED', S0.c[0], 2.2, S0.z1 + 0.05, 0, 3.6, { bg: '#c8b020', fg: '#1a1a1a', nopoi: true }); }
  // قلعة الحسم: سور من جدران T خرسانية، برجان، مقرّ القيادة، أعشاش رشّاشات، وسارية العلم
  { const F = C.fort; floor(F.x0, F.z0, F.x1, F.z1, 'snowDirty', 0.014);
    const tw = (x0, z0, x1, z1) => { B.box(x0, 0, z0, x1, 3.6, z1, 'concrete'); if (vis) B.box(x0, 3.6, z0, x1, 3.75, z1, 'snow', { col: false }); };
    for (let x = F.x0; x < F.x1; x += 2.5) { if (Math.abs(x + 1.25 - F.gate[0]) < 5) continue; tw(x, F.z1 - 0.7, Math.min(F.x1, x + 2.45), F.z1); }
    for (let x = F.x0; x < F.x1; x += 2.5) tw(x, F.z0, Math.min(F.x1, x + 2.45), F.z0 + 0.7);
    for (let z = F.z0; z < F.z1; z += 2.5) { tw(F.x0, z, F.x0 + 0.7, Math.min(F.z1, z + 2.45)); tw(F.x1 - 0.7, z, F.x1, Math.min(F.z1, z + 2.45)); }
    for (const tx of [F.x0 + 5, F.x1 - 5]) { const tz = F.z1 - 5; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(tx + a * 1.4 - 0.12, 0, tz + b * 1.4 - 0.12, tx + a * 1.4 + 0.12, 6, tz + b * 1.4 + 0.12, 'wood'); B.box(tx - 1.8, 6, tz - 1.8, tx + 1.8, 6.2, tz + 1.8, 'wood'); if (vis) { B.box(tx - 2, 8, tz - 2, tx + 2, 8.3, tz + 2, 'snow', { col: false }); B.box(tx - 1.8, 6.2, tz + 1.7, tx + 1.8, 7.2, tz + 1.8, 'sack', { col: false }); } }
    { const [hx, hz] = F.hq, x0 = hx - 10, x1 = hx + 10, z0 = hz - 6, z1 = hz + 6, t = 0.35;
      B.box(x0, 0, z0, x1, 4.2, z0 + t, 'concrete'); B.box(x0, 0, z0, x0 + t, 4.2, z1, 'concrete'); B.box(x1 - t, 0, z0, x1, 4.2, z1, 'concrete'); B.box(x0, 0, z1 - t, hx - 1.2, 4.2, z1, 'concrete'); B.box(hx + 1.2, 0, z1 - t, x1, 4.2, z1, 'concrete'); B.box(hx - 1.2, 2.6, z1 - t, hx + 1.2, 4.2, z1, 'concrete');
      B.box(x0, 4.2, z0, x1, 4.45, z1, 'concrete'); if (vis) { B.box(x0 - 0.2, 4.45, z0 - 0.2, x1 + 0.2, 4.7, z1 + 0.2, 'snow', { col: false }); for (const xx of [x0 + 3, x0 + 7, x1 - 7, x1 - 3]) vbox(xx - 0.8, 2.2, z1, xx + 0.8, 3.0, z1 + 0.03, 'glassDark'); B.light(hx, 3.6, hz, 0xffd8a0, 1.3, 12, 0); }
      B.box(hx - 3, 0, z0 + 1.2, hx + 3, 0.8, z0 + 3, 'woodDark'); B.box(x0 + 1, 0, z0 + 1, x0 + 2, 2, z1 - 1, 'metal'); }
    for (const [nx, nz] of [[F.x0 + 22, F.z1 - 12], [F.x1 - 22, F.z1 - 12], [F.c[0] - 30, F.c[1]], [F.c[0] + 34, F.c[1] - 2]]) { for (let k = 0; k < 5; k++) { const a = PI * 0.15 + k / 4 * PI * 0.7, x = nx + Math.cos(a) * 2.6, z = nz + Math.sin(a) * 2.6; B.box(x - 0.8, 0, z - 0.45, x + 0.8, 1.1, z + 0.45, 'sack'); } }
    for (const tx of [F.x0 + 12, F.x1 - 14]) { B.col(tx - 3, 0, F.z0 + 4, tx + 3, 2.2, F.z0 + 10, MAT.cloth); if (vis) { B.geo(() => new THREE.CylinderGeometry(3, 3, 6, 3, 1, false, 0, PI), T(tx, 0.2, F.z0 + 7, PI / 2, 1, 1, 1, 0, PI / 2), 'clothGreen'); B.geo(() => new THREE.CylinderGeometry(3.05, 3.05, 5.8, 3, 1, false, PI / 3, PI / 3), T(tx, 0.25, F.z0 + 7, PI / 2, 1, 1, 1, 0, PI / 2), 'snow'); } }
    { const [fx, fz] = F.flag; B.box(fx - 1.5, 0, fz - 1.5, fx + 1.5, 0.5, fz + 1.5, 'concrete'); B.col(fx - 0.12, 0.5, fz - 0.12, fx + 0.12, 12, fz + 0.12, MAT.metal); vbox(fx - 0.08, 0.5, fz - 0.08, fx + 0.08, 12.2, fz + 0.08, 'chrome'); }
    sign('COMMAND POST — HILL 9', F.gate[0] + 9, 2.8, F.z1 + 0.05, 0, 3.4, { bg: '#c8b020', fg: '#1a1a1a', nopoi: true }); }
  // مخزن حجي صبري (غرب المدينة): مستودع بباب منزلق وأكياس طحين مكدّسة
  { const S0 = C.sabri, t = 0.3; floor(S0.x0 - 1, S0.z0 - 1, S0.x1 + 1, S0.z1 + 3, 'concrete', 0.012);
    B.box(S0.x0, 0, S0.z0, S0.x1, 4.5, S0.z0 + t, 'brickPale'); B.box(S0.x0, 0, S0.z0, S0.x0 + t, 4.5, S0.z1, 'brickPale'); B.box(S0.x1 - t, 0, S0.z0, S0.x1, 4.5, S0.z1, 'brickPale');
    B.box(S0.x0, 0, S0.z1 - t, S0.c[0] - 2, 4.5, S0.z1, 'brickPale'); B.box(S0.c[0] + 2, 0, S0.z1 - t, S0.x1, 4.5, S0.z1, 'brickPale'); B.box(S0.c[0] - 2, 3.2, S0.z1 - t, S0.c[0] + 2, 4.5, S0.z1, 'brickPale');
    B.box(S0.x0, 4.5, S0.z0, S0.x1, 4.7, S0.z1, 'iron'); if (vis) B.box(S0.x0 - 0.3, 4.7, S0.z0 - 0.3, S0.x1 + 0.3, 4.95, S0.z1 + 0.3, 'snow', { col: false });
    for (const [x0, z0, x1, z1, h] of [[S0.x0 + 1, S0.z0 + 1, S0.x0 + 7, S0.z0 + 4, 1.8], [S0.x0 + 9, S0.z0 + 1, S0.x1 - 1, S0.z0 + 4, 2.2], [S0.x0 + 1, S0.z0 + 7, S0.x0 + 5, S0.z1 - 3, 1.4], [S0.x1 - 5, S0.z0 + 7, S0.x1 - 1, S0.z1 - 3, 1.6]]) { B.box(x0, 0, z0, x1, h, z1, 'sack'); if (vis) for (let y = 0.35; y < h; y += 0.36) vbox(x0 - 0.02, y, z0 - 0.02, x1 + 0.02, y + 0.03, z1 + 0.02, 'clothCream'); }
    if (vis) B.light(S0.c[0], 4, S0.c[1], 0xffd8a0, 0.9, 10, 0);
    sign('مخازن الحاجّ صبري', S0.c[0], 3.9, S0.z1 + 0.05, 0, 3.6, { bg: '#5a3a1a', fg: '#f4e4c0', nopoi: true }); }

  // ================= شبكة الملاحة: حتى يمشي أهل المدينة والحرّاس والجنود بالشوارع والمعسكر (بدونها يحسبون الطريق من بغداد!) =================
  { const nd = (x, z) => B.node(x, 0, z), S = 7;
    for (const z of N.ew) for (let x = cx0 + 2; x <= (z === N.ew[0] ? 500 : cx1); x += S) { nd(x, z - 3.2); nd(x, z + 3.2); }
    for (const x of N.ns) for (let z = cz0 - 18; z <= cz1; z += S) { nd(x - 3.2, z); nd(x + 3.2, z); }
    for (let x = N.bridge.x + 7; x < N.village.x0; x += S) nd(x, N.village.c[1]);
    for (let x = N.village.x0 + 3; x < N.village.x1; x += S) for (let z = N.village.z0 + 3; z < N.village.z1; z += S) nd(x, z);
    for (let x = 242; x < 410; x += S) for (let z = -1241; z < -1206; z += S) nd(x, z);
    for (let x = X0 + 6; x < X1 - 6; x += S) { nd(x, N.supply[0][1]); nd(x, G.z1 + 6); nd(x, G.z1 + 13); }
    for (let x = X0 + 6; x < 30; x += S) { nd(x, G.z0 - 5); nd(x, G.z0 - 11); }
    for (const bx of [N.bridge.x, N.oldBridge.x]) for (let z = G.z0 - 8; z <= G.z1 + 8; z += 6) nd(bx, z);
    const Bs = N.base; for (let x = Bs.x0 + 3; x < Bs.x1 - 2; x += S) for (let z = Bs.z0 + 3; z < Bs.z1 - 3; z += S) nd(x, z);
    for (let z = Bs.z1 - 2; z <= N.supply[0][1]; z += 3) nd(Bs.c[0], z); // البوّابة
    for (let x = N.ridge[0] - 14; x <= N.ridge[0] + 14; x += S) nd(x, N.ridge[1] + 4);
    for (let x = 86; x <= 122; x += S) for (let z = -1384; z <= -1324; z += S) nd(x, z);
    { const S0 = N.site; for (let x = S0.x0 + 2; x < S0.x1; x += S) for (let z = S0.z0 + 3; z < S0.z1; z += S) nd(x, z); for (let z = S0.z1; z <= N.supply[0][1]; z += 3) nd(S0.gate[0], z); }
    { const O = N.outpost; for (let x = O.x0 + 3; x < O.x1 - 2; x += S) for (let z = O.z0 + 3; z < O.z1 - 1; z += S) nd(x, z); for (let z = O.z1; z <= N.supply[0][1]; z += 3) nd(O.c[0], z); }
    for (const S0 of [N.school, N.depot, N.prison, N.jammer]) { for (let x = S0.x0 + 2; x < S0.x1 - 1; x += S) for (let z = S0.z0 + 2; z < S0.z1 - 1; z += S) nd(x, z); }
    for (const S0 of [N.depot, N.prison, N.jammer]) for (let z = S0.z1; z <= N.supply[0][1]; z += 3) nd(S0.gate ? S0.gate[0] : S0.c[0], z);
    for (let z = N.school.z1; z <= N.school.z1 + 6; z += 3) nd(N.school.c[0], z);
    for (let x = 88; x <= 118; x += S) for (let z = -1452; z <= -1396; z += S) nd(x, z);
    { const C2 = N.C, L = C2.line; for (let z = N.supply[0][1] - 4; z >= Z0 + 6; z -= 3) nd(C2.road, z);
      for (let x = X0 + 6; x < X1 - 6; x += S) { nd(x, (L.z0 + L.z1) / 2); nd(x, L.z1 + 4); nd(x, L.z0 - 12); nd(x, C2.croad); nd(x, C2.gully.z1 + 5); nd(x, C2.gully.z0 - 5); }
      for (const g of L.gaps) for (let z = L.z1 + 6; z >= L.z0 - 14; z -= 3) nd(g, z);
      for (let x = X0 + 12; x < X1 - 12; x += 6) for (const dz of [-4.5, -1.5, 1.5, 4.5]) B.node(x, C2.gully.y, (C2.gully.z0 + C2.gully.z1) / 2 + dz);
      for (let z = L.z0 - 24; z > C2.gully.z1 + 6; z -= 9) for (let x = X0 + 8; x < X1 - 6; x += 8) nd(x, z);
      for (let x = X0 + 6; x < X1 - 6; x += S) { nd(x, C2.croad + 5.5); nd(x, C2.croad - 5.5); }
      for (let x = C2.sabri.c[0] + 4; x < -204; x += 6) nd(x, C2.sabri.z1 + 4);
      for (const [x, z] of [[C2.comms.hut[0], C2.comms.hut[1] + 4], [C2.comms.hut[0], C2.comms.hut[1] + 8], [C2.fort.hq[0], C2.fort.hq[1] + 4], [C2.fort.hq[0], C2.fort.hq[1] + 9], [C2.fort.hq[0], C2.fort.hq[1] + 14]]) nd(x, z);
      for (const S0 of [C2.ammo, C2.comms, C2.pad, C2.fort, C2.snow]) for (let x = S0.x0 + 2; x < S0.x1 - 1; x += S) for (let z = S0.z0 + 2; z < S0.z1 - 1; z += S) nd(x, z);
      for (const S0 of [C2.ammo, C2.comms]) for (let z = S0.z1; z <= L.z0 - 12; z += 3) nd(S0.c[0], z);
      for (let z = C2.fort.z1; z <= C2.croad; z += 3) nd(C2.fort.gate[0], z); for (let z = C2.pad.z1; z <= C2.croad; z += 3) nd(C2.pad.c[0], z);
      for (const [cx, cz] of [C2.tower, C2.guns.c]) for (let x = cx - 28; x <= cx + 28; x += S) for (let z = cz - 14; z <= cz + 12; z += S) nd(x, z);
      { const S0 = C2.sabri; for (let x = S0.x0 + 2; x < S0.x1 - 1; x += 4) for (let z = S0.z0 + 5; z < S0.z1 - 1; z += 3) nd(x, z); for (let z = S0.z1; z <= S0.z1 + 6; z += 2) nd(S0.c[0], z); } }
    { const [hx, hz] = N.hill; for (let x = hx - 21; x <= hx + 21; x += S) for (let z = hz - 15; z <= hz + 15; z += S) nd(x, z); for (let z = hz + 15; z <= N.village.z0 + 4; z += 5) nd(hx - 12, z); }
  }
  // ================= المطار الصغير (جنوب — آخر الطريق السريع) =================
  { const A = SOUTH_AIR; floor(A.x0, A.z0, A.x1, A.z1, 'asphalt', 0.02);
    if (vis) { for (let x = A.x0 + 4; x < A.x1 - 4; x += 10) vbox(x, 0.025, -63.2, x + 5, 0.03, -62.8, 'paintWhite', { faces: 'py', ao: null }); for (let x = A.x0; x <= A.x1; x += 8) for (const z of [A.z0 + 0.3, A.z1 - 0.3]) B.glow(x, 0.22, z, 0.2, 0xffe08a, 1);
      sign('المطار الصغير — رحلات جبهة الشمال', 766, 3, -45.9, 0, 5, { bg: '#1d3a5a', fg: '#ffffff' }); B.box(762, 0, -52, 772, 3.2, -46, 'plasterWhite', { col: false }); B.glow(745, 6, -50, 0.4, 0xff3020, 1); B.box(744.8, 0, -50.2, 745.2, 6, -49.8, 'iron', { col: false }); }
    B.col(762, 0, -52, 772, 3.2, -46, MAT.plaster);
    sign('موقف النقل — المطار الصغير', A.kiosk[0], 2.4, A.kiosk[1] - 0.75, PI, 3.2, { bg: '#1d3a5a', fg: '#ffffff', nopoi: true });
    B.col(A.kiosk[0] - 1.2, 0, A.kiosk[1] - 0.7, A.kiosk[0] + 1.2, 2.2, A.kiosk[1] + 0.1, MAT.wood); vbox(A.kiosk[0] - 1.2, 0, A.kiosk[1] - 0.7, A.kiosk[0] + 1.2, 2.2, A.kiosk[1] + 0.1, 'woodBlue');
  }
}
