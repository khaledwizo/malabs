// المركبات (القسم 4، والقسم 5): 13 نوع سيارة + 3 زوارق، سرقة بكسر القفل، ضرر (دخان ← نار ← انفجار)،
// كراج أبو جاسم (تصليح، صبغ، تعديل، حفظ)، عدّاد سرعة، صوت محرّك، كاميرا مطاردة مثل GTA
// القسم 5: تحكّم مثل ببجي (أسهم توجيه يسار، بنزين وفرامل يمين، تسارع (نيترو)، منبّه، نزول، نظرة حرّة، منظور أول)،
// وقود ينفد ويتعبّى بالمحطة، شراء من المعرض، تأجير زوارق، ومركبات مؤقّتة للسباق — وما توجد سيارات موزّعة بالخريطة بعد
// تحديث: المركبات أجسام صلبة (تنصعد وتوقف فوگها وتشيلك وياها)، وعشر درجات تكسّر قبل الانفجار
// الفيزياء محلية على الهاتف (طور القصة ما بيه سيرفر)، والتصادم من نفس عالم التصادم
import * as THREE from 'three';
import { roundBox } from './chars.js';
import { carPaint } from '../gfx/mats.js';
import { waterAt } from '../sim/move.js';
import { Audio } from '../core/audio.js';
import { Economy, fmtIQD } from './economy.js';
import { EAST } from '../world/maps/eastroad.js';
import { Assets } from '../core/assets.js';
import { Sfx } from '../core/sfx.js';
// مجسّمات سيارات جاهزة (PSX Style Cars — GGBot، CC0): تحلّ محل الهيكل المرسوم إذا موجودة بالـAPK
const MODEL = { sedan: ['psx_caprice', 'psx_caprice', 'psx_merc', 'psx_merc_r', 'psx_hatch', 'psx_hatch_y'], classic: ['psx_lada'], taxi: ['psx_taxi'], police: ['psx_police'], van: ['psx_van'], suv: ['psx_jeep'], minibus: ['psx_stepvan'] };
const TINT = { psx_caprice: 1, psx_lada: 1, psx_van: 1, psx_jeep: 1, psx_stepvan: 1 };

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// kind: car | bike | tuk | boat · L,W,H أبعاد · max سرعة م/ث · acc تسارع · grip تماسك · hp صحة · seat ارتفاع المقعد
export const VT = {
  sedan: { name: 'كيا سيراتو', kind: 'car', L: 4.4, W: 1.8, H: 1.45, max: 38, acc: 7.5, grip: 0.9, hp: 100, cols: [0xe8e6e0, 0x1b1d22, 0x8a1f1f, 0x7c8590, 0x1f3a6a, 0xb8b0a0] },
  classic: { name: 'برازيلي (باسات قديمة)', kind: 'car', L: 4.3, W: 1.72, H: 1.4, max: 31, acc: 5.8, grip: 0.8, hp: 90, cols: [0xd8c8a0, 0x9a3a2a, 0x3a5a3a, 0xe0dcd0] },
  taxi: { name: 'تكسي', kind: 'car', L: 4.4, W: 1.8, H: 1.45, max: 36, acc: 7, grip: 0.9, hp: 100, cols: [0xff8a1e], taxi: true },
  suv: { name: 'لاندكروزر', kind: 'car', L: 4.9, W: 1.96, H: 1.85, max: 40, acc: 8, grip: 0.95, hp: 140, cols: [0xf2f2f0, 0x111214, 0x6b6e70, 0x3a2a1c] },
  pickup: { name: 'هايلوكس بيك أب', kind: 'car', L: 5.2, W: 1.86, H: 1.75, max: 37, acc: 7.5, grip: 0.9, hp: 130, cols: [0xf0f0ee, 0x8a8a80, 0x5a1a14, 0x253a28], bed: true },
  sport: { name: 'رياضية GT', kind: 'car', L: 4.5, W: 1.92, H: 1.18, max: 58, acc: 13, grip: 1.1, hp: 85, cols: [0xd01818, 0xffd21e, 0x1a1a1a, 0x1e6fd0, 0xf2f2f2] },
  minibus: { name: 'كيا باص (كوستر)', kind: 'car', L: 5.8, W: 2.0, H: 2.35, max: 27, acc: 4.8, grip: 0.8, hp: 160, cols: [0xf2f0e8, 0x3a6a9a] },
  van: { name: 'فان توصيل الصمّون', kind: 'car', L: 4.9, W: 1.9, H: 2.1, max: 30, acc: 5.5, grip: 0.85, hp: 130, cols: [0xf4f4f0], van: 'صمّون أبو رسول' },
  truck: { name: 'لوري', kind: 'car', L: 7.6, W: 2.4, H: 3.1, max: 24, acc: 3.6, grip: 0.8, hp: 260, cols: [0x2a5a9a, 0xb02a1a, 0xe8c020], truck: true },
  police: { name: 'سيارة شرطة', kind: 'car', L: 4.6, W: 1.85, H: 1.5, max: 46, acc: 9.5, grip: 1, hp: 150, cols: [0x1a3a8a], police: true },
  ambulance: { name: 'إسعاف', kind: 'car', L: 5.4, W: 2.0, H: 2.4, max: 38, acc: 6.5, grip: 0.9, hp: 160, cols: [0xf6f6f4], amb: true },
  tuk: { name: 'تكتك', kind: 'tuk', L: 2.8, W: 1.3, H: 1.8, max: 17, acc: 5, grip: 0.75, hp: 60, cols: [0xd02020, 0x1e8a3a, 0xf0c020, 0x2060c0], show: true },
  bike: { name: 'ماطور', kind: 'bike', L: 2.0, W: 0.7, H: 1.1, max: 33, acc: 10, grip: 0.95, hp: 50, cols: [0x111111, 0xc01a1a, 0x1a4ac0], show: true },
  balam: { name: 'بلم خشبي', kind: 'boat', L: 5.5, W: 1.45, H: 0.9, max: 7, acc: 2.2, grip: 0.6, hp: 80, cols: [0x6a4a2c], show: true },
  fishboat: { name: 'زورق صيد', kind: 'boat', L: 6.6, W: 2.3, H: 1.6, max: 11, acc: 3, grip: 0.6, hp: 130, cols: [0x2a6a9a, 0xe8e0d0] },
  speedboat: { name: 'زورق سريع', kind: 'boat', L: 6.2, W: 2.15, H: 1.3, max: 24, acc: 7, grip: 0.7, hp: 110, cols: [0xf4f4f2, 0xd01818, 0x111111] },
  // القسم 13: طائرة مروحية صغيرة (مثل السيسنا) — توصل بين المطار الصغير ومطار الشمال
  // القسم 13 (ب): هليكوبتر (مثل بيل 206) — تحوم، تصعد بالبنزين وتنزل بالفرامل، وتتقدّم لمّا تميّل الكاميرا للأسفل
  heli: { name: 'هليكوبتر الجبهة', kind: 'heli', L: 10.5, W: 2.2, span: 10, H: 3.1, max: 46, acc: 9, grip: 1, hp: 200, cols: [0x3a4a32, 0x1d3a5a, 0xf2f2f0] },
  plane: { name: 'طائرة «الرافدين» الصغيرة', kind: 'plane', L: 8.4, W: 2.2, span: 11, H: 2.8, max: 64, acc: 7.5, grip: 1, hp: 170, cols: [0xf2f2f0, 0x1d3a5a, 0xc01818] },
};
export const PAINTS = [['أبيض', 0xf2f2f0], ['أسود', 0x111214], ['فضّي', 0x9aa0a6], ['أحمر', 0xc01818], ['أزرق', 0x1e4fb0], ['أخضر', 0x1e6a3a], ['ذهبي', 0xc8a040], ['برتقالي', 0xff7a1a], ['بنفسجي', 0x6a2a9a], ['رملي', 0xc8b088]];
// أسعار المعرض (السيارات اللي تنباع) وأجرة الزوارق
export const PRICE = { tuk: 1500000, bike: 2000000, classic: 3000000, taxi: 5000000, sedan: 6000000, van: 8000000, pickup: 9000000, minibus: 10000000, suv: 15000000, truck: 18000000, sport: 25000000 };
export const RENT = { balam: 5000, fishboat: 10000, speedboat: 20000 };
export const FUEL_L = 0.85; // دينار لكل 1% من الخزّان ×1000 → تعبئة كاملة 85 ألف
export const MODS = {
  engine: { label: 'المحرّك', max: 3, price: [150000, 300000, 600000], tip: '+10% سرعة وتسارع لكل مستوى' },
  armor: { label: 'التدريع', max: 2, price: [200000, 450000], tip: '+30% تحمّل للضربات' },
  tint: { label: 'تظليل الزجاج', max: 1, price: [75000] },
  neon: { label: 'نيون تحت السيارة', max: 1, price: [100000] },
};
const KEY = 'rafidain.garage.v1';
// درجات التكسّر العشر (قبل الانفجار): الاسم وقوّة المحرّك
export const STAGES = ['سليمة', 'خدوش', 'انبعاجات', 'صدّام مخلوع', 'مصباح مكسور', 'زجاج محطّم', 'دخان خفيف', 'غطاء المحرّك طار', 'دخان كثيف', 'دخان أسود', 'تحترق!'];
const POWER = [1, 1, 1, 0.98, 0.96, 0.94, 0.9, 0.8, 0.68, 0.55, 0.4];
export const stageOf = V => V.hp >= V.maxHp ? 0 : Math.max(1, Math.min(10, Math.ceil((1 - Math.max(0, V.hp) / V.maxHp) * 10 - 1e-6)));
const mat = (k, Q) => { const m = { glass: new THREE.MeshStandardMaterial({ color: 0x1a232c, roughness: 0.08, metalness: 0.5, envMapIntensity: 1.6 }), tint: new THREE.MeshStandardMaterial({ color: 0x07090c, roughness: 0.06, metalness: 0.6, envMapIntensity: 1.8 }), rubber: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 }), chrome: new THREE.MeshStandardMaterial({ color: 0xd0d4d8, roughness: 0.15, metalness: 1 }), dark: new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.7 }), head: new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xfff2c8, emissiveIntensity: 0.3 }), tail: new THREE.MeshStandardMaterial({ color: 0xa01010, emissive: 0xff1a10, emissiveIntensity: 0.25 }), wood: new THREE.MeshStandardMaterial({ color: 0x6a4a2c, roughness: 0.85 }), woodD: new THREE.MeshStandardMaterial({ color: 0x3e2a18, roughness: 0.9 }), canvas: new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 1, side: THREE.DoubleSide }), red: new THREE.MeshStandardMaterial({ color: 0xd01818, emissive: 0xff0000, emissiveIntensity: 0 }), blue: new THREE.MeshStandardMaterial({ color: 0x1840d0, emissive: 0x0030ff, emissiveIntensity: 0 }), white: new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.4 }), charred: new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 1 }) }; return m[k]; };
let M = null; const MM = k => (M || (M = {}))[k] || (M[k] = mat(k));

