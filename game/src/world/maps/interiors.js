// داخل المحلات (تعديل بعد القسم 9): كل محل مغلق بشارع أبي نؤاس وغيره صار له داخل يُدخَل إليه
// الدواخل مبنيّة تحت الأرض (y = -60) بعيداً عن الماي — الدخول والخروج بانتقال سريع من الباب
// كل داخل: أرضية، جدران، سقف، فوانيس حقيقية الإضاءة، أثاث حسب النوع، وغرف جانبية (حمّام، مكتب، غرفة نوم بالفندق)
import * as THREE from 'three';

export const IY = -60;
// النوع، الاسم، مرساة الخارج [x, z] (أمام الباب)، اتجاه الخروج yaw، العرض (x)، العمق (z)
export const INTERIORS = [
  { id: 'cornRest', kind: 'rest', name: 'مطعم الكورنيش', out: [100, 9.6], prop: 'cornRest', w: 18, d: 12 },
  { id: 'hotel', kind: 'hotel', name: 'فندق دجلة', out: [113, 9.6], prop: 'suite', w: 30, d: 14 },
  { id: 'gym', kind: 'gym', name: 'نادي الرافدين للحديد', out: [143, 9.6], w: 16, d: 12 },
  { id: 'clothes', kind: 'clothes', name: 'أزياء الرافدين', out: [175.5, 9.6], prop: 'clothes', w: 14, d: 12 },
  { id: 'barber', kind: 'barber', name: 'حلاق أبو كرار', out: [182.5, 9.6], w: 12, d: 10 },
  { id: 'sweets', kind: 'sweets', name: 'حلويات بغداد', out: [192, 9.6], w: 12, d: 10 },
  { id: 'pharm', kind: 'pharm', name: 'صيدلية الكورنيش', out: [245, 9.6], w: 12, d: 10 },
  { id: 'roadRest', kind: 'rest', name: 'مطعم الطريق', out: [409, 30.4], outYaw: Math.PI, prop: 'roadRest', w: 18, d: 12 },
  { id: 'fuel', kind: 'market', name: 'سوق محطة الوقود', out: [359, -11.6], prop: 'fuel', w: 14, d: 10 },
];
// موقع كل داخل: صفّ تحت الأرض عند z = -340
export function interiorBox(I, i) { const X = 40 + i * 44, Z = -340; return { X, Z, x0: X, z0: Z, x1: X + I.w, z1: Z + I.d, door: [X + I.w / 2, Z + I.d - 0.9], spawn: [X + I.w / 2, Z + I.d - 1.6] }; }

