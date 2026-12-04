// نهاية العالم جبال: سلاسل جبلية صخرية حول حدود الخريطة (بدل الجدران غير المرئية والفراغ)
// شريط لكل جهة: يرتفع من سفح رملي إلى قمم صخرية مسنّنة، بألوان رأسية (رمل ← صخر بنّي ← صخر فاتح)
import * as THREE from 'three';

// ضجيج قيمي بسيط وثابت (نفس الشكل كل مرّة)
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 5; i++) { s += a * vnoise(x * f, z * f); a *= 0.5; f *= 2.03; } return s; }
// ريدج: قمم حادّة
function ridge(x, z) { let s = 0, a = 0.55, f = 1; for (let i = 0; i < 4; i++) { const n = 1 - Math.abs(vnoise(x * f, z * f) * 2 - 1); s += a * n * n; a *= 0.5; f *= 2.1; } return s; }

let SAND = new THREE.Color(0xc9a774), ROCK = new THREE.Color(0x8a6a4c), DARK = new THREE.Color(0x5e4a38), TOP = new THREE.Color(0xb8a48c);
const PALS = { desert: [0xc9a774, 0x8a6a4c, 0x5e4a38, 0xb8a48c], snow: [0xe4e8ee, 0x7a7670, 0x55524e, 0xf4f6fa] };

// شريط جبلي: من (ax,az) إلى (bx,bz) على الحافة الداخلية، ويمتد بعمق depth باتجاه (nx,nz) للخارج
function strip(P, C, I, ax, az, bx, bz, nx, nz, depth, hMax, seed) {
  const len = Math.hypot(bx - ax, bz - az), nu = Math.max(2, Math.round(len / 7)), nv = 12, base = P.length / 3, tc = new THREE.Color();
  for (let j = 0; j <= nv; j++) {
    const v = j / nv, dist = v * depth;
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, x0 = ax + (bx - ax) * u, z0 = az + (bz - az) * u, x = x0 + nx * dist, z = z0 + nz * dist;
      // ملف الارتفاع: سفح يصعد سريعاً ثم سلسلة قمم، ويهبط شوي بالخلف
      const prof = Math.min(1, Math.pow(v / 0.42, 1.25)) * (1 - Math.max(0, v - 0.8) * 0.9);
      const n = ridge(x * 0.012 + seed, z * 0.012 - seed) * 0.75 + fbm(x * 0.03 + seed * 2, z * 0.03) * 0.35;
      let y = v === 0 ? -0.6 : prof * hMax * (0.35 + n * 0.95) + fbm(x * 0.15, z * 0.15) * 2.2 * v - 0.6;
      // أطراف الشريط (الزوايا) تنزل تحت الأرض حتى تتداخل الشرائح بلا شقوق
      P.push(x, y, z);
      const k = Math.max(0, Math.min(1, y / (hMax * 0.9))), r = hash(x * 0.37, z * 0.71) * 0.12;
      if (SAND.r > 0.85 && k > 0.55) tc.copy(DARK).lerp(TOP, Math.min(1, (k - 0.55) / 0.2)); else if (k < 0.12) tc.copy(SAND).lerp(ROCK, k / 0.12); else if (k < 0.7) tc.copy(ROCK).lerp(DARK, (k - 0.12) / 0.58 * 0.7); else tc.copy(DARK).lerp(TOP, (k - 0.7) / 0.3);
      tc.offsetHSL(0, 0, r - 0.06); C.push(tc.r, tc.g, tc.b);
    }
  }
  const W = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * W + i, b = a + 1, c = a + W, d = c + 1; I.push(a, c, b, b, c, d); }
}

// bounds: [x0, z0, x1, z1] حافة المنطقة اللي يتمشّى بيها اللاعب؛ extra: شرائح إضافية [ax,az,bx,bz,nx,nz,depth,h]
export function buildMountains(bounds, extra = [], pal = 'desert') {
  [SAND, ROCK, DARK, TOP] = PALS[pal].map(c => new THREE.Color(c));
  const [x0, z0, x1, z1] = bounds, P = [], C = [], I = [], D = 150, m = 160;
  strip(P, C, I, x1 + m, z0, x0 - m, z0, 0, -1, D, 70, 1.3);  // الشمال
  strip(P, C, I, x1, z1 + m, x1, z0 - m, 1, 0, D, 80, 7.1);   // الشرق
  strip(P, C, I, x0 - m, z1, x1 + m, z1, 0, 1, D, 65, 3.7);   // الجنوب
  strip(P, C, I, x0, z0 - m, x0, z1 + m, -1, 0, D, 75, 5.9);  // الغرب
  for (const e of extra) strip(P, C, I, ...e, 9.4 + e[0] * 0.01);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'mountains'; mesh.receiveShadow = false; mesh.castShadow = false; mesh.matrixAutoUpdate = false; mesh.frustumCulled = true;
  return mesh;
}
// أرض ترابية تسدّ الفراغات (بين الشارع والجبل، أو بين الشارع والبنايات): خلايا 4م وين ما تحتها أي أرضية — ما عدا النهر
export function buildGroundFill(world, bounds, margin = 170, tint = null) {
  const [x0, z0, x1, z1] = [bounds[0] - margin, bounds[1] - margin, bounds[2] + margin, bounds[3] + margin], S = 4, P = [], C = [], I = [];
  const wet = (x, z) => (world.waters || []).some(w => x > w.x0 - S && x < w.x1 + S && z > w.z0 - S && z < w.z1 + S);
  const col = (x, z) => { const n = Math.sin(x * 0.13 + z * 0.07) * 0.5 + Math.sin(x * 0.031 - z * 0.047) * 0.5, k = 0.9 + n * 0.08 + (Math.random() - 0.5) * 0.05; return tint ? [tint[0] * k, tint[1] * k, tint[2] * k] : [0.49 * k, 0.408 * k, 0.32 * k]; };
  const quad = (ax, az, bx, bz) => { const i = P.length / 3; P.push(ax, -0.06, az, bx, -0.06, az, bx, -0.06, bz, ax, -0.06, bz); for (const [x, z] of [[ax, az], [bx, az], [bx, bz], [ax, bz]]) C.push(...col(x, z)); I.push(i, i + 2, i + 1, i, i + 3, i + 2); };
  for (let z = z0; z < z1; z += S) { let run = null;
    for (let x = x0; x <= x1; x += S) { const cx = x + S / 2, cz = z + S / 2, need = x < x1 && !wet(cx, cz) && world.groundBelow(cx, 6, cz, 0.3, 40) === null;
      if (need && run === null) run = x; else if (!need && run !== null) { for (let a = run; a < x; a += S * 8) quad(a, z, Math.min(x, a + S * 8), z + S); run = null; } } }
  if (!P.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 })); m.name = 'groundFill'; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
}