// لافتة صغيرة (تكسي، إسعاف، شرطة)
function label(text, bg, fg, w = 256, h = 64) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = `800 ${h * 0.58}px "Cairo","Noto Naskh Arabic",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.15 });
}
// ===== بناء الشكل =====
export function buildVehicle(type, color, mods, Q) {
  const D = VT[type], root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const paint = carPaint(color, Q), add = (g, m, x, y, z, p = body) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = Q.shadow > 0; o.receiveShadow = Q.shadow > 0; p.add(o); return o; };
  const wheels = [], lights = { head: [], tail: [], siren: [] }, L = D.L, W = D.W, H = D.H;
  const glassM = mods && mods.tint ? MM('tint') : MM('glass');
  const wheel = (x, z, r, w, front) => { const g = new THREE.Group(); g.position.set(x, r, z); root.add(g); const s = new THREE.Group(); g.add(s);
    const t = add(new THREE.CylinderGeometry(r, r, w, 16), MM('rubber'), 0, 0, 0, s); t.rotation.z = Math.PI / 2; const h = add(new THREE.CylinderGeometry(r * 0.62, r * 0.62, w + 0.01, 10), MM('chrome'), 0, 0, 0, s); h.rotation.z = Math.PI / 2; wheels.push({ g, s, front, r }); };
  if (D.kind === 'car') {
    const r = type === 'truck' ? 0.52 : type === 'sport' ? 0.36 : ['suv', 'pickup', 'minibus', 'ambulance', 'van'].includes(type) ? 0.42 : 0.34;
    const bh = H * (type === 'sport' ? 0.5 : 0.42), by = r * 0.85;
    if (D.truck) {
      add(roundBox(W, 1.5, 2.2, 0.12), paint, 0, by + 0.95, -L / 2 + 1.1); add(roundBox(W - 0.1, 0.7, 1.4, 0.08), glassM, 0, by + 1.55, -L / 2 + 1.05); add(roundBox(W + 0.02, 0.12, 2.25, 0.04), paint, 0, by + 1.95, -L / 2 + 1.1);
      add(roundBox(W + 0.1, 2.3, L - 2.5, 0.06), MM('white'), 0, by + 1.45, 1.15); add(new THREE.BoxGeometry(W - 0.3, 0.3, L - 0.2), MM('dark'), 0, by + 0.15, 0);
    } else {
      add(roundBox(W, bh, L, 0.16), paint, 0, by + bh / 2, 0);
      const cabL = type === 'pickup' ? L * 0.38 : ['minibus', 'ambulance', 'van'].includes(type) ? L * 0.82 : type === 'sport' ? L * 0.42 : L * 0.52, cabZ = type === 'pickup' ? -L * 0.12 : ['minibus', 'ambulance', 'van'].includes(type) ? L * 0.05 : L * 0.04;
      const ch = H - bh - 0.05;
      add(roundBox(W * 0.9, ch, cabL, 0.14), glassM, 0, by + bh + ch / 2 - 0.02, cabZ);
      add(roundBox(W * 0.92, 0.08, cabL * 0.92, 0.04), paint, 0, by + bh + ch, cabZ); // السقف
      if (['minibus', 'ambulance', 'van'].includes(type)) { add(roundBox(W * 0.905, ch * 0.62, cabL * 0.8, 0.06), D.van || D.amb ? paint : glassM, 0, by + bh + ch * 0.45, cabZ + cabL * 0.09); }
      for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.06, ch * 0.9, 0.08), paint, s * W * 0.45, by + bh + ch / 2, cabZ - cabL * 0.2); // عمود الباب
      if (D.bed) { for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.08, 0.45, L * 0.42), paint, s * (W / 2 - 0.04), by + bh + 0.22, L * 0.28); add(new THREE.BoxGeometry(W, 0.45, 0.08), paint, 0, by + bh + 0.22, L / 2 - 0.04); }
      if (type === 'sport') add(new THREE.BoxGeometry(W * 0.9, 0.05, 0.3), MM('dark'), 0, by + bh + 0.28, L / 2 - 0.15); // جنح خلفي
      if (D.taxi) { add(new THREE.BoxGeometry(W * 0.98, 0.04, L * 0.5), MM('white'), 0, by + bh * 0.55, 0); const sg = add(new THREE.BoxGeometry(0.7, 0.2, 0.22), label('تكسي', '#ffffff', '#111'), 0, by + bh + ch + 0.14, cabZ); sg.material = [MM('white'), MM('white'), MM('white'), MM('white'), label('تكسي', '#ffd21e', '#111'), label('تكسي', '#ffd21e', '#111')]; }
      if (D.police) { add(new THREE.BoxGeometry(W * 1.002, bh * 0.45, L * 0.7), MM('white'), 0, by + bh * 0.5, 0); const r1 = add(new THREE.BoxGeometry(0.45, 0.13, 0.25), MM('red').clone(), -0.25, by + bh + ch + 0.08, cabZ); const b1 = add(new THREE.BoxGeometry(0.45, 0.13, 0.25), MM('blue').clone(), 0.25, by + bh + ch + 0.08, cabZ); lights.siren.push(r1, b1);
        for (const s of [-1, 1]) { const p = add(new THREE.PlaneGeometry(1.6, 0.32), label('شرطة', '#1a3a8a', '#ffffff'), s * (W / 2 + 0.005), by + bh * 0.55, 0.1); p.rotation.y = s * Math.PI / 2; } }
      if (D.amb) { for (const s of [-1, 1]) { const p = add(new THREE.PlaneGeometry(1.9, 0.4), label('إسعاف', '#ffffff', '#c01818'), s * (W / 2 + 0.005), by + bh + 0.5, 0.3); p.rotation.y = s * Math.PI / 2; } add(new THREE.BoxGeometry(W * 1.003, 0.16, L * 0.9), MM('red'), 0, by + bh * 0.7, 0); const r1 = add(new THREE.BoxGeometry(0.35, 0.13, 0.22), MM('red').clone(), -0.3, by + bh + ch + 0.08, cabZ - cabL * 0.35); const b1 = add(new THREE.BoxGeometry(0.35, 0.13, 0.22), MM('blue').clone(), 0.3, by + bh + ch + 0.08, cabZ - cabL * 0.35); lights.siren.push(r1, b1); }
      if (D.van) for (const s of [-1, 1]) { const p = add(new THREE.PlaneGeometry(2.6, 0.45), label(D.van, '#f4f4f0', '#8a3a10'), s * (W / 2 + 0.005), by + bh + 0.55, 0.4); p.rotation.y = s * Math.PI / 2; }
    }
    // قمرة السائق (تبين بمنظور السائق): طبلون، سكّان، عدّادات
    if (!D.truck) { const ck = new THREE.Group(); ck.visible = false; body.add(ck); const big = ['minibus', 'ambulance', 'van'].includes(type), cL = type === 'pickup' ? L * 0.38 : big ? L * 0.82 : type === 'sport' ? L * 0.42 : L * 0.52, cZ = type === 'pickup' ? -L * 0.12 : big ? L * 0.05 : L * 0.04, cz = cZ - cL * 0.38, ty = by + bh;
      add(roundBox(W * 0.86, 0.22, 0.5, 0.06), MM('dark'), 0, ty + 0.06, cz - 0.1, ck); const sw = add(new THREE.TorusGeometry(0.17, 0.022, 8, 20), MM('rubber'), -0.38, ty + 0.2, cz + 0.12, ck); sw.rotation.x = -0.35;
      add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), MM('dark'), -0.38, ty + 0.15, cz, ck).rotation.x = 1.2; add(new THREE.BoxGeometry(0.3, 0.09, 0.02), MM('head'), -0.38, ty + 0.2, cz - 0.1, ck); // عدّاد السرعة والوقود على الطبلون (لوحة رسم تتحدّث بمنظور السائق)
      const gc = document.createElement('canvas'); gc.width = 256; gc.height = 128; const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
      const gm = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), new THREE.MeshBasicMaterial({ map: gt, toneMapped: false })); gm.position.set(-0.38, ty + 0.21, cz - 0.09); gm.rotation.x = -0.35; ck.add(gm);
      lights.gauge = { c: gc, t: gt }; lights.cockpit = ck; }
    // أضوية
    for (const s of [-1, 1]) { lights.head.push(add(new THREE.BoxGeometry(0.34, 0.12, 0.05), MM('head').clone(), s * (W / 2 - 0.3), by + bh * 0.7, -L / 2 - 0.01)); lights.tail.push(add(new THREE.BoxGeometry(0.3, 0.12, 0.05), MM('tail').clone(), s * (W / 2 - 0.25), by + bh * 0.72, L / 2 + 0.01)); }
    add(new THREE.BoxGeometry(W * 0.55, 0.18, 0.04), MM('chrome'), 0, by + bh * 0.45, -L / 2 - 0.01); // الشبك
    const wx = W / 2 - 0.12, wz = L / 2 - Math.max(0.75, L * 0.18), ww = type === 'truck' ? 0.4 : 0.24;
    wheel(-wx, -wz, r, ww, true); wheel(wx, -wz, r, ww, true); wheel(-wx, wz, r, ww, false); wheel(wx, wz, r, ww, false);
    if (type === 'truck' || type === 'minibus') { wheel(-wx, wz - 1.1 * (type === 'truck' ? 1 : 0), r, ww, false); wheel(wx, wz - 1.1 * (type === 'truck' ? 1 : 0), r, ww, false); }
  } else if (D.kind === 'tuk') {
    const r = 0.25; add(roundBox(1.25, 0.5, 2.5, 0.12), paint, 0, 0.55, 0.05); add(roundBox(1.15, 0.06, 2.1, 0.03), MM('canvas'), 0, 1.75, 0.2);
    for (const [x, z] of [[-0.52, -0.25], [0.52, -0.25], [-0.52, 1.2], [0.52, 1.2]]) add(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), MM('dark'), x, 1.25, z);
    add(roundBox(0.9, 0.55, 0.3, 0.08), paint, 0, 1.0, -1.1); add(new THREE.BoxGeometry(0.85, 0.45, 0.04), glassM, 0, 1.25, -1.0);
    add(roundBox(1.0, 0.25, 0.6, 0.05), MM('dark'), 0, 0.95, 0.85); // المقعد الخلفي
    lights.head.push(add(new THREE.SphereGeometry(0.08, 8, 6), MM('head').clone(), 0, 0.85, -1.27)); lights.tail.push(add(new THREE.BoxGeometry(0.2, 0.08, 0.04), MM('tail').clone(), 0, 0.6, 1.31));
    wheel(0, -1.0, r, 0.15, true); wheel(-0.55, 0.85, r, 0.15, false); wheel(0.55, 0.85, r, 0.15, false);
  } else if (D.kind === 'bike') {
    const r = 0.32; add(roundBox(0.3, 0.28, 0.9, 0.08), paint, 0, 0.62, -0.05); add(roundBox(0.26, 0.12, 0.7, 0.05), MM('dark'), 0, 0.82, 0.25);
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 6), MM('chrome'), 0, 0.78, -0.62).rotation.x = -0.35; add(new THREE.CylinderGeometry(0.02, 0.02, 0.66, 6), MM('dark'), 0, 1.12, -0.72).rotation.z = Math.PI / 2;
    add(roundBox(0.24, 0.22, 0.3, 0.06), MM('dark'), 0, 0.42, 0.05); lights.head.push(add(new THREE.SphereGeometry(0.07, 8, 6), MM('head').clone(), 0, 0.98, -0.86)); lights.tail.push(add(new THREE.BoxGeometry(0.14, 0.06, 0.04), MM('tail').clone(), 0, 0.72, 0.72));
    wheel(0, -0.72, r, 0.12, true); wheel(0, 0.68, r, 0.14, false);
  } else if (D.kind === 'heli') {
    // بدن قطرة، قمرة زجاج واسعة، ذيل طويل بمروحة جانبية، مروحة رئيسية بأربع شفرات، زلّاجتان
    const cab = new THREE.SphereGeometry(1.15, 18, 12); cab.scale(1, 1.05, 1.75); add(cab, paint, 0, 1.75, -0.6);
    const gl = new THREE.SphereGeometry(1.0, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55); gl.scale(1.02, 0.95, 1.2); gl.rotateX(-1.1); add(gl, glassM, 0, 1.95, -1.55);
    const boom = new THREE.CylinderGeometry(0.22, 0.42, 5.6, 10); boom.rotateX(Math.PI / 2); add(boom, paint, 0, 2.1, 3.3);
    add(new THREE.BoxGeometry(0.12, 1.3, 0.9), paint, 0, 2.6, 5.9); add(new THREE.BoxGeometry(1.6, 0.08, 0.5), paint, 0, 2.15, 5.3); add(new THREE.BoxGeometry(0.13, 0.35, 0.6), MM('red'), 0, 3.15, 5.95);
    add(new THREE.CylinderGeometry(0.35, 0.45, 0.5, 10), MM('dark'), 0, 3.05, -0.3); add(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 6), MM('chrome'), 0, 3.4, -0.3);
    const rot = new THREE.Group(); rot.position.set(0, 3.65, -0.3); body.add(rot); for (let i = 0; i < 4; i++) { const bl = add(new THREE.BoxGeometry(0.3, 0.05, D.span / 2), MM('dark'), 0, 0, 0, rot); bl.geometry.translate(0, 0, D.span / 4); bl.rotation.y = i * Math.PI / 2; }
    const tr = new THREE.Group(); tr.position.set(0.18, 2.6, 6.1); body.add(tr); for (let i = 0; i < 2; i++) { const bl = add(new THREE.BoxGeometry(0.04, 1.3, 0.14), MM('dark'), 0, 0, 0, tr); bl.rotation.x = i * Math.PI / 2; }
    lights.rotor = rot; lights.tailRotor = tr;
    for (const s of [-1, 1]) { const sk = new THREE.CylinderGeometry(0.06, 0.06, 3.6, 6); sk.rotateX(Math.PI / 2); add(sk, MM('dark'), s * 0.95, 0.08, -0.5); for (const z of [-1.5, 0.5]) add(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 6), MM('dark'), s * 0.8, 0.45, z).rotation.z = s * 0.35; }
    for (const s of [-1, 1]) { const p = add(new THREE.PlaneGeometry(1.6, 0.32), label('الجبهة', '#1d3a5a', '#ffffff'), s * 1.16, 1.6, 0.2); p.rotation.y = s * Math.PI / 2; }
    lights.head.push(add(new THREE.SphereGeometry(0.1, 8, 6), MM('head').clone(), 0, 0.9, -2.5)); lights.tail.push(add(new THREE.SphereGeometry(0.08, 8, 6), MM('tail').clone(), 0, 3.3, 6.0));
  } else if (D.kind === 'plane') {
    // بدن انسيابي، جناحان عاليان بدعامات، ذيل عمودي وأفقي، مروحة أمامية، قمرة زجاج، وعجلات ثابتة
    const fus = new THREE.CylinderGeometry(0.62, 0.34, L * 0.78, 14, 1); fus.rotateX(Math.PI / 2); add(fus, paint, 0, 1.25, 0.35);
    const nose = new THREE.CylinderGeometry(0.42, 0.62, 1.4, 14); nose.rotateX(Math.PI / 2); add(nose, paint, 0, 1.25, -L * 0.39 - 0.35);
    const spin = new THREE.SphereGeometry(0.22, 10, 8); add(spin, MM('chrome'), 0, 1.25, -L / 2 - 0.2);
    const prop = new THREE.Group(); prop.position.set(0, 1.25, -L / 2 - 0.28); body.add(prop); for (const a of [0, Math.PI]) { const bl = add(new THREE.BoxGeometry(0.16, 1.05, 0.04), MM('dark'), 0, 0, 0, prop); bl.position.y = Math.cos(a) * 0.55; }
    lights.prop = prop;
    add(roundBox(1.12, 0.62, 1.9, 0.18), glassM, 0, 1.78, -1.4); // القمرة
    add(new THREE.BoxGeometry(D.span, 0.14, 1.55), paint, 0, 2.18, -1.0); // الجناح
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.35, 0.15, 1.58), MM('red'), s * (D.span / 2 - 0.18), 2.18, -1.0); const st = add(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 6), MM('dark'), s * 1.6, 1.4, -0.9); st.rotation.z = s * 1.0; }
    add(new THREE.BoxGeometry(3.6, 0.1, 1.0), paint, 0, 1.45, L / 2 - 0.4); // الذيل الأفقي
    add(new THREE.BoxGeometry(0.1, 1.5, 1.2), paint, 0, 2.1, L / 2 - 0.5); add(new THREE.BoxGeometry(0.11, 0.3, 1.0), MM('red'), 0, 2.7, L / 2 - 0.45);
    for (const s of [-1, 1]) { const p = add(new THREE.PlaneGeometry(2.2, 0.36), label('الرافدين', '#1d3a5a', '#ffffff'), s * 0.6, 1.25, 0.9); p.rotation.y = s * Math.PI / 2; }
    lights.head.push(add(new THREE.SphereGeometry(0.08, 8, 6), MM('head').clone(), -D.span / 2 + 0.2, 2.2, -1.8)); lights.tail.push(add(new THREE.SphereGeometry(0.08, 8, 6), MM('tail').clone(), D.span / 2 - 0.2, 2.2, -1.8));
    for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), MM('dark'), s * 0.9, 0.55, -0.6).rotation.z = s * 0.6;
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), MM('dark'), 0, 0.5, -L / 2 + 0.7);
    wheel(-1.25, -0.6, 0.3, 0.16, false); wheel(1.25, -0.6, 0.3, 0.16, false); wheel(0, -L / 2 + 0.7, 0.24, 0.12, true);
  } else {
    // زورق: بدن مدوّر مستدق للأمام
    const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(Math.pow(Math.sin(t * Math.PI), 0.7) * W / 2 + 0.02, (t - 0.5) * L)); }
    const g = new THREE.LatheGeometry(pts, 12, Math.PI, Math.PI); g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); g.scale(1, (H * 0.6) / (W / 2), 1);
    const hull = add(g, type === 'balam' ? MM('wood') : paint, 0, H * 0.55, 0); hull.material.side = THREE.DoubleSide;
    add(new THREE.BoxGeometry(W * 0.86, 0.05, L * 0.7), type === 'balam' ? MM('woodD') : MM('white'), 0, H * 0.25, 0.1);
    if (type === 'balam') { for (const z of [-1.2, 0.3, 1.5]) add(new THREE.BoxGeometry(W * 0.8, 0.05, 0.25), MM('woodD'), 0, H * 0.48, z); }
    if (type !== 'balam') { add(roundBox(1.0, 0.45, 0.4, 0.06), MM('dark'), 0, H * 0.45, L / 2 - 0.2); add(roundBox(0.7, 0.35, 0.55, 0.06), MM('dark'), 0, H * 0.48, -0.4); add(new THREE.BoxGeometry(W * 0.75, 0.45, 0.04), glassM, 0, H * 0.85, -0.9).rotation.x = -0.4; }
    if (type === 'fishboat') { add(roundBox(1.5, 1.1, 1.6, 0.06), MM('white'), 0, H * 0.65 + 0.4, 0.6); add(new THREE.BoxGeometry(1.4, 0.5, 0.05), glassM, 0, H * 0.65 + 0.65, -0.21); }
    add(roundBox(0.32, 0.6, 0.35, 0.05), MM('dark'), 0, H * 0.5, L / 2 + 0.05); // محرّك خارجي
    lights.head.push(add(new THREE.SphereGeometry(0.06, 8, 6), MM('head').clone(), 0, H * 0.75, -L / 2 + 0.3));
  }
  // نيون
  if (mods && mods.neon && D.kind !== 'boat') { const n = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.95, L * 0.85), new THREE.MeshBasicMaterial({ color: mods.neonC || 0x30e0ff, transparent: true, opacity: 0.55, depthWrite: false })); n.rotation.x = -Math.PI / 2; n.position.y = 0.03; root.add(n); }
  return { root, body, wheels, lights, paint };
}

// ===== المدير =====
export class Vehicles {
  constructor(game) { this.g = game; this.list = []; this.drive = null; this.steal = null; this.S = this.load(); }
  load() { try { return Object.assign({ cars: [], thefts: 0 }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { cars: [], thefts: 0 }; } }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { } }
  get Q() { return this.g.Q; }
  spawn(type, x, z, yaw, o = {}) {
    const D = VT[type], color = o.color ?? D.cols[Math.floor(Math.random() * D.cols.length)], mods = o.mods || {};
    const V = { type, D, x, z, y: 0, yaw, speed: 0, side: 0, steer: 0, fuel: o.fuel ?? 0.55 + Math.random() * 0.4, temp: o.temp || null, hp: D.hp * (1 + (mods.armor || 0) * 0.3), maxHp: D.hp * (1 + (mods.armor || 0) * 0.3), color, mods, owned: !!o.owned, locked: !o.owned && D.kind === 'car' && Math.random() < 0.75, slot: o.slot, rot: 0, pitch: 0, roll: 0, dead: false, siren: false, smokeT: 0, fireT: 0, alarm: 0 };
    V.m = buildVehicle(type, color, mods, this.Q); V.m.root.userData.noProbe = true; this.g.scene.add(V.m.root); V.stage = 0;
    V.y = this.ground(V, x, z); this.mkBoxes(V); this.place(V); this.list.push(V); this.applyModel(V); return V;
  }
  remove(V) { V.removed = true; this.g.scene.remove(V.m.root); this.list = this.list.filter(o => o !== V); this.unbox(V); }
  // ===== جسم صلب: صندوق الهيكل السفلي (الكبّوت والصندوق) + صندوق القمرة (السقف) — تنصعد وتوقف فوگها =====
  mkBoxes(V) {
    const D = V.D, L = D.L, W = D.W, H = D.H, t = V.type; if (D.kind === 'boat') { V.boxes = []; return; }
    const big = ['minibus', 'ambulance', 'van'].includes(t), B = [];
    if (D.kind === 'plane') B.push({ oz: 0.3, hl: L / 2 - 0.5, hw: 0.7, h0: 0.55, h1: 2.3 });
    else if (D.kind === 'heli') B.push({ oz: -0.4, hl: 2.0, hw: 1.1, h0: 0.5, h1: 2.9 });
    else if (D.kind === 'bike') B.push({ oz: 0, hl: L / 2, hw: W / 2, h0: 0.25, h1: H * 0.85 });
    else if (D.kind === 'tuk') B.push({ oz: 0, hl: L / 2, hw: W / 2, h0: 0.2, h1: H });
    else if (D.truck) { B.push({ oz: 0, hl: L / 2, hw: W / 2, h0: 0.3, h1: 1.35 }); B.push({ oz: -(L / 2 - 1.1), hl: 1.1, hw: W / 2, h0: 1.3, h1: H - 0.6 }); B.push({ oz: 1.15, hl: (L - 2.5) / 2, hw: W / 2 + 0.05, h0: 1.3, h1: H }); }
    else { const cabL = t === 'pickup' ? L * 0.38 : big ? L * 0.82 : t === 'sport' ? L * 0.42 : L * 0.52, cabZ = t === 'pickup' ? -L * 0.12 : big ? L * 0.05 : L * 0.04, bh = H * (t === 'sport' ? 0.55 : big ? 0.45 : 0.56);
      B.push({ oz: 0, hl: L / 2 - 0.05, hw: W / 2 - 0.04, h0: 0.22, h1: bh }); B.push({ oz: cabZ, hl: cabL / 2, hw: W * 0.45, h0: bh - 0.05, h1: H }); }
    V.boxes = B.map(b => ({ ...b, ref: V, x: V.x, z: V.z, fx: 0, fz: -1, y0: 0, y1: 1, br: Math.hypot(b.hl, b.hw) }));
    const w = this.g.world; if (w && w.dyn) for (const b of V.boxes) w.dyn.push(b);
  }
  unbox(V) { const w = this.g.world; if (w && w.dyn && V.boxes) w.dyn = w.dyn.filter(b => b.ref !== V); }
  syncBoxes(V) {
    if (!V.boxes) return; const fx = -Math.sin(V.yaw), fz = -Math.cos(V.yaw), dead = V.dead ? 0.82 : 1;
    for (const b of V.boxes) { b.fx = fx; b.fz = fz; b.x = V.x - fx * b.oz; b.z = V.z - fz * b.oz; b.y0 = V.y + b.h0 * dead; b.y1 = V.y + b.h1 * dead; b.off = V === this.drive || V.removed; }
  }
  // ===== مجسّم جاهز بدل الهيكل المرسوم =====
  async applyModel(V, wreck) {
    const L = wreck ? ['psx_wreck'] : MODEL[V.type]; if (!L) return; await Assets.ready(); const ok = L.filter(id => Assets.has(id)); if (!ok.length) return;
    const id = wreck ? 'psx_wreck' : (V.modelId && ok.includes(V.modelId) ? V.modelId : (V.modelId = ok[Math.floor(Math.random() * ok.length)]));
    let o; try { o = await Assets.model(id); } catch (e) { return; } if (V.removed) return;
    o.rotation.y = Math.PI; o.updateMatrixWorld(true); let bb = new THREE.Box3().setFromObject(o); const sz = bb.getSize(new THREE.Vector3()), k = V.D.L / Math.max(sz.z, 0.01);
    o.scale.setScalar(k); o.updateMatrixWorld(true); bb = new THREE.Box3().setFromObject(o); const c = bb.getCenter(new THREE.Vector3()); o.position.set(-c.x, -bb.min.y + (V.D.kind === 'car' ? 0 : 0), -c.z);
    const col = new THREE.Color(V.color).lerp(new THREE.Color(0xffffff), 0.28);
    o.traverse(m => { if (!m.isMesh) return; m.material = m.material.clone(); if (TINT[id] && !wreck) m.material.color.copy(col); m.material.roughness = 0.45; m.material.metalness = 0.25; m.material.side = THREE.FrontSide; m.castShadow = true; m.receiveShadow = true; m.userData.carModel = true; });
    // نخفي الهيكل المرسوم والعجلات (المجسّم بيه عجلات)، ونخلّي الأضوية والصفّارة
    const keep = new Set([...V.m.lights.head, ...V.m.lights.tail, ...V.m.lights.siren]);
    if (V.model) V.m.body.remove(V.model);
    V.procHidden = []; V.m.root.traverse(m => { if (m.isMesh && !keep.has(m) && !m.userData.carModel && m.visible) { m.visible = false; V.procHidden.push(m); } }); V.fpvLook = false;
    V.m.body.add(o); V.model = o; V.modelK = k; o.updateMatrixWorld(true);
    if (!wreck) this.fitLights(V, o);
  }
  // ضوء حقيقي: مصباحا سيّارتك يرميان ضوءاً على الشارع بالليل، وصفّارة أقرب سيّارة شرطة تلوّن ما حولها (ضوءان فقط حفاظاً على السرعة)
  dynLights(night, me) {
    const S = this.g.scene; if (!this.beam) { this.beam = new THREE.SpotLight(0xfff0d8, 0, 42, 0.52, 0.55, 1.4); this.beam.castShadow = false; S.add(this.beam, this.beam.target); this.sirL = new THREE.PointLight(0xff2020, 0, 16, 1.6); S.add(this.sirL); }
    const V = this.drive, B = this.beam;
    if (V && night > 0.12 && V.D.kind !== 'boat' && !(V.headBroken && V.stage >= 9)) { const [fx, fz] = this.fwd(V); B.position.set(V.x + fx * V.D.L * 0.5, V.y + 0.85, V.z + fz * V.D.L * 0.5); B.target.position.set(V.x + fx * 22, V.y - 0.6, V.z + fz * 22); B.intensity = Math.min(1, night * 1.5) * (V.headBroken ? 30 : 55); } else B.intensity = 0;
    let best = null, bd = 45; for (const C of this.list) { if (!C.siren || C.dead) continue; const d = Math.hypot(C.x - me.pos[0], C.z - me.pos[2]); if (d < bd) { bd = d; best = C; } }
    const L = this.sirL; if (best) { const ph = Math.floor(this.t * 6) % 2; L.color.setHex(ph ? 0x2a50ff : 0xff2020); L.position.set(best.x, best.y + (best.D.H || 1.5) + 0.6, best.z); L.intensity = 6 + night * 14; } else L.intensity = 0;
  }
  // المصابيح على سطح المجسّم نفسه (شعاع يلگى الواجهة والمؤخّرة) — بدل صناديق تطلع منه — والصفّارة على السقف
  fitLights(V, o) {
    const D = V.D, rc = new THREE.Raycaster(), hits = [], inv = new THREE.Matrix4().copy(V.m.body.matrixWorld).invert(), bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new THREE.Vector3());
    const toLocal = p => p.clone().applyMatrix4(inv), W0 = V.m.body.matrixWorld;
    const cast = (lx, ly, lz, dx, dy, dz) => { const org = new THREE.Vector3(lx, ly, lz).applyMatrix4(W0), dir = new THREE.Vector3(dx, dy, dz).transformDirection(W0); rc.set(org, dir); rc.far = 12; hits.length = 0; rc.intersectObject(o, true, hits); return hits[0] ? toLocal(hits[0].point) : null; };
    const yl = bb.min.y - V.m.body.getWorldPosition(new THREE.Vector3()).y, H = sz.y, place = (m, s, front) => { const x = s * Math.min(D.W / 2 - 0.28, sz.x / 2 - 0.25), y = yl + H * (front ? 0.47 : 0.55); const p = cast(x, y, front ? -D.L : D.L, 0, 0, front ? 1 : -1); m.position.set(x, y, p ? p.z + (front ? -0.015 : 0.015) : (front ? -D.L / 2 : D.L / 2)); m.scale.set(1, 1, 0.3); m.material.transparent = false; m.material.opacity = 1; m.visible = false; }; // الصندوق مخفي: الضوء يطلع من مصباح المجسّم نفسه (توهّج فانوس)
    V.m.lights.head.forEach((m, i) => place(m, i ? 1 : -1, true)); V.m.lights.tail.forEach((m, i) => place(m, i ? 1 : -1, false));
    if (V.m.lights.siren.length) { const top = cast(0, yl + H + 2, -0.05, 0, -1, 0), ty = top ? top.y : yl + H; V.m.lights.siren.forEach((m, i) => { m.position.set(i ? 0.24 : -0.24, ty + 0.075, top ? top.z : 0); m.material.transparent = false; m.material.opacity = 1; m.visible = true; });
      if (!V.m.sirenBar) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.3), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5 })); b.position.set(0, ty + 0.01, top ? top.z : 0); b.userData.carModel = true; V.m.body.add(b); V.m.sirenBar = b; } }
    this.mkGlows(V);
  }
  mkGlows(V) {
    if (V.glows) for (const s of V.glows.all) s.parent && s.parent.remove(s);
    const G = { head: [], tail: [], siren: [], core: [], all: [] }, add = (m, col, k, list) => { const s = glowSprite(col); s.position.copy(m.position); s.position.z += m.position.z < 0 ? -0.04 : 0.04; s.userData.k = k; m.parent.add(s); list.push(s); G.all.push(s); if (list !== G.siren) { const c = glowSprite(list === G.head ? 0xffffff : 0xff6050); c.position.copy(s.position); c.userData.of = s; m.parent.add(c); G.core.push(c); G.all.push(c); } };
    for (const m of V.m.lights.head) add(m, 0xfff0d0, 1.1, G.head); for (const m of V.m.lights.tail) add(m, 0xff2a1a, 0.7, G.tail);
    V.m.lights.siren.forEach((m, i) => add(m, i ? 0x2a5aff : 0xff2a2a, 1.6, G.siren)); V.glows = G;
  }
  // ===== الضرر الواقعي: انبعاج بمكان الصدمة، قطع تطير، زجاج يتكسّر، ثم دخان ثم نار ثم انفجار =====
  dent(V, wx, wz, imp) {
    const s = Math.min(1, (imp - 3) / 16); if (s <= 0 || V.dead) return; V.dents = (V.dents || 0) + 1; if (V.dents > 18) return;
    const c = Math.cos(V.yaw), sn = Math.sin(V.yaw); let lx = wx * c - wz * sn, lz = wx * sn + wz * c; const n = Math.hypot(lx, lz) || 1; lx /= n; lz /= n;
    const D = V.D, t = Math.min(D.W / 2 / Math.max(1e-3, Math.abs(lx)), D.L / 2 / Math.max(1e-3, Math.abs(lz))), px = lx * t, pz = lz * t, py = (D.H || 1.4) * (0.35 + Math.random() * 0.25);
    V.m.root.updateMatrixWorld(true); const P = new THREE.Vector3(px, py, pz).applyMatrix4(V.m.root.matrixWorld), dirW = new THREE.Vector3(-wx, 0, -wz).normalize();
    const R = 0.75 + s * 0.9, depth = 0.06 + s * 0.32, tmp = new THREE.Vector3(), Pl = new THREE.Vector3(), Dl = new THREE.Vector3();
    V.m.root.traverse(m => {
      if (!m.isMesh || !m.visible || !m.geometry || !m.geometry.attributes.position) return; if (V.m.lights.head.includes(m) || V.m.lights.tail.includes(m)) return;
      if (!m.userData.own) { m.geometry = m.geometry.clone(); m.userData.own = true; }
      const inv = new THREE.Matrix4().copy(m.matrixWorld).invert(); Pl.copy(P).applyMatrix4(inv); const sc = new THREE.Vector3().setFromMatrixScale(m.matrixWorld), sl = 1 / Math.max(1e-4, (sc.x + sc.y + sc.z) / 3);
      Dl.copy(dirW).transformDirection(inv); const A = m.geometry.attributes.position; let ch = false;
      for (let i = 0; i < A.count; i++) { tmp.fromBufferAttribute(A, i); const d = tmp.distanceTo(Pl) / sl; if (d > R) continue; const f = Math.pow(1 - d / R, 1.6) * depth * sl * (0.75 + Math.random() * 0.5); tmp.addScaledVector(Dl, f); tmp.y -= f * 0.25; A.setXYZ(i, tmp.x, tmp.y, tmp.z); ch = true; }
      if (ch) { A.needsUpdate = true; m.geometry.computeVertexNormals(); fixNormals(m.geometry); m.geometry.computeBoundingSphere(); }
    });
    // الهيكل يصير أوسخ وأغمق كلما زاد الضرر

    // قطع تطير (شظايا صبغ، بلاستك، كروم)، وزجاج يتكسّر أوّل ما ينزل الهيكل تحت 70%
    if (imp > 7) this.debris(P, dirW.clone().negate(), 2 + Math.floor(s * 5), V.color, false);

  }
  debris(P, dir, n, color, glass, size) {
    const S = this.g.scene; this.deb = this.deb || []; const m = glass ? (this.glassM || (this.glassM = new THREE.MeshStandardMaterial({ color: 0xbfe0f0, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.6 }))) : new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.4 });
    for (let i = 0; i < n; i++) {
      const g = size ? new THREE.BoxGeometry(...size) : glass ? new THREE.TetrahedronGeometry(0.03 + Math.random() * 0.05) : new THREE.BoxGeometry(0.1 + Math.random() * 0.35, 0.02 + Math.random() * 0.04, 0.08 + Math.random() * 0.25);
      const o = new THREE.Mesh(g, m); o.position.copy(P); o.castShadow = !glass; o.userData.noProbe = true; S.add(o);
      const sp = glass ? 2 + Math.random() * 3 : 3 + Math.random() * 4; this.deb.push({ o, v: [dir.x * sp + (Math.random() - 0.5) * 3, 2 + Math.random() * 3, dir.z * sp + (Math.random() - 0.5) * 3], r: [Math.random() * 9, Math.random() * 9], t: 0, life: glass ? 5 : 25 });
    }
    while (this.deb.length > 140) { const d = this.deb.shift(); S.remove(d.o); }
  }
  stepDebris(dt) {
    if (!this.deb) return; const W = this.g.world;
    for (let i = this.deb.length - 1; i >= 0; i--) { const d = this.deb[i], o = d.o; d.t += dt; if (d.t > d.life) { this.g.scene.remove(o); this.deb.splice(i, 1); continue; } if (d.rest) continue;
      d.v[1] -= 15 * dt; o.position.x += d.v[0] * dt; o.position.y += d.v[1] * dt; o.position.z += d.v[2] * dt; o.rotation.x += d.r[0] * dt; o.rotation.z += d.r[1] * dt;
      const g = W.ray(o.position.x, o.position.y + 0.5, o.position.z, 0, -1, 0, 0.6, 6); if (g && d.v[1] < 0) { o.position.y = o.position.y + 0.5 - g.t + 0.01; d.v[1] *= -0.3; d.v[0] *= 0.55; d.v[2] *= 0.55; d.r[0] *= 0.5; d.r[1] *= 0.5; if (Math.abs(d.v[1]) < 0.6) { d.rest = true; o.rotation.x = 0; o.rotation.z = 0; } } }
  }
  start() {
    this.stop();
    // ما نوزّع سيارات بالخريطة حالياً (تنضاف لمّا تتوسّع الخريطة) — بس سياراتك المحفوظة بكراج أبو جاسم
    this.S.cars.forEach((c, k) => this.spawn(c.type, 124.5 + k * 4.2, 1.5, 0, { color: c.color, mods: c.mods, owned: true, slot: k, fuel: c.fuel ?? 1 }));
  }
  // ماطور قريب من مكان رسبونك (للأزقّة الضيّقة): يظهر جنبك أوّل ما تنزل، وكل ما ترجع للحياة وهو بعيد أو محترق ينقل جنبك
  homeBike(me) {
    const was = this.wasAlive; this.wasAlive = me.alive; if (!me.alive || (was && this.bikeV && !this.bikeV.removed)) return; if (me.inVeh || !this.g.world || !this.g.lobby || (this.g.interiors && this.g.interiors.cur)) { this.wasAlive = false; return; }
    const B = this.bikeV; if (B && !B.removed && this.list.includes(B) && !B.dead && B !== this.drive && Math.hypot(B.x - me.pos[0], B.z - me.pos[2]) < 40) return;
    if (B && !B.removed && B !== this.drive) this.remove(B);
    const W = this.g.world, yaw = me.yaw || 0; for (const r of [3, 4.5, 6, 8]) for (let a = 0; a < 12; a++) { const an = yaw + Math.PI / 2 + a / 12 * Math.PI * 2, x = me.pos[0] - Math.sin(an) * r, z = me.pos[2] - Math.cos(an) * r;
      if (waterAt(W, x, z) !== null || W.overlap(x, me.pos[1] + 0.3, z, 1.1, 1.0) || Math.abs((W.groundBelow(x, me.pos[1] + 1, z, 0.3, 3) ?? -9) - me.pos[1]) > 0.4) continue;
      const V = this.spawn('bike', x, z, yaw, { fuel: 1, color: 0xc01a1a }); V.locked = false; V.homeBike = true; this.bikeV = V; return; }
  }
  // وضع التجربة: مركبة قدّامك (والزورق بأقرب ماي)
  spawnNear(type) {
    const me = this.g.mp; if (!me) return 'لا يوجد لاعب'; const D = VT[type], yaw = me.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (D.kind === 'boat') {
      for (let r = 4; r < 60; r += 2) for (let a = 0; a < 16; a++) { const an = yaw + a / 16 * Math.PI * 2, x = me.pos[0] - Math.sin(an) * r, z = me.pos[2] - Math.cos(an) * r; const V0 = { D, y: 0 }; if (waterAt(this.g.world, x, z) !== null && !this.blocked({ ...V0, x, z, yaw: an }, x, z, an)) { this.spawn(type, x, z, an, { temp: 'test', fuel: 1 }); return 'ظهر ' + D.name + ' في الماء القريب'; } }
      return 'لا يوجد ماءٌ قريب — اقترب من النهر أو البحيرة';
    }
    const x = me.pos[0] + fx * (D.L / 2 + 2.5), z = me.pos[2] + fz * (D.L / 2 + 2.5);
    const V = this.spawn(type, x, z, yaw, { temp: 'test', fuel: 1 }); V.locked = false; return 'ظهرت ' + D.name + ' أمامك';
  }
  // مركبة مؤقّتة (سباق/إيجار): تختفي لمّا تبتعد عنها
  spawnTemp(type, x, z, yaw, tag, o = {}) { const V = this.spawn(type, x, z, yaw, { temp: tag, fuel: 1, ...o }); V.locked = false; return V; }
  removeTemp(tag) { for (const V of this.list.slice()) if (V.temp === tag && V !== this.drive) this.remove(V); }
  // شراء من المعرض: تنحفظ بالكراج وتطلع قدّام المعرض
  buy(type, color) {
    const p = PRICE[type]; if (!p) return 'غير معروضة للبيع'; if (this.S.cars.length >= 3) return 'كراجك ممتلئ (3 سيارات) — بِع أو احرق واحدة أولاً';
    if (!Economy.spend(p)) return 'تحتاج ' + fmtIQD(p);
    const V = this.spawn(type, 178 + (this.S.cars.length - 1) * 5, 11.2, Math.PI / 2, { color, owned: true, fuel: 1 }); V.locked = false; V.slot = this.S.cars.length; this.S.cars.push({}); this.persist(V);
    return 'مبروك! اشتريت ' + VT[type].name + ' — تجدها أمام المعرض، وتُحفظ في الكراج';
  }
  refuelCost(V) { return Math.max(250, Math.round((1 - V.fuel) * 100 * FUEL_L * 1000 / 250) * 250); }
  refuel(V) { const c = this.refuelCost(V); if (V.fuel > 0.97) return 'الخزّان ممتلئ'; if (!Economy.spend(c)) return 'تحتاج ' + fmtIQD(c); V.fuel = 1; this.persist(V); Audio.play('ui'); return '⛽ تمّت التعبئة — ' + fmtIQD(c); }
  stop() { if (this.beam) { this.g.scene.remove(this.beam, this.beam.target, this.sirL); this.beam = null; } if (this.drive) this.exit(true); for (const V of this.list) { V.removed = true; this.g.scene.remove(V.m.root); } this.list = []; if (this.g.world) this.g.world.dyn = []; Audio.engineStop(); this.steal = null; }
  // ارتفاع الأرض تحت نقطة (أو سطح الماي للزوارق)
  ground(V, x, z) {
    if (V.D.kind === 'boat') { const w = waterAt(this.g.world, x, z); return (w ?? -0.9) - 0.12; }
    if (V.D.kind === 'plane' || V.D.kind === 'heli') { const y0 = (V.y || 0) + 1.5, h = this.g.world.ray(x, y0, z, 0, -1, 0, 700, 6); return h ? y0 - h.t : -60; }
    const h = this.g.world.ray(x, (V.y || 0) + 1.2, z, 0, -1, 0, 6, 6); return h ? (V.y || 0) + 1.2 - h.t : V.y || 0;
  }
  fwd(V) { return [-Math.sin(V.yaw), -Math.cos(V.yaw)]; }
  // يتصادم؟ نفحص 3 دوائر على طول المركبة
  blocked(V, x, z, yaw) {
    const D = V.D, fx = -Math.sin(yaw), fz = -Math.cos(yaw), r = Math.min(D.W / 2, 1.05) * 0.95, n = D.L > 3 ? 3 : 2, w = this.g.world;
    for (let i = 0; i < n; i++) {
      const k = n === 3 ? (i - 1) * (D.L / 2 - r) : (i - 0.5) * (D.L / 2), px = x + fx * k, pz = z + fz * k;
      if (D.kind === 'boat') { const wy = waterAt(w, px, pz); if (wy === null) return true; if (w.overlap(px, wy - 0.35, pz, r, 0.8, 68)) return true; }
      else if (w.overlap(px, V.y + 0.3, pz, r, Math.min(1.6, D.H - 0.3), 68)) return true;
      for (const O of this.list) if (O !== V && Math.hypot(O.x - px, O.z - pz) < r + Math.min(O.D.W / 2, 1) && Math.abs(O.y - V.y) < 1.5 && this.near(O, px, pz, r)) return O;
    }
    return false;
  }
  near(O, px, pz, r) { const fx = -Math.sin(O.yaw), fz = -Math.cos(O.yaw), dx = px - O.x, dz = pz - O.z, a = dx * fx + dz * fz, b = -dx * fz + dz * fx; return Math.abs(a) < O.D.L / 2 + r && Math.abs(b) < O.D.W / 2 + r; }
  place(V) {
    const R = V.m.root; R.position.set(V.x, V.y, V.z); R.rotation.set(V.pitch, V.yaw, V.roll, 'YXZ');
  }
  // زمّور حقيقي: نغمتان (مثل بوق السيّارات الحقيقي) بفلتر رنين، يستمرّ طول ما تضغط
  hornStart(V) {
    const A = Audio, c = A.ctx; if (!c) return; this.hornStop(); const D = V.D, f = D.kind === 'bike' || D.kind === 'tuk' ? 560 : D.truck ? 185 : 415, t = c.currentTime;
    const o = A.out ? A.out([V.x, V.y + 1, V.z], 0.75, 4, 90) : c.destination, g = c.createGain(), bp = c.createBiquadFilter(), ws = c.createWaveShaper();
    const cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 2.4); } ws.curve = cv;
    bp.type = 'bandpass'; bp.frequency.value = f * 2.2; bp.Q.value = 0.9; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.34, t + 0.025);
    const os = [f, f * 1.25].map((fr, i) => { const x = c.createOscillator(); x.type = 'sawtooth'; x.frequency.value = fr; x.detune.value = i ? 6 : -4; x.connect(ws); x.start(t); return x; });
    ws.connect(bp); bp.connect(g); g.connect(o); this.hornN = { os, g, o }; this.hornT0 = this.t;
  }
  hornStop() { const H = this.hornN; if (!H) return; const c = Audio.ctx, t = c.currentTime, min = Math.max(0, 0.22 - (this.t - (this.hornT0 || 0))); H.g.gain.setTargetAtTime(0.0001, t + min, 0.03); H.os.forEach(x => x.stop(t + min + 0.25)); this.hornN = null; }
  // ===== التحكّم =====
  // مثل ببجي: أسهم التوجيه يسار، البنزين والفرامل/الرجوع يمين — ولوحة المفاتيح W/S/A/D، المسافة فرامل يد، Shift نيترو، H منبّه
  input(I) {
    if (!this.drive) return; const c = v => Math.max(-1, Math.min(1, v));
    this.inp = { thr: c((I.held('vGas') ? 1 : 0) - (I.held('vBrk') ? 1 : 0) + I.mz), steer: c((I.held('vR') ? 1 : 0) - (I.held('vL') ? 1 : 0) + I.mx), brake: I.held('jump') || I.held('vHand'), horn: I.held('vHorn') || I.held('horn'), boost: I.held('vBoost') || I.held('walk') };
    this.look = I.held('vLook');
    if (I.take('vCam')) { this.fpv = !this.fpv; this.g.ui.toast(this.fpv ? 'منظور السائق' : 'منظور خارجي'); }
    if (I.take('vExit')) this.exit(false);
  }
  update(dt) {
    const g = this.g, me = g.mp; if (!me) return; this.stepDebris(dt);
    // تصليح ذاتي: أزرار السياقة (ومنها «نزول») تبقى ظاهرة ما دام اللاعب يسوق
    if (!!this.drive !== document.body.classList.contains('driving')) document.body.classList.toggle('driving', !!this.drive);
    if (this.drive && !me.alive) this.exit(true);
    this.homeBike(me);
    this.t = (this.t || 0) + dt; const night = g.weather && g.weather.cur ? Math.min(1, (g.weather.cur.night || 0) + (g.weather.cur.lamps > 1.5 ? 0.5 : 0)) : 0;
    const vr = (this.Q.view || 120) * 0.6;
    const stand = me.standOn && me.standOn.ref; // واقف فوگ مركبة؟
    for (const V of this.list) {
      const drv = V === this.drive, D = V.D;
      if (stand === V && !this.drive && V.lx !== undefined) this.carry(me, V, V.lx, V.lz, V.lyaw); // تحرّكت بره (المرور/الشرطة يسوقونها)
      const px = V.x, pz = V.z, pyaw = V.yaw;
      // المركبات البعيدة ما تنرسم (توفير)
      const vis = drv || Math.hypot(V.x - me.pos[0], V.z - me.pos[2]) < vr; if (V.m.root.visible !== vis) V.m.root.visible = vis;
      if (V.dead) { V.speed *= Math.pow(0.2, dt); if ((D.kind === 'plane' || D.kind === 'heli') && V.air) { const gy = this.ground(V, V.x, V.z); V.vy = (V.vy || 0) - 16 * dt; V.y += V.vy * dt; const [ax, az] = this.fwd(V); V.x += ax * V.speed * dt; V.z += az * V.speed * dt; if (V.y <= gy) { V.y = gy; V.air = false; V.vy = 0; if (g.fx) g.fx.explosion([V.x, V.y + 0.5, V.z], 'frag'); Audio.play('boom', [V.x, V.y, V.z]); } this.place(V); } }
      else if (drv) this.physics(V, dt, this.inp || {}); else if (V.npc) { /* المرور والشرطة: يسوقها citylife.js */ } else if (Math.abs(V.speed) > 0.05 || V.air) this.physics(V, dt, { thr: 0, steer: 0, brake: false });
      else if (D.kind === 'boat') { V.y = this.ground(V, V.x, V.z) + Math.sin(this.t * 1.3 + V.x) * 0.04; V.roll = Math.sin(this.t * 1.1 + V.z) * 0.03; this.place(V); }
      if (V.m.lights.rotor) { V.rpm = Math.max(0, Math.min(1, (V.rpm || 0) + ((drv && !V.dead && V.fuel > 0) || V.air ? 0.5 : -0.25) * dt)); V.m.lights.rotor.rotation.y += V.rpm * 28 * dt; V.m.lights.tailRotor.rotation.x += V.rpm * 50 * dt; }
      if (V.m.lights.prop) V.m.lights.prop.rotation.z += (V.dead ? 0 : 6 + (V.thrL || 0) * 55) * dt * (drv || V.air ? 1 : 0);
      this.syncBoxes(V);
      // اللي واقف فوگ السيارة يمشي وياها (ويلف وياها)
      if (stand === V && !this.drive) this.carry(me, V, px, pz, pyaw);
      V.lx = V.x; V.lz = V.z; V.lyaw = V.yaw;
      // درجات التكسّر
      const st = V.dead ? 10 : stageOf(V); if (st > (V.stage || 0)) { for (let k = (V.stage || 0) + 1; k <= st; k++) this.onStage(V, k); V.stage = st; } else if (st < (V.stage || 0)) V.stage = st;
      // الدواليب تدور وتتوجّه
      for (const w of V.m.wheels) { w.s.rotation.x -= V.speed * dt / w.r; w.g.rotation.y = w.front ? V.steer * 0.55 : 0; }
      // دخان ونار حسب الضرر
      const k = V.hp / V.maxHp, fx = g.fx;
      const sg = V.stage || 0, blk = sg >= 9, heavy = sg >= 8;
      if (!V.dead && sg >= 6 && fx && vis && (V.smokeT -= dt) <= 0) { V.smokeT = blk ? 0.05 : heavy ? 0.08 : 0.16; const [ex, ez] = this.fwd(V), p = [V.x + ex * V.D.L * 0.35, V.y + V.D.H * 0.6, V.z + ez * V.D.L * 0.35]; fx.alpha.add(p[0], p[1], p[2], (Math.random() - 0.5) * 0.4, 1 + Math.random(), (Math.random() - 0.5) * 0.4, 1.6, 0.4, 1.6, blk ? 0.12 : heavy ? 0.36 : 0.62, blk ? 0.12 : heavy ? 0.36 : 0.62, blk ? 0.12 : heavy ? 0.38 : 0.64, heavy ? 0.6 : 0.35, -0.3, 0.6); if (sg >= 10) fx.add.add(p[0], p[1] - 0.2, p[2], (Math.random() - 0.5) * 0.6, 1.2, (Math.random() - 0.5) * 0.6, 0.45, 0.6, 0.15, 1, 0.45, 0.1, 1, -1, 1); }
      if (!V.dead && sg >= 10 && D.kind !== 'boat') { V.hp -= dt * V.maxHp * 0.018; if (V.hp <= 0) this.explode(V); }
      // بقايا محترقة: نار ودخان أسود لمدّة بعد الانفجار
      if (V.dead && V.burnT > 0 && fx && vis) { V.burnT -= dt; if ((V.smokeT -= dt) <= 0) { V.smokeT = 0.06; const p = [V.x + (Math.random() - 0.5) * V.D.W, V.y + 0.6, V.z + (Math.random() - 0.5) * V.D.L * 0.6]; fx.alpha.add(p[0], p[1] + 0.6, p[2], (Math.random() - 0.5) * 0.4, 1.4, (Math.random() - 0.5) * 0.4, 2, 0.5, 2.2, 0.1, 0.1, 0.1, 0.55, -0.3, 0.6); if (V.burnT > 6) fx.add.add(p[0], p[1], p[2], (Math.random() - 0.5) * 0.6, 1.4, (Math.random() - 0.5) * 0.6, 0.6, 0.7, 0.15, 1, 0.45, 0.1, 1, -1, 1); } }
      // الأضوية بالليل، والسارينة
      const li = drv || V.alarm > 0 || (V.npc && Math.abs(V.speed) > 0.3) || V.siren ? 1 : 0, on = li && night > 0.12 ? 1 : 0;
      if (!V.glows && vis) this.mkGlows(V);
      if (V.glows) { const G = V.glows; G.head.forEach((s, i) => { const b = V.headBroken && i === 0 ? 0 : on * Math.min(1, night * 1.4); s.material.opacity = b * 0.9; s.scale.setScalar(0.3 + b * 0.6); s.visible = b > 0.01; });
        G.tail.forEach(s => { const br = drv && this.inp && (this.inp.brake || this.inp.thr < -0.1) && V.speed > 0.5 ? 1 : 0, b = Math.max(on * night * 0.7, br * 0.9); s.material.opacity = b * 0.8; s.scale.setScalar(0.2 + b * 0.28); s.visible = b > 0.01; });
        G.core.forEach(c => { const s = c.userData.of; c.visible = s.visible; c.material.opacity = Math.min(1, s.material.opacity * 1.3); c.scale.setScalar(s.scale.x * 0.32); });
        if (G.siren.length) { const ph = V.siren ? Math.floor(this.t * 6) % 2 : -1; G.siren.forEach((s, i) => { const b = ph === i ? 1 : 0; s.material.opacity = b; s.scale.setScalar(0.6 + b * (1.2 + night * 1.6)); s.visible = b > 0; }); } } for (const h of V.m.lights.head) h.material.emissiveIntensity = V.headBroken && h === V.m.lights.head[0] ? 0 : 0.3 + night * li * 2.5; for (const t of V.m.lights.tail) t.material.emissiveIntensity = 0.25 + (li ? 0.6 + (drv && this.inp && (this.inp.brake || this.inp.thr < -0.1) && V.speed > 0.5 ? 1.5 : 0) : 0);
      if (V.m.lights.siren.length) { const on = V.siren ? (Math.floor(this.t * 6) % 2) : -1; V.m.lights.siren[0].material.emissiveIntensity = on === 0 ? 3 : 0; V.m.lights.siren[1].material.emissiveIntensity = on === 1 ? 3 : 0; }
      if (V.alarm > 0) { V.alarm -= dt; if (Math.floor(V.alarm * 3) % 2 === 0) for (const h of V.m.lights.head) h.material.emissiveIntensity = 3; }
    }
    this.dynLights(night, me);
    // السرقة: كسر القفل يحتاج ثواني وأنت واگف جنب الباب
    if (this.steal) { const S = this.steal, V = S.V; if (Math.hypot(V.x - me.pos[0], V.z - me.pos[2]) > V.D.L / 2 + 2 || !me.alive) { this.steal = null; g.ui.toast('توقّفت محاولة فتح السيارة'); } else if ((S.t += dt) >= S.dur) { this.steal = null; V.locked = false; this.S.thefts++; this.save(); this.enter(V); if (g.city && g.city.on) g.city.onTheft(V); } }
    if (this.drive) this.follow(me, dt);
    // الكاميرا ترجع ورا المركبة إذا ما تحرّك النظر
    if (this.drive) { const V = this.drive; if (g.lookIdle > 0.9 && !this.look) g.yaw += angTo(g.yaw, V.yaw + (V.speed < -1 ? Math.PI : 0)) * Math.min(1, dt * 2.5); }
    // المركبات المؤقّتة (التجربة، الإيجار، السباق) تختفي إذا تركتها وابتعدت
    for (const V of this.list.slice()) if (V.temp && !V.keep && V !== this.drive && Math.hypot(V.x - me.pos[0], V.z - me.pos[2]) > (V.temp === 'test' ? 140 : 70)) this.remove(V);
    // الهود
    this.hud();
  }
  physics(V, dt, I) {
    if (V.D.kind === 'plane') return this.flight(V, dt, I);
    if (V.D.kind === 'heli') return this.heliFly(V, dt, I);
    const D = V.D, boat = D.kind === 'boat', g = this.g, bo = I.boost && I.thr > 0.1 && V.fuel > 0.02 && V.hp > 0 ? 1 : 0;
    const pw = POWER[V.stage || 0] || 1, md = (1 + (V.mods.engine || 0) * 0.1) * (bo ? 1.55 : 1) * pw, max = D.max * (1 + (V.mods.engine || 0) * 0.1) * (bo ? 1.22 : 1) * (0.5 + pw * 0.5);
    // الوقود: ينقص حسب الدواسة (النيترو يحرق أكثر)، وإذا خلص المحرّك ما يسحب
    if (V === this.drive && Math.abs(I.thr || 0) > 0.05 && V.fuel > 0) { V.fuel = Math.max(0, V.fuel - dt * Math.abs(I.thr) * (bo ? 2.8 : 1) / (boat ? 420 : 520)); if (V.fuel <= 0) { g.ui.toast('⛽ نفد الوقود! املأ الخزّان في محطة الوقود'); } }
    // المحرّك يتقطّع بالدرجات العالية
    if ((V.stage || 0) >= 8 && (V.sputT = (V.sputT || 0) - dt) <= 0) V.sputT = Math.random() < 0.25 * ((V.stage || 0) - 7) ? -0.35 : 0.6;
    V.boost = bo; const thr = V.hp <= 0 || V.fuel <= 0 || (this.freeze && V === this.drive) ? 0 : (I.thr || 0) * ((V.sputT || 0) < 0 ? 0.15 : 1), sgn = Math.sign(V.speed);
    // الدواسة والفرامل والرجوع
    if (thr > 0.05) V.speed += (V.speed < -0.5 ? D.acc * 2.4 : D.acc * md * (1 - Math.max(0, V.speed) / max)) * thr * dt;
    else if (thr < -0.05) V.speed += (V.speed > 0.5 ? -D.acc * 2.6 : -D.acc * 0.6 * (1 + V.speed / (max * 0.35))) * -thr * dt;
    V.speed -= sgn * (boat ? 1.2 : (V === this.drive && Math.abs(thr) < 0.05 ? 3.2 + Math.abs(V.speed) * 0.06 : 0.55 + Math.abs(V.speed) * 0.012)) * dt; // تترك الدوّاسة: تهدأ بسرعة (كبح المحرّك) if (Math.sign(V.speed) !== sgn && Math.abs(thr) < 0.05) V.speed = 0;
    if (I.brake) V.speed *= Math.pow(boat ? 0.5 : 0.25, dt);
    V.speed = Math.max(-max * 0.35, Math.min(max, V.speed));
    // التوجيه: يخف بالسرعة العالية، وبالفرامل اليدوية تنزلق (درفت)
    const st = (I.steer || 0) * (1 - Math.min(0.55, Math.abs(V.speed) / max * 0.6)); V.steer += (st - V.steer) * Math.min(1, dt * (Math.abs(st) < Math.abs(V.steer) ? 8 : 6.5));
    const turn = V.steer * (D.kind === 'bike' ? 1.15 : 1) * Math.min(1, Math.abs(V.speed) / 2.6) * (V.speed >= 0 ? 1 : -1) * (boat ? 0.6 : 1.55) / Math.max(1.6, D.L * 0.45);
    V.yaw -= turn * dt * (I.brake && !boat ? 1.6 : 1);
    V.side += (turn * Math.abs(V.speed) * (I.brake ? 0.55 : 0.12 / D.grip) - V.side) * Math.min(1, dt * (I.brake ? 2 : 5));
    const [fx, fz] = this.fwd(V), sx = -fz, sz = fx;
    let nx = V.x + (fx * V.speed + sx * V.side * 0.3) * dt, nz = V.z + (fz * V.speed + sz * V.side * 0.3) * dt;
    let hit = this.blocked(V, nx, nz, V.yaw);
    // كانت علگانة داخل شي من قبل (رسبنة أو صدمة قويّة)؟ نخلّيها تطلع بدل ما تبقى معلّقة
    if (hit && (V.inT = (V.inT || 0) + dt) > 0.25 && this.blocked(V, V.x, V.z, V.yaw)) hit = false; else if (!hit) V.inT = 0;
    if (hit) {
      // نحاول ننزلق على الجدار (محور واحد) وإلا نرتد
      const imp = Math.abs(V.speed);
      if (!this.blocked(V, nx, V.z, V.yaw)) { V.x = nx; V.speed *= 0.85; } else if (!this.blocked(V, V.x, nz, V.yaw)) { V.z = nz; V.speed *= 0.85; }
      else { // ما تنزلق: نجرّب نلفّها شويّة باتجاه المقود حتى تفلت من الجدار (بدل ما تبقى لاصقة)
        V.speed *= -0.2; V.side = 0; const ty = V.yaw - (Math.sign(V.steer) || 0) * 0.05; if (V.steer && !this.blocked(V, V.x, V.z, ty)) V.yaw = ty; }
      if (imp > 3 && !boat && (V.dentCd || 0) < this.t) { V.dentCd = this.t + 0.3; const sg = V.speed >= 0 ? 1 : -1; let hx = fx * sg, hz = fz * sg; if (typeof hit === 'object' && hit.x !== undefined) { hx = hit.x - V.x; hz = hit.z - V.z; this.dent(hit, V.x - hit.x, V.z - hit.z, imp); } this.dent(V, hx, hz, imp); }
      if (imp > 5 && (V.hitCd || 0) < this.t) { V.hitCd = this.t + 0.45; const d = (imp - 6) * (boat ? 1 : 1.15) / (1 + (V.mods.armor || 0) * 0.3); V.hp -= Math.max(0, d); Audio.play('crash', [V.x, V.y + 0.5, V.z], { k: Math.min(1, imp / 25) }); if (V === this.drive) { g.shake = Math.min(3, g.shake + imp * 0.06); if (imp > 14) { const me = g.mp; if (me && D.kind === 'bike') { this.exit(false, true); g.sim.damage(me, null, (imp - 10) * 3, 'fall', false); return; } } }
        if (typeof hit === 'object' && hit.speed !== undefined && V === this.drive && g.city) g.city.onCarHit(hit, imp);
        if (typeof hit === 'object' && hit.speed !== undefined) { const ax = hit.x - V.x, az = hit.z - V.z, an = Math.hypot(ax, az) || 1, side = (ax * -fz + az * fx) / an, mv = (hit.D.L * hit.D.W) / (V.D.L * V.D.W); hit.pvx = (hit.pvx || 0) + ax / an * imp * 0.55 / mv + fx * V.speed * 0.25; hit.pvz = (hit.pvz || 0) + az / an * imp * 0.55 / mv + fz * V.speed * 0.25; hit.spin = (hit.spin || 0) + side * imp * 0.09 / mv; V.spin = (V.spin || 0) - side * imp * 0.03; hit.speed *= 0.5; hit.hp -= d * 0.6; if (hit.alarm <= 0 && !hit.owned && !hit.npc && Math.random() < 0.6) this.alarm(hit); } }
      if (V.hp <= 0 && !V.dead) this.explode(V);
    } else { V.x = nx; V.z = nz; }
    // دفعة ودوران بعد الصدمة (مثل سان أندرياس): السيّارة المصدومة تنزاح وتلفّ ثم تهدأ
    if (V.spin) { V.yaw += V.spin * dt; V.spin *= Math.pow(0.08, dt); if (Math.abs(V.spin) < 0.02) V.spin = 0; }
    if (V.pvx || V.pvz) { const px = V.x + V.pvx * dt, pz = V.z + V.pvz * dt; if (!this.blocked(V, px, pz, V.yaw)) { V.x = px; V.z = pz; } else { V.pvx *= -0.3; V.pvz *= -0.3; } const k = Math.pow(0.12, dt); V.pvx *= k; V.pvz *= k; if (Math.hypot(V.pvx, V.pvz) < 0.1) V.pvx = V.pvz = 0; }
    // الأرض والميلان
    const gy = this.ground(V, V.x, V.z);
    if (boat) { V.y = gy + Math.sin(this.t * 2.2 + V.x) * 0.03; V.pitch = -Math.min(0.12, Math.max(0, V.speed) / max * 0.14) + Math.sin(this.t * 1.7) * 0.015; V.roll = -V.steer * Math.min(1, Math.abs(V.speed) / 8) * 0.12;
      if (Math.abs(V.speed) > 3 && g.fx && Math.random() < 0.6) { const p = [V.x - fx * D.L * 0.5, V.y + 0.1, V.z - fz * D.L * 0.5]; g.fx.alpha.add(p[0], p[1], p[2], (Math.random() - 0.5) * 1.2, 0.6, (Math.random() - 0.5) * 1.2, 0.9, 0.3, 1.2, 0.9, 0.95, 1, 0.55, 3, 1); } }
    else {
      if (gy > V.y + 0.45 && Math.abs(V.speed) > 0.1) { V.speed *= -0.2; } // درجة عالية: ما يصعد
      V.vy = (V.vy || 0) - 16 * dt; V.y += V.vy * dt; if (V.y <= gy) { if (V.vy < -8 && V === this.drive) { V.hp -= (-V.vy - 8) * 3; Audio.play('crash', [V.x, V.y, V.z], { k: 0.4 }); } V.y = gy; V.vy = 0; }
      const hf = this.ground(V, V.x + fx * D.L * 0.4, V.z + fz * D.L * 0.4), hb = this.ground(V, V.x - fx * D.L * 0.4, V.z - fz * D.L * 0.4);
      V.pitch += (Math.atan2(hf - hb, D.L * 0.8) * (fx * fx + fz * fz) - (thr > 0 ? 0.012 : thr < 0 ? -0.02 : 0) - V.pitch) * Math.min(1, dt * 8);
      V.roll += ((D.kind === 'bike' ? -V.steer * Math.min(1, Math.abs(V.speed) / 10) * 0.45 : V.steer * Math.min(1, Math.abs(V.speed) / 20) * 0.06) - V.roll) * Math.min(1, dt * 6);
      // مركبة برّية دخلت الماي: تغرق وتنطفي
      const w = waterAt(g.world, V.x, V.z); if (w !== null && V.y < w - 0.4) { V.speed *= Math.pow(0.15, dt); V.hp -= dt * 10; if (V === this.drive && V.y < w - 1.2) { g.ui.toast('غرقت السيارة!'); this.exit(true); } }
    }
    this.place(V);
    // المارّة يقفزون من الطريق
    if (Math.abs(V.speed) > 2.5) for (const c of g.civs || []) { if (!c.n || !c.alive) continue; const dx = c.n.x - V.x, dz = c.n.z - V.z; if (dx * dx + dz * dz < (D.L / 2 + 1.5) ** 2 && this.near(V, c.n.x, c.n.z, 0.6)) { const s = (dx * -fz + dz * fx) > 0 ? 1 : -1; c.n.x += -fz * s * 1.6; c.n.z += fx * s * 1.6; if (c.scare) c.scare(); } }
    // الصوت
    if (V === this.drive) { const r = Math.abs(V.speed) / max, gear = Math.min(4, Math.floor(r * 5)), rpm = boat ? r : (r * 5 - gear) * 0.8 + 0.15 + gear * 0.05; Audio.engineSet(rpm, Math.abs(thr)); if (this.inp && this.inp.horn && !this.hornOn) { this.hornOn = true; this.hornStart(V); if (V.m.lights.siren.length) V.siren = !V.siren; if (g.city && g.city.onHorn) g.city.onHorn(V); } if (this.inp && !this.inp.horn && this.hornOn) { this.hornOn = false; this.hornStop(); } }
  }
  // ===== الطيران (القسم 13) =====
  // الأرض: البنزين يزيد قوّة المحرّك تدريجياً، المقود يلفّ على المدرج، وعند ~95 كم/س ترفع الكاميرا للأعلى فتقلع
  // الجوّ: ميلان الأنف يتبع زاوية الكاميرا، اليمين/اليسار يميّل الأجنحة فتلفّ، والسرعة القليلة تُسقِطها (انهيار)
  // الهبوط: بسرعة عموديّة هادئة وأجنحة مستوية وإلّا تتحطّم. الخروج من حدود المنطقة بالجوّ = رحلة للمنطقة الثانية
  flight(V, dt, I) {
    const g = this.g, D = V.D, w = g.world, drv = V === this.drive, cl = (v, a, b) => Math.max(a, Math.min(b, v)), stall = 23;
    if (V.thrL === undefined) V.thrL = 0;
    const thrIn = drv && V.fuel > 0 && V.hp > 0 ? (I.thr || 0) : -1;
    V.thrL = cl(V.thrL + thrIn * dt * 0.55, 0, 1);
    if (drv && V.thrL > 0.02 && V.fuel > 0) V.fuel = Math.max(0, V.fuel - dt * V.thrL / 900);
    const [fx, fz] = this.fwd(V), want = drv ? cl((g.pitch + 0.1) * 1.35, -0.6, 0.5) : -0.3;
    if (!V.air) {
      V.speed += (V.thrL * D.acc * 0.9 - 0.4 - V.speed * 0.012) * dt; if (I.brake || (I.thr || 0) < -0.3) V.speed *= Math.pow(0.35, dt); V.speed = cl(V.speed, 0, D.max);
      V.yaw -= (I.steer || 0) * Math.min(1, V.speed / 3) * (V.speed < 20 ? 0.7 : 0.3) * dt;
      const nx = V.x + fx * V.speed * dt, nz = V.z + fz * V.speed * dt, hit = this.blocked(V, nx, nz, V.yaw);
      if (hit) { if (V.speed > 14) return this.explode(V); V.speed = 0; } else { V.x = nx; V.z = nz; }
      const gy = this.ground(V, V.x, V.z); if (gy < V.y - 1.2) { V.air = true; V.vy = 0; } else V.y = gy;
      const rot = V.speed > stall * 0.85 && want > 0.05;
      V.pitch += ((rot ? Math.min(0.16, want) : 0) - (V.pitch || 0)) * Math.min(1, dt * 3); V.roll += (0 - (V.roll || 0)) * Math.min(1, dt * 4);
      if (rot && V.speed > stall * 1.05 && want > 0.08) { V.air = true; V.vy = 2.5; V.airT = 0; if (drv) g.ui.toast('✈ أقلعتَ! حرّك الكاميرا للأعلى والأسفل لتتحكّم بالارتفاع'); }
      if (drv && !V.tipT && V.speed > 8) { V.tipT = 1; g.ui.toast('زِد السرعة ثم ارفع النظر للأعلى لتقلع'); }
    } else {
      V.pitch = (V.pitch || 0) + (want - (V.pitch || 0)) * Math.min(1, dt * 1.5);
      V.roll = (V.roll || 0) + ((drv ? -(I.steer || 0) * 0.8 : 0.4) - (V.roll || 0)) * Math.min(1, dt * 1.8);
      V.yaw += V.roll * 0.7 * dt * Math.min(1, V.speed / 30);
      V.speed += (V.thrL * D.acc * 1.15 - V.speed * V.speed * 0.0017 - 9.8 * Math.sin(V.pitch) * 0.85) * dt; V.speed = cl(V.speed, 0, D.max * 1.15);
      const lift = cl((V.speed - 12) / (stall - 12), 0, 1), vyT = V.speed * Math.sin(V.pitch) * lift - (1 - lift) * 16;
      V.vy += (vyT - (V.vy || 0)) * Math.min(1, dt * 2.2);
      if (drv && lift < 0.75 && (V.stallT = (V.stallT || 0) - dt) <= 0) { V.stallT = 3; g.ui.toast('⚠ السرعة قليلة — الطائرة تنهار! أنزل الأنف وزِد البنزين'); Audio.play('ui'); }
      const hs = V.speed * Math.cos(V.pitch), nx = V.x + fx * hs * dt, nz = V.z + fz * hs * dt; let ny = V.y + V.vy * dt; if (ny > 240) { ny = 240; V.vy = Math.min(0, V.vy); }
      if (w.overlap(nx, ny + 0.6, nz, 1.3, 1.5, 68)) return this.explode(V);
      V.x = nx; V.z = nz; const gy = this.ground(V, V.x, V.z);
      if (ny <= gy + 0.02) {
        if (V.vy < -6 || Math.abs(V.roll) > 0.4 || V.pitch < -0.2 || V.speed > D.max * 0.95) { V.y = gy; return this.explode(V); }
        V.y = gy; V.vy = 0; V.air = false; if (drv) { g.ui.toast('🛬 هبوط سليم — اضغط الفرامل حتى تتوقّف'); g.shake = Math.min(2, g.shake + 0.6); }
      } else V.y = ny;
      V.airT = (V.airT || 0) + dt; if (drv && g.north) g.north.planeEdge(V);
    }
    this.place(V);
    if (drv) { Audio.engineSet(0.25 + V.thrL * 0.75, V.thrL); if (this.inp && this.inp.horn && !this.hornOn) { this.hornOn = true; } if (this.inp && !this.inp.horn) this.hornOn = false; }
  }
  // ===== الهليكوبتر (القسم 13 ب) =====
  // البنزين يصعد والفرامل تنزل، أسهم التوجيه تلفّها حول نفسها، والكاميرا للأسفل = تتقدّم (وللأعلى = ترجع لورا).
  // الصدمة القويّة أو النزول السريع يحطّمها، والهبوط الهادئ يوقفها. بلا سائق بالجوّ: تنزل ببطء (دوران ذاتي)
  heliFly(V, dt, I) {
    const g = this.g, D = V.D, w = g.world, drv = V === this.drive, cl = (v, a, b) => Math.max(a, Math.min(b, v)), up = drv && V.fuel > 0 && V.hp > 0 ? (I.thr || 0) : -0.5;
    V.thrL = cl((V.thrL || 0) + ((drv ? 1 : -1) * dt * 0.6), 0, 1); const rpm = V.rpm || 0;
    if (drv && Math.abs(up) > 0.05 && V.fuel > 0) V.fuel = Math.max(0, V.fuel - dt * (0.4 + Math.abs(up)) / 1100);
    const gy = this.ground(V, V.x, V.z), [fx, fz] = this.fwd(V);
    if (!V.air) {
      V.speed = 0; V.y = gy; V.pitch += (0 - (V.pitch || 0)) * Math.min(1, dt * 4); V.roll += (0 - (V.roll || 0)) * Math.min(1, dt * 4);
      if (drv) { V.yaw -= (I.steer || 0) * 0.5 * dt * rpm; if (rpm > 0.85 && up > 0.2) { V.air = true; V.vy = 1.5; V.airT = 0; g.ui.toast('🚁 أقلعت! البنزين يصعد والفرامل تنزل، ووجّه الكاميرا للأسفل لتتقدّم'); } else if (rpm < 0.85 && up > 0.2 && !V.spinMsg) { V.spinMsg = 1; g.ui.toast('🚁 المروحة تدور... انتظر لحظة'); } }
      this.place(V); if (drv) Audio.engineSet(0.15 + rpm * 0.4, rpm * 0.5); return;
    }
    V.airT = (V.airT || 0) + dt;
    const fwdT = drv ? cl(-(g.pitch + 0.08) * 75, -10, D.max) : 0; V.speed += (fwdT - V.speed) * Math.min(1, dt * 1.1);
    const vyT = drv ? up * 7.5 : -3.2; V.vy = (V.vy || 0) + (vyT - (V.vy || 0)) * Math.min(1, dt * 2.2);
    if (drv) V.yaw -= (I.steer || 0) * 1.25 * dt;
    V.pitch += (-V.speed / D.max * 0.28 - (V.pitch || 0)) * Math.min(1, dt * 3); V.roll += ((drv ? (I.steer || 0) * 0.18 : 0) - (V.roll || 0)) * Math.min(1, dt * 3);
    let nx = V.x + fx * V.speed * dt, nz = V.z + fz * V.speed * dt, ny = Math.min(220, V.y + V.vy * dt);
    if (w.overlap(nx, ny + 0.5, nz, 1.6, 2.2, 68) || w.overlap(nx, ny + 3.2, nz, 4.4, 0.4, 68)) {
      const imp = Math.hypot(V.speed, V.vy); if (imp > 9) return this.explode(V);
      V.speed *= -0.3; V.vy = Math.max(0, V.vy); nx = V.x; nz = V.z; ny = V.y + 0.05; V.hp -= imp * 2; if (drv) { g.shake = Math.min(2, g.shake + 0.5); Audio.play('crash', [V.x, V.y, V.z], { k: 0.3 }); }
    }
    V.x = nx; V.z = nz; const g2 = this.ground(V, V.x, V.z);
    if (ny <= g2 + 0.02) { if (V.vy < -7 || Math.abs(V.speed) > 18) { V.y = g2; return this.explode(V); } V.y = g2; V.vy = 0; V.speed = 0; V.air = false; if (drv) g.ui.toast('🛬 هبطتَ بسلام'); }
    else V.y = ny;
    if (V.hp <= 0 && !V.dead) return this.explode(V);
    if (drv && g.north) g.north.planeEdge(V);
    this.place(V);
    if (drv) { Audio.engineSet(0.35 + rpm * 0.5 + Math.abs(up) * 0.15, 0.4 + Math.abs(up) * 0.4); if ((V.chopT = (V.chopT || 0) - dt) <= 0) { V.chopT = 2.1; Audio.play('heli', [V.x, V.y + 3, V.z]); } }
  }
  carry(me, V, px, pz, pyaw) { if (V.x === px && V.z === pz && V.yaw === pyaw) return; const dy = V.yaw - pyaw, c = Math.cos(-dy), sn = Math.sin(-dy), rx = me.pos[0] - px, rz = me.pos[2] - pz; me.pos[0] = V.x + rx * c - rz * sn; me.pos[2] = V.z + rx * sn + rz * c; this.g.yaw += dy; }
  // ===== درجة تكسّر جديدة: كل درجة إلها شكل =====
  onStage(V, k) {
    const D = V.D, g = this.g, [fx, fz] = this.fwd(V), P = (a, y) => new THREE.Vector3(V.x + fx * a, V.y + y, V.z + fz * a), H = D.H || 1.4;
    if (V.dead) return;
    if (k === 2 && !(V.dents > 0) && D.kind !== 'boat') { const a = Math.random() * 6.28; this.dent(V, Math.sin(a), Math.cos(a), 9); }
    if (k === 3 && !V.bumperOff && D.kind === 'car') { V.bumperOff = true; this.debris(P(D.L / 2, 0.45), new THREE.Vector3(fx, 0, fz), 1, 0x2a2a2a, false, [D.W * 0.85, 0.18, 0.16]); }
    if (k === 4) { const h = V.m.lights.head[0]; if (h) { h.material.color.setHex(0x222222); h.material.emissive.setHex(0); V.headBroken = true; } this.debris(P(D.L / 2, 0.6), new THREE.Vector3(fx, 0, fz), 6, 0xfff6dc, true); Sfx.glass([V.x, V.y + 0.6, V.z]); }
    if (k === 5 && !V.glassOut && D.kind !== 'bike') { V.glassOut = true; this.debris(P(0, H * 0.75), new THREE.Vector3(0, 1, 0), 18, 0x9fc4d8, true); Sfx.glass([V.x, V.y + 1.2, V.z]); }
    if (k === 7 && D.kind === 'car') { this.debris(P(D.L * 0.3, H * 0.6), new THREE.Vector3(fx * 0.3, 1, fz * 0.3), 1, V.color, false, [D.W * 0.8, 0.05, D.L * 0.24]); Audio.play('crash', [V.x, V.y, V.z], { k: 0.3 }); }
    if (k === 9) { for (const t of V.m.lights.tail) { t.material.color.setHex(0x221111); t.material.emissive.setHex(0); } }
    if (k === 10 && V === this.drive) g.ui.toast('🔥 السيارة تحترق! انزل منها فوراً');
    else if (V === this.drive && k >= 6) g.ui.toast(`🚗 ضرر ${k}/10 — ${STAGES[k]}`);
    // الهيكل يتوسّخ ويغمق درجة بعد درجة
    if (V.model) V.model.traverse(m => { if (m.isMesh) { if (!m.userData.c0) m.userData.c0 = m.material.color.clone(); m.material.color.copy(m.userData.c0).multiplyScalar(1 - k * 0.045); m.material.roughness = 0.45 + k * 0.04; } });
    if (V.headBroken) { const h = V.m.lights.head[0]; if (h) h.material.emissiveIntensity = 0; }
  }
  alarm(V) { V.alarm = 6; Audio.play('alarm', [V.x, V.y + 1, V.z]); }
  explode(V) {
    if (V.dead) return; V.dead = true; V.hp = 0; const g = this.g, p = [V.x, V.y + 0.8, V.z]; if (g.city) g.city.onExplode(V);
    if (g.fx) g.fx.explosion(p, 'frag'); Audio.play('boom', p); V.m.root.traverse(o => { if (o.isMesh && o.material !== MM('rubber')) o.material = MM('charred'); });
    if (V.D.kind === 'car' && Assets.has('psx_wreck')) this.applyModel(V, true); this.debris(new THREE.Vector3(V.x, V.y + 1, V.z), new THREE.Vector3(0, 0, 0), 10, 0x1a1a1a, false); V.burnT = 18;
    V.m.root.position.y -= 0.1; const me = g.mp;
    if (V === this.drive) this.exit(true);
    if (me && me.alive) { const d = Math.hypot(me.pos[0] - V.x, me.pos[2] - V.z); if (d < 6) g.sim.damage(me, null, (6 - d) * 30, 'frag', false); }
    if (V.owned && V.slot !== undefined) { this.S.cars.splice(V.slot, 1); this.save(); g.ui.toast('احترقت سيارتك المحفوظة…'); }
  }
  // زر «استعمال»
  use(me) {
    if (this.drive) return { label: '🚪 انزل', fn: () => this.exit(false) };
    let best = null, bd = 1e9; for (const V of this.list) { if (V.dead || (V.npc && Math.abs(V.speed) > 2.5)) continue; const d = Math.hypot(V.x - me.pos[0], V.z - me.pos[2]), lim = V.D.L / 2 + (V.D.kind === 'boat' ? 2.4 : 1.3); if (d < lim && d < bd && Math.abs(V.y - me.pos[1]) < 2.6) { bd = d; best = V; } }
    if (!best) return null; const V = best;
    if (V.npc && V.D.kind === 'car') return { label: V.police ? '✊ اسحب الشرطي واسرق سيارته' : '✊ اسحب السائق واسرق السيارة', fn: () => this.g.city && this.g.city.carjack(V) };
    if (this.steal && this.steal.V === V) return { label: `🔧 تفتح القفل… ${Math.round(this.steal.t / this.steal.dur * 100)}%`, fn: () => { } };
    if (V.locked) return { label: '🔓 اكسر القفل وقُد', fn: () => { this.steal = { V, t: 0, dur: 2.2 }; Audio.play('lock', [V.x, V.y + 1, V.z]); if (Math.random() < 0.45) { this.alarm(V); this.g.ui.toast('🚨 انطلق إنذار السيارة!'); } } };
    return { label: V.D.kind === 'boat' ? `⛵ اركب ${V.D.name}` : `🚗 اركب ${V.D.name}`, fn: () => this.enter(V) };
  }
  enter(V) {
    const g = this.g, me = g.mp; if (!me || V.dead) return;
    this.drive = V; g.drive = V; me.inVeh = true; me.vel[0] = me.vel[1] = me.vel[2] = 0; me.swim = false; me.climb = null; this.inp = { thr: 0, steer: 0 }; V.leftT = 0;
    Audio.engineStart(V.D.kind === 'heli' ? 'heli' : V.D.kind === 'plane' ? 'plane' : V.D.kind === 'boat' ? 'boat' : V.D.kind === 'bike' ? 'bike' : V.D.kind === 'tuk' ? 'tuk' : V.D.truck ? 'truck' : V.type === 'sport' ? 'sport' : 'car');
    document.body.classList.add('driving'); g.yaw = V.yaw; g.pitch = -0.12; if (V.D.kind === 'car') { Sfx.play('snd_door_open', [V.x, V.y + 1, V.z], 0.8); setTimeout(() => Sfx.play('snd_door_close', [V.x, V.y + 1, V.z], 0.8), 650); }
    if (V.locked === false && !V.owned && !V.temp && V.D.kind === 'car') g.ui.toast(`سرقتَ ${V.D.name}`);
  }
  // الكاميرا داخل هيكل سيارة (واقف لاصق بيها أو بمنظور السائق): نخفي مجسّمها حتى ما تسودّ الشاشة
  camHide(cam) {
    const p = cam.position;
    for (const V of this.list) {
      if (!V.model || V.fpvLook) continue; const dx = p.x - V.x, dz = p.z - V.z; if (dx * dx + dz * dz > 25) { if (V.camIn) { V.camIn = false; V.model.visible = true; } continue; }
      const c = Math.cos(V.yaw), s = Math.sin(V.yaw), lx = dx * c - dz * s, lz = -dx * s - dz * c, ly = p.y - V.y;
      const inside = Math.abs(lx) < V.D.W / 2 + 0.15 && Math.abs(lz) < V.D.L / 2 + 0.15 && ly > -0.2 && ly < (V.D.H || 1.5) + 0.15;
      if (inside !== !!V.camIn) { V.camIn = inside; V.model.visible = !inside; }
    }
  }
  fpvLook(V, on) {
    if (!V.model || V.fpvLook === on) return; V.fpvLook = on; V.model.visible = !on;
    // بمنظور السائق: الطبلون والمقود فقط (منظر صافٍ للطريق)
    const ck = V.m.lights.cockpit, inCk = m => { for (let o = m; o; o = o.parent) if (o === ck) return true; return false; };
    for (const m of V.procHidden || []) m.visible = on && !!ck && inCk(m);
  }
  exit(force, thrown) {
    const g = this.g, me = g.mp, V = this.drive; if (!V) return;
    if (!force && V.air) { g.ui.toast('✈ لا يمكنك النزول والطائرة في الجوّ — اهبط على المدرج أوّلاً'); return; }
    if (force || !(Math.abs(V.speed) > 9 && V.D.kind !== 'boat')) this.fpvLook(V, false);
    if (!force && Math.abs(V.speed) > 9 && V.D.kind !== 'boat') { g.ui.toast('خفّف السرعة لتنزل'); return; }
    this.drive = null; g.drive = null; document.body.classList.remove('driving'); Audio.engineStop(); this.hornStop(); this.hornOn = false; if (V.D.kind !== 'boat') { V.speed = 0; V.side = 0; } V.leftT = this.t; V.used = true; V.siren = V.siren && V.D.police; V.boost = 0; this.persist(V); this.hudK = null;
    if (!me) return; me.inVeh = false; if (V.D.kind === 'car' && !V.dead) Sfx.play('snd_door_close', [V.x, V.y + 1, V.z], 0.8);
    const [fx, fz] = this.fwd(V), sx = -fz, sz = fx, w = g.world;
    // ننزل من الجهة اليسار، وإذا مسدودة من اليمين، وبالزورق للضفّة أو الماي
    const cand = [[-1, 0], [1, 0], [0, 1], [0, -1]].map(([s, b]) => [V.x + sx * s * (V.D.W / 2 + 0.6) + fx * b * (V.D.L / 2 + 0.7), V.z + sz * s * (V.D.W / 2 + 0.6) + fz * b * (V.D.L / 2 + 0.7)]);
    let P = cand.find(([x, z]) => !w.overlap(x, (V.D.kind === 'boat' ? -2.3 : V.y) + 0.05, z, 0.33, 1.7)) || cand[0];
    me.pos[0] = P[0]; me.pos[2] = P[1]; me.pos[1] = V.D.kind === 'boat' ? -2.3 : V.y + 0.05;
    if (thrown) { me.vel[0] = fx * V.speed * 0.5; me.vel[2] = fz * V.speed * 0.5; me.vel[1] = 3; }
  }
  // اللاعب يگعد بالمقعد ويمشي ويّا المركبة
  follow(me, dt) {
    const V = this.drive, [fx, fz] = this.fwd(V), sx = -fz, sz = fx, D = V.D;
    const seat = D.kind === 'heli' ? [-0.4, 1.15, -1.2] : D.kind === 'plane' ? [-0.3, 1.1, -1.3] : D.kind === 'bike' ? [0, 0.62, 0.15] : D.kind === 'tuk' ? [0, 0.45, -0.45] : D.kind === 'boat' ? [0, D.H * 0.25, D.L / 2 - 0.9] : [-0.38, 0.25, -0.05];
    me.pos[0] = V.x + sx * seat[0] + fx * -seat[2]; me.pos[2] = V.z + sz * seat[0] + fz * -seat[2]; me.pos[1] = V.y + seat[1]; me.yaw = V.yaw; me.onGround = true; me.vel[0] = fx * V.speed; me.vel[2] = fz * V.speed; me.vel[1] = 0;
  }
  // الكاميرا ورا المركبة (تُستدعى من game.js بعد كاميرا اللاعب)
  camera(cam, yaw, pitch, dt) {
    const V = this.drive, D = V.D, dist = D.kind === 'plane' || D.kind === 'heli' ? (D.kind === 'heli' ? 13 : 15) + Math.min(4, Math.abs(V.speed) * 0.05) : D.L * 0.72 + 2.5 + Math.min(1.6, Math.abs(V.speed) * 0.04), h = D.kind === 'plane' || D.kind === 'heli' ? 3.4 : D.H + 0.55;
    if (V.m.lights.cockpit) V.m.lights.cockpit.visible = !!this.fpv;
    this.fpvLook(V, !!this.fpv); // منظور السائق: الهيكل المرسوم بطبلونه بدل المجسّم (كانت الكاميرا داخل المجسّم فتصير الدنيا ظلام)
    if (this.fpv) { // منظور السائق من مكان الراس
      const me = this.g.mp, cy = Math.cos(pitch); cam.position.set(me.pos[0], me.pos[1] + (D.kind === 'bike' || D.kind === 'tuk' ? 1.45 : D.kind === 'boat' ? 1.5 : 1.15) + (D.H > 2 ? 0.45 : 0), me.pos[2]);
      cam.lookAt(cam.position.x - Math.sin(yaw) * cy * 5, cam.position.y + Math.sin(pitch) * 5, cam.position.z - Math.cos(yaw) * cy * 5); this.camP = null;
      if (Math.abs(cam.fov - 75) > 0.3) { cam.fov += (75 - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); } return;
    }
    const cy = Math.cos(pitch), fx = -Math.sin(yaw) * cy, fy = Math.sin(pitch), fz = -Math.cos(yaw) * cy;
    const tx = V.x, ty = V.y + h * 0.75, tz = V.z;
    let px = tx - fx * dist, py = ty - fy * dist + 0.6, pz = tz - fz * dist;
    const hit = this.g.world.ray(tx, ty, tz, px - tx, py - ty, pz - tz, 1, 6); if (hit) { const k = Math.max(0.15, hit.t - 0.08); px = tx + (px - tx) * k; py = ty + (py - ty) * k; pz = tz + (pz - tz) * k; }
    if (D.kind === 'boat') py = Math.max(py, -0.4);
    const L = this.camP || (this.camP = new THREE.Vector3(px, py, pz)); L.lerp(V3(px, py, pz), Math.min(1, dt * 10)); cam.position.copy(L);
    cam.lookAt(tx + fx * 4, ty + fy * 4, tz + fz * 4);
    const fov = 70 + Math.min(14, Math.abs(V.speed) * 0.35); if (Math.abs(cam.fov - fov) > 0.3) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
  }
  hud() {
    const el = document.getElementById('vehHud'), V = this.drive; if (!el) return;
    if (!V) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
    el.style.display = 'flex'; const kmh = Math.round(Math.abs(V.speed) * 3.6), k = Math.max(0, V.hp / V.maxHp), f = Math.max(0, V.fuel);
    // السرعة ما تبين بالشاشة: بس على عدّاد الطبلون بمنظور السائق (طلب المستخدم). بالشاشة شريطا الصحّة والوقود فقط
    const G = V.m.lights.gauge; if (G && this.fpv && (this.gT = (this.gT || 0) + 1) % 4 === 0) this.drawGauge(G, kmh, f, V);
    const pl = V.D.kind === 'plane' || V.D.kind === 'heli', alt = pl ? Math.max(0, Math.round((V.y - (V.gyC ?? 0)) / 5) * 5) : 0; if (pl && (this.gyT = (this.gyT || 0) - 1) <= 0) { this.gyT = 10; V.gyC = this.ground(V, V.x, V.z); }
    const key = (V.stage || 0) + '|' + Math.round(f * 100) + '|' + (V.boost ? 1 : 0) + (pl ? '|' + alt + '|' + Math.round(kmh / 5) + '|' + Math.round((V.thrL || 0) * 10) : ''); if (key === this.hudK) return; this.hudK = key;
    el.innerHTML = `${pl ? `<small class="nos">✈ ${V.air ? 'ارتفاع ' + alt + ' م · ' : 'على الأرض · '}${kmh} كم/س · محرّك ${Math.round((V.thrL || 0) * 100)}%</small>` : ''}${V.boost ? '<small class="nos">🔥 نيترو</small>' : ''}<div class="vf"><span>🚗</span><div class="vseg">${Array.from({ length: 10 }, (_, i) => `<b class="${i < 10 - (V.stage || 0) ? (V.stage >= 8 ? 'r' : V.stage >= 5 ? 'o' : 'g') : ''}"></b>`).join('')}</div></div><div class="vf"><span>⛽</span><div class="vh"><i style="width:${f * 100}%;background:${f > 0.25 ? '#ffd21e' : '#e0453a'}"></i></div></div>`;
  }
  drawGauge(G, kmh, f, V) {
    const x = G.c.getContext('2d'), W = 256, H = 128; x.fillStyle = '#07090c'; x.fillRect(0, 0, W, H);
    const cx = 80, cy = 70, r = 54, mx = Math.max(160, Math.ceil(V.D.max * 3.6 * 1.25 / 20) * 20), a0 = Math.PI * 0.8, a1 = Math.PI * 2.2;
    x.strokeStyle = '#2a3440'; x.lineWidth = 8; x.beginPath(); x.arc(cx, cy, r, a0, a1); x.stroke();
    for (let v = 0; v <= mx; v += 20) { const a = a0 + (a1 - a0) * v / mx; x.strokeStyle = '#cfd8e0'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6)); x.lineTo(cx + Math.cos(a) * (r + 2), cy + Math.sin(a) * (r + 2)); x.stroke(); }
    const a = a0 + (a1 - a0) * Math.min(1, kmh / mx); x.strokeStyle = '#ff3a2a'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4)); x.stroke();
    x.fillStyle = '#fff'; x.font = '900 26px monospace'; x.textAlign = 'center'; x.fillText(kmh, cx, cy + 34); x.font = '700 11px sans-serif'; x.fillStyle = '#9fb0c0'; x.fillText('km/h', cx, cy + 48);
    x.fillStyle = '#2a3440'; x.fillRect(160, 34, 76, 14); x.fillStyle = f > 0.25 ? '#ffd21e' : '#e0453a'; x.fillRect(160, 34, 76 * f, 14); x.fillStyle = '#cfd8e0'; x.font = '700 13px sans-serif'; x.fillText('FUEL', 198, 26);
    if (V.boost) { x.fillStyle = '#ff9a2a'; x.font = '900 16px sans-serif'; x.fillText('NOS', 198, 80); }
    G.t.needsUpdate = true;
  }
  // ===== الكراج =====
  inGarage(V) { const G = EAST.garage; return V && V.x > G[0] && V.x < G[2] && V.z > G[1] && V.z < G[3] && V.D.kind !== 'boat'; }
  garageUse() {
    const V = this.drive; if (!V || !this.inGarage(V)) return null; const C = this.g.city;
    if (C && C.on && C.stars > 0) return { label: `🎨 صبغ سريع يمحو المطاردة (${fmtIQD(50000 * C.stars)})`, fn: () => this.g.ui.toast(C.respray(V)) };
    return { label: '🔧 كراج أبو جاسم', fn: () => this.g.ui.openGarage && this.g.ui.openGarage(this) };
  }
  repairCost(V) { return Math.ceil((V.maxHp - V.hp) / V.maxHp * 120000 / 250) * 250; }
  repair(V) { const c = this.repairCost(V); if (!c) return 'سيارتك سليمة'; if (!Economy.spend(c)) return 'لا تملك ' + fmtIQD(c); V.hp = V.maxHp; V.stage = 0; V.dents = 0; V.glassOut = V.bumperOff = V.headBroken = false; this.rebuild(V); return 'تمّ التصليح ✓ — ' + fmtIQD(c); }
  rebuild(V) { const keep = { x: V.x, z: V.z, y: V.y, yaw: V.yaw }; this.g.scene.remove(V.m.root); V.m = buildVehicle(V.type, V.color, V.mods, this.Q); V.m.root.userData.noProbe = true; this.g.scene.add(V.m.root); Object.assign(V, keep); V.model = null; this.place(V); this.persist(V); this.applyModel(V); }
  paint(V, color) { if (!Economy.spend(50000)) return 'الصبغ يكلّف ' + fmtIQD(50000); V.color = color; this.rebuild(V); return 'تمّ الصبغ ✓'; }
  mod(V, k) {
    const M0 = MODS[k], lv = V.mods[k] || 0; if (lv >= M0.max) return 'بلغتَ أعلى مستوى'; const p = M0.price[lv]; if (!Economy.spend(p)) return 'تحتاج ' + fmtIQD(p);
    V.mods[k] = lv + 1; if (k === 'armor') { const f = V.hp / V.maxHp; V.maxHp = V.D.hp * (1 + V.mods.armor * 0.3); V.hp = V.maxHp * f; } this.rebuild(V); return M0.label + ' ✓';
  }
  store(V) {
    if (V.owned && V.slot !== undefined) { this.persist(V); return 'محفوظة مسبقاً ✓'; }
    if (this.S.cars.length >= 3) return 'يتّسع الكراج لثلاث سيارات فقط'; V.owned = true; V.locked = false; V.slot = this.S.cars.length; this.S.cars.push({}); this.persist(V); return 'حُفِظت في الكراج ✓ — ستجدها هنا دائماً';
  }
  persist(V) { if (!V.owned || V.slot === undefined) return; this.S.cars[V.slot] = { type: V.type, color: V.color, mods: V.mods, fuel: Math.round(V.fuel * 100) / 100 }; this.save(); }
}
function fixNormals(g) { const N = g.attributes.normal; if (!N) return; const a = N.array; for (let i = 0; i < a.length; i += 3) { const l = Math.hypot(a[i], a[i + 1], a[i + 2]); if (!(l > 1e-6) || !isFinite(l)) { a[i] = 0; a[i + 1] = 1; a[i + 2] = 0; } } N.needsUpdate = true; }
// توهّج المصابيح (سبرايت إضافي): يكبر بالليل ويختفي بالنهار
let GLOW_T = null; const glowTex = () => { if (GLOW_T) return GLOW_T; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.85)'); g.addColorStop(0.5, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); GLOW_T = new THREE.CanvasTexture(c); return GLOW_T; };
const glowSprite = (col) => { const m = new THREE.SpriteMaterial({ map: glowTex(), color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: true }); const s = new THREE.Sprite(m); s.userData.carModel = true; s.renderOrder = 3; return s; };
const angTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