export function buildInteriors(B, H) {
  const { T, vis } = H, Y = IY;
  const bx = (x0, y0, z0, x1, y1, z1, m, o) => B.box(x0, Y + y0, z0, x1, Y + y1, z1, m, o);
  const nc = { col: false };
  const cyl = (x, y, z, r, h, m, seg = 12) => { if (vis) B.geo(() => new THREE.CylinderGeometry(r, r, h, seg), T(x, Y + y + h / 2, z), m); };
  const light = (x, z, col = 0xffd8a8, it = 1.6, dist = 9) => { if (!vis) return; B.light(x, Y + 3.2, z, col, it, dist, 0); B.glow(x, Y + 3.35, z, 0.5, col, 0); bx(x - 0.22, 3.45, z - 0.22, x + 0.22, 3.55, z + 0.22, 'brass', nc); };
  // أثاث
  const table = (x, z, w = 1.2, d = 0.8, m = 'wood') => { bx(x - w / 2, 0.72, z - d / 2, x + w / 2, 0.78, z + d / 2, m); if (vis) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(x + a * (w / 2 - 0.06) - 0.03, 0, z + b * (d / 2 - 0.06) - 0.03, x + a * (w / 2 - 0.06) + 0.03, 0.72, z + b * (d / 2 - 0.06) + 0.03, 'woodDark', nc); };
  const chair = (x, z, side, m = 'woodDark') => { bx(x - 0.22, 0.44, z - 0.22, x + 0.22, 0.48, z + 0.22, m); if (vis) { const bz = z + side * 0.2; bx(x - 0.22, 0.48, bz - 0.02, x + 0.22, 0.98, bz + 0.02, m, nc); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(x + a * 0.19 - 0.02, 0, z + b * 0.19 - 0.02, x + a * 0.19 + 0.02, 0.44, z + b * 0.19 + 0.02, m, nc); } };
  const dining = (x, z) => { table(x, z); chair(x, z - 0.7, -1); chair(x, z + 0.7, 1); if (vis) { bx(x - 0.12, 0.78, z - 0.12, x + 0.12, 0.8, z + 0.12, 'clothCream', nc); cyl(x + 0.3, 0.78, z, 0.04, 0.12, 'glass'); } };
  const counter = (x0, z0, x1, z1, top = 'marble') => { bx(x0, 0, z0, x1, 1.0, z1, 'woodDark'); bx(x0 - 0.04, 1.0, z0 - 0.04, x1 + 0.04, 1.06, z1 + 0.04, top, nc); };
  const shelfWall = (x0, x1, z, side, goods) => { bx(x0, 0, z - 0.25, x1, 2.2, z + 0.25, 'woodDark', { col: true, vis: false }); if (!vis) return; bx(x0, 0, z + side * 0.24, x1, 2.2, z + side * 0.26, 'woodDark', nc); for (let k = 0; k < 4; k++) { const y = 0.3 + k * 0.5; bx(x0, y, z - 0.25, x1, y + 0.04, z + 0.25, 'wood', nc); for (let u = x0 + 0.15; u < x1 - 0.2; u += 0.32) bx(u, y + 0.04, z - 0.12, u + 0.22, y + 0.04 + 0.18 + ((u * 7 + k) % 3) * 0.05, z + 0.12, goods[Math.floor(u * 3 + k) % goods.length], nc); } };
  const sofa = (x, z, w, ry0) => { bx(x - w / 2, 0, z - 0.45, x + w / 2, 0.45, z + 0.45, 'clothRed'); if (vis) bx(x - w / 2, 0.45, z + (ry0 ? -0.45 : 0.3), x + w / 2, 0.95, z + (ry0 ? -0.3 : 0.45), 'clothRed', nc); };
  const plant = (x, z) => { cyl(x, 0, z, 0.22, 0.45, 'clay'); if (vis) B.geo(() => new THREE.IcosahedronGeometry(0.42, 0), T(x, Y + 0.95, z), 'leafGreen'); };
  const rug = (x0, z0, x1, z1) => bx(x0, 0, z0, x1, 0.015, z1, 'carpet', { col: false, exact: true });
  // الحمّام: مغسلة ومرآة ومرحاض ومكان استحمام، جدران بلاط
  const bath = (x0, z0, x1, z1, doorX) => {
    bx(x0, 0, z1 - 0.1, doorX - 0.5, 3.6, z1, 'tileBlue'); bx(doorX + 0.5, 0, z1 - 0.1, x1, 3.6, z1, 'tileBlue'); bx(doorX - 0.5, 2.2, z1 - 0.1, doorX + 0.5, 3.6, z1, 'tileBlue');
    bx(x0, 0, z0, x0 + 0.1, 3.6, z1, 'tileBlue'); bx(x0, 0.01, z0, x1, 0.02, z1, 'tileTurq', { col: false, exact: true });
    // مغسلة + مرآة
    bx(x0 + 0.15, 0.8, z0 + 0.4, x0 + 0.65, 0.9, z0 + 1.0, 'porcelain'); if (vis) { bx(x0 + 0.12, 1.3, z0 + 0.35, x0 + 0.14, 2.1, z0 + 1.05, 'chrome', nc); cyl(x0 + 0.35, 0, z0 + 0.7, 0.06, 0.8, 'porcelain'); }
    // مرحاض
    bx(x1 - 0.7, 0, z0 + 0.2, x1 - 0.25, 0.42, z0 + 0.75, 'porcelain'); if (vis) bx(x1 - 0.3, 0.42, z0 + 0.2, x1 - 0.12, 0.85, z0 + 0.75, 'porcelain', nc);
    // دوش
    if (vis) { bx(x1 - 1.3, 0.02, z1 - 1.4, x1 - 0.12, 0.06, z1 - 0.2, 'porcelain', nc); bx(x1 - 0.22, 1.9, z1 - 0.9, x1 - 0.12, 2.1, z1 - 0.7, 'chrome', nc); }
    light((x0 + x1) / 2, (z0 + z1) / 2, 0xe8f0ff, 1.1, 5);
  };
  const shell = (I, b) => {
    const { x0, z0, x1, z1 } = b, wall = { rest: 'brickPale', hotel: 'plasterWhite', gym: 'concrete', clothes: 'plasterWhite', barber: 'plasterBlue', sweets: 'plasterOchre', pharm: 'plasterWhite', market: 'plaster' }[I.kind] || 'plaster';
    const fl = { rest: 'tileGold', hotel: 'marble', gym: 'rubber', clothes: 'woodDark', barber: 'tileTurq', sweets: 'tileGold', pharm: 'marble', market: 'paving' }[I.kind] || 'paving';
    bx(x0 - 0.3, -0.3, z0 - 0.3, x1 + 0.3, 0, z1 + 0.3, fl, { tile: 0.6 });
    bx(x0 - 0.3, 3.8, z0 - 0.3, x1 + 0.3, 4.0, z1 + 0.3, 'plasterWhite');
    bx(x0 - 0.3, 0, z0 - 0.3, x0, 3.8, z1 + 0.3, wall); bx(x1, 0, z0 - 0.3, x1 + 0.3, 3.8, z1 + 0.3, wall); bx(x0, 0, z0 - 0.3, x1, 3.8, z0, wall);
    const dx = b.door[0]; bx(x0, 0, z1, dx - 0.8, 3.8, z1 + 0.3, wall); bx(dx + 0.8, 0, z1, x1, 3.8, z1 + 0.3, wall); bx(dx - 0.8, 2.5, z1, dx + 0.8, 3.8, z1 + 0.3, wall);
    bx(dx - 0.8, 0, z1, dx + 0.8, 2.5, z1 + 0.3, null, { vis: false }); if (vis) { bx(dx - 0.8, 0, z1 + 0.05, dx + 0.8, 2.5, z1 + 0.28, 'glassDark', nc); bx(dx - 0.9, 2.5, z1 - 0.02, dx + 0.9, 2.62, z1 + 0.02, 'brass', nc); bx(x0, 0, z0 + 0.01, x1, 0.12, z0 + 0.04, 'woodDark', nc); }
    for (let x = x0 + 3; x < x1 - 1; x += 5) light(x, (z0 + z1) / 2, 0xffe0b8, 1.7, 10);
  };
  INTERIORS.forEach((I, i) => {
    const b = interiorBox(I, i), { X, Z } = b; shell(I, b); const cx = X + I.w / 2;
    if (I.kind === 'rest') {
      counter(X + 1, Z + 1.2, X + 7, Z + 2.0); if (vis) { cyl(X + 2, 1.06, Z + 1.6, 0.18, 0.5, 'copper'); bx(X + 1, 1.6, Z + 0.05, X + 7, 2.8, Z + 0.1, 'woodDark', nc); }
      bx(X + 0.5, 0, Z + 0.2, X + 7.5, 0.95, Z + 0.8, 'metal'); // المطبخ: موقد
      for (const [tx, tz] of [[X + 4, Z + 5], [X + 7.5, Z + 5], [X + 11, Z + 5], [X + 4, Z + 8.5], [X + 7.5, Z + 8.5], [X + 11, Z + 8.5]]) dining(tx, tz);
      bath(X + 13.5, Z + 0.1, X + I.w, Z + 5, X + 15); plant(X + 1, Z + I.d - 1); plant(X + 12.5, Z + I.d - 1); rug(X + 2.5, Z + 3.6, X + 12.5, Z + 10);
    }
    if (I.kind === 'hotel') {
      counter(X + 4, Z + 1.4, X + 12, Z + 2.2, 'marble'); if (vis) { bx(X + 4, 1.6, Z + 0.05, X + 12, 3.2, Z + 0.1, 'woodDark', nc); for (let k = 0; k < 8; k++) bx(X + 4.6 + k * 0.9, 2.2, Z + 0.1, X + 4.8 + k * 0.9, 2.5, Z + 0.14, 'brass', nc); }
      sofa(X + 3, Z + 7, 2.4, 1); sofa(X + 9, Z + 7, 2.4, 1); table(X + 6, Z + 8.4, 1.4, 0.7, 'marble'); rug(X + 2, Z + 6, X + 12, Z + 10.5); plant(X + 1, Z + 1); plant(X + 15, Z + 1); plant(X + 1, Z + 12.5);
      if (vis) { cyl(X + 8, 3.0, Z + 7, 0.6, 0.12, 'gold'); B.glow(X + 8, Y + 2.95, Z + 7, 1.2, 0xffe0a0, 0); }
      // باب المصعد (زينة)
      if (vis) { bx(X + 14, 0, Z + 4.5, X + 14.05, 2.3, Z + 6, 'chrome', nc); }
      // ممرّ إلى الجناح: جدار فاصل عند x = X+16 بباب
      bx(X + 16, 0, Z, X + 16.2, 3.8, Z + 8, 'plasterWhite'); bx(X + 16, 0, Z + 9.5, X + 16.2, 3.8, Z + 14, 'plasterWhite'); bx(X + 16, 2.4, Z + 8, X + 16.2, 3.8, Z + 9.5, 'plasterWhite');
      // الجناح: سرير مزدوج، دولاب، طاولة، تلفزيون، وحمّام
      const RX = X + 16.2;
      bx(RX + 5, 0, Z + 1, RX + 7.4, 0.5, Z + 3.4, 'wood'); if (vis) { bx(RX + 5.1, 0.5, Z + 1.1, RX + 7.3, 0.72, Z + 3.3, 'clothCream', nc); bx(RX + 5.2, 0.72, Z + 1.15, RX + 7.2, 0.86, Z + 1.6, 'clothCream', nc); bx(RX + 5, 0.5, Z + 0.95, RX + 7.4, 1.4, Z + 1.05, 'woodDark', nc); bx(RX + 5.1, 0.73, Z + 2.2, RX + 7.3, 0.76, Z + 3.3, 'clothRed', nc); }
      bx(RX + 4.2, 0, Z + 1.2, RX + 4.8, 0.6, Z + 1.8, 'woodDark'); bx(RX + 7.6, 0, Z + 1.2, RX + 8.2, 0.6, Z + 1.8, 'woodDark');
      bx(RX + 10.5, 0, Z + 1, RX + 11.6, 2.3, Z + 3.4, 'woodDark'); if (vis) bx(RX + 5.6, 1.1, Z + 13.6, RX + 7.6, 2.2, Z + 13.66, 'glassDark', nc);
      table(RX + 9.6, Z + 9, 1, 0.7); chair(RX + 9.6, Z + 9.7, 1); rug(RX + 3.5, Z + 4, RX + 9, Z + 8);
      bath(RX + 0.1, Z + 0.1, RX + 3.6, Z + 5, RX + 2.6); light(RX + 6, Z + 5); light(RX + 6, Z + 10.5);
    }
    if (I.kind === 'gym') {
      for (const [gx, gz] of [[X + 3, Z + 3], [X + 7, Z + 3]]) { bx(gx - 0.2, 0, gz - 0.7, gx + 0.2, 0.45, gz + 0.7, 'rubber'); if (vis) { bx(gx - 0.8, 1.05, gz - 0.9, gx + 0.8, 1.09, gz - 0.86, 'chrome', nc); cyl(gx - 0.75, 0.8, gz - 0.88, 0.22, 0.06, 'rubber'); cyl(gx + 0.75, 0.8, gz - 0.88, 0.22, 0.06, 'rubber'); bx(gx - 0.7, 0, gz - 0.95, gx - 0.64, 1.2, gz - 0.8, 'iron', nc); bx(gx + 0.64, 0, gz - 0.95, gx + 0.7, 1.2, gz - 0.8, 'iron', nc); } }
      for (const tz of [Z + 3, Z + 5.5]) { bx(X + 11, 0, tz - 0.4, X + 13, 0.25, tz + 0.4, 'rubber'); if (vis) { bx(X + 12.8, 0.25, tz - 0.4, X + 12.9, 1.3, tz + 0.4, 'iron', nc); bx(X + 12.6, 1.2, tz - 0.4, X + 12.9, 1.35, tz + 0.4, 'iron', nc); } }
      cyl(X + 4, 1.0, Z + 8, 0.3, 1.2, 'clothRed'); if (vis) bx(X + 3.98, 2.2, Z + 7.98, X + 4.02, 3.8, Z + 8.02, 'iron', nc);
      if (vis) { bx(X + 0.05, 0.4, Z + 2, X + 0.1, 2.4, Z + 9, 'chrome', nc); for (let k = 0; k < 6; k++) cyl(X + 7 + k * 0.45, 0.1, Z + 9.5, 0.08, 0.2, 'iron'); bx(X + 6.8, 0, Z + 9.3, X + 9.6, 0.1, Z + 9.7, 'iron', nc); }
      bath(X + 13, Z + 7.5, X + I.w, Z + I.d - 0.1, X + 14.5);
    }
    if (I.kind === 'clothes') {
      for (const rz of [Z + 3.5, Z + 6.5]) { if (vis) { bx(X + 2, 1.6, rz - 0.02, X + 9, 1.64, rz + 0.02, 'chrome', nc); bx(X + 2, 0, rz - 0.03, X + 2.06, 1.64, rz + 0.03, 'chrome', nc); bx(X + 8.94, 0, rz - 0.03, X + 9, 1.64, rz + 0.03, 'chrome', nc); } for (let u = X + 2.2; u < X + 8.8; u += 0.28) bx(u, 0.65, rz - 0.25, u + 0.2, 1.55, rz + 0.25, ['clothRed', 'clothGreen', 'clothCream', 'carpet', 'carpet2', 'woodBlue'][Math.floor(u * 3.7) % 6], { col: false }); bx(X + 2, 0, rz - 0.3, X + 9, 1.6, rz + 0.3, null, { vis: false }); }
      counter(X + 10, Z + 1, X + 13, Z + 1.8); if (vis) { bx(X + 0.12, 0.2, Z + 8.5, X + 0.16, 2.2, Z + 9.6, 'chrome', nc); bx(X + 13.84, 0.2, Z + 4, X + 13.88, 2.2, Z + 5.2, 'chrome', nc); }
      // غرفة القياس
      bx(X + 10.5, 0, Z + 6, X + 10.6, 2.4, Z + 9, 'woodDark'); bx(X + 10.6, 0, Z + 6, X + 13.9, 2.4, Z + 6.1, 'woodDark'); if (vis) bx(X + 10.6, 0.1, Z + 8.9, X + 12, 2.3, Z + 8.95, 'clothRed', nc);
      plant(X + 1, Z + 1);
    }
    if (I.kind === 'barber') {
      for (let k = 0; k < 3; k++) { const bxx = X + 2.5 + k * 3; bx(bxx - 0.35, 0, Z + 1.6, bxx + 0.35, 0.55, Z + 2.3, 'rubber'); if (vis) { bx(bxx - 0.35, 0.55, Z + 1.55, bxx + 0.35, 1.25, Z + 1.65, 'rubber', nc); cyl(bxx, 0, Z + 1.95, 0.1, 0.4, 'chrome'); bx(bxx - 0.7, 1.1, Z + 0.06, bxx + 0.7, 2.3, Z + 0.1, 'chrome', nc); bx(bxx - 0.6, 0.85, Z + 0.1, bxx + 0.6, 0.95, Z + 0.45, 'marble', nc); } }
      for (let k = 0; k < 4; k++) chair(X + 2 + k * 0.7, Z + 8.6, 1, 'rubber'); if (vis) { cyl(X + 11.6, 0.4, Z + 9.6, 0.09, 1.4, 'paintRed'); }
      plant(X + 11, Z + 1);
    }
    if (I.kind === 'sweets') {
      counter(X + 2, Z + 3, X + 10, Z + 3.9, 'glass'); if (vis) for (let u = X + 2.3; u < X + 9.7; u += 0.7) bx(u, 1.06, Z + 3.2, u + 0.5, 1.14, Z + 3.7, ['dates', 'tileGold', 'fruit', 'tea'][Math.floor(u) % 4], nc);
      shelfWall(X + 1, X + 11, Z + 0.4, 1, ['dates', 'tileGold', 'fruit', 'clothRed']); dining(X + 3, Z + 7); dining(X + 7.5, Z + 7);
    }
    if (I.kind === 'pharm') { counter(X + 3, Z + 4, X + 9, Z + 4.8); shelfWall(X + 1, X + 11, Z + 0.4, 1, ['paintWhite', 'paintRed', 'porcBlue', 'paintWhite']); shelfWall(X + 0.4, X + 0.9, Z + 6, 1, ['paintWhite']); if (vis) bx(X + 5.5, 2.6, Z + 0.06, X + 6.5, 3.4, Z + 0.1, 'paintRed', nc); plant(X + 11, Z + 8.5); }
    if (I.kind === 'market') { shelfWall(X + 2, X + 8, Z + 4, 1, ['fruit', 'dates', 'sack', 'paintRed', 'olive']); shelfWall(X + 2, X + 8, Z + 6.8, -1, ['tea', 'spice1', 'spice2', 'paintWhite']); counter(X + 10, Z + 7, X + 13, Z + 7.8); bx(X + 10, 0, Z + 0.3, X + 13.5, 2.1, Z + 1, 'glassDark'); if (vis) bx(X + 10.1, 0.3, Z + 1, X + 13.4, 2, Z + 1.04, 'paintWhite', nc); }
  });
}
