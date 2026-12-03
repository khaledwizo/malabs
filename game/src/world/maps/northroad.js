// «طريق الشمال»: شارع مبلّط خلف سور السوق الشمالي يربط محلة الجهاد (من شارعها الشرقي x=-143) بشارع أبي نؤاس
// (من شارعه الشمالي x 154..166) — للسيّارات والهرب السريع بالمهامّ، بإنارة وعلامات وأكتاف ترابية حتى سفح الجبل
export function buildNorthRoad(B, C) {
  const { vis, streetLamp, signs, MAT } = C, X0 = -146, X1 = 166, ZA = -62, ZB = -54;
  // الأرض والحدود (الحائط الشمالي قبل سفح الجبل، والشرقي بعد المنعطف)
  B.col(X0, -1, -86, X1 + 6, 0, -49, MAT.sand);
  B.col(-140, 0, -92, 180, 40, -78); B.col(X1 + 4, 0, -80, 180, 40, -49);
  if (vis) {
    B.box(X0, -0.25, -86, 270, -0.05, -49, 'sand', { col: false, faces: 'py', ao: null });
    B.box(-140, -0.2, ZA, X1, 0, ZB, 'asphalt', { col: false, faces: 'py', ao: null });
    B.box(154, -0.2, ZA, X1, 0, -49, 'asphalt', { col: false, faces: 'py', ao: null });
    for (let x = -136; x < 150; x += 7) B.box(x, 0.004, -58.1, x + 3.5, 0.012, -57.9, 'paintWhite', { col: false, ao: null, faces: 'py' });
    for (let z = -50; z > -58; z -= 6) B.box(159.9, 0.004, z - 3, 160.1, 0.012, z, 'paintWhite', { col: false, ao: null, faces: 'py' });
    // حافّة رصيف جنوبية تحت السور
    B.box(-110, 0, ZB, 92, 0.14, ZB + 0.6, 'concrete', { col: false, ao: null });
  }
  for (let x = -128; x < 150; x += 32) streetLamp(x, ZB + 1.2, 0xffd6a0, 2.4, 13, 0, Math.PI / 2);
  if (vis) {
    signs.push({ text: '← محلة الجهاد', x: -118, y: 2.6, z: ZA - 1.4, ry: 0, w: 3.6, opt: { bg: '#1d4a2a', fg: '#ffffff' } });
    signs.push({ text: 'شارع أبي نؤاس →', x: 140, y: 2.6, z: ZA - 1.4, ry: 0, w: 3.8, opt: { bg: '#1d4a2a', fg: '#ffffff' } });
    signs.push({ text: 'طريق الشمال', x: 10, y: 2.6, z: ZA - 1.4, ry: 0, w: 3.2, opt: { bg: '#1d4a2a', fg: '#ffffff' } });
  }
  for (const x of [-118, 10, 140]) { B.col(x - 0.08, 0, ZA - 1.5, x + 0.08, 2.2, ZA - 1.3, MAT.metal); if (vis) B.box(x - 0.06, 0, ZA - 1.46, x + 0.06, 2.2, ZA - 1.34, 'iron', { col: false }); }
}
