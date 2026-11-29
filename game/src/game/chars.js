// الشخصيات ثلاثية الأبعاد: أجسام مدوّرة، وجوه (منها وجه خالد من صورته)، ملابس بقوام، حركة إجرائية وذراعان بالحركية العكسية
import * as THREE from 'three';
import * as TX from '../gfx/tex.js';
import { CHARS } from './chardefs.js';
import { buildGun } from './gunmodels.js';
import { mergeChildren } from '../gfx/geo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const geoCache = new Map();
function cached(k, f) { if (!geoCache.has(k)) geoCache.set(k, f()); return geoCache.get(k); }
export function roundBox(w, h, d, r, seg = 3) {
  return cached(`rb${w},${h},${d},${r}`, () => {
    const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
    const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); c.set(Math.max(-ix, Math.min(ix, v.x)), Math.max(-iy, Math.min(iy, v.y)), Math.max(-iz, Math.min(iz, v.z)));
      const dd = v.clone().sub(c); if (dd.lengthSq() > 1e-10) dd.normalize().multiplyScalar(r); p.setXYZ(i, c.x + dd.x, c.y + dd.y, c.z + dd.z);
    }
    g.computeVertexNormals(); return g;
  });
}
const capsule = (r, len) => cached(`cap${r},${len}`, () => new THREE.CapsuleGeometry(r, len, 4, 10));

// رأس كروي بإسقاط مستوٍ لقوام الوجه على الجهة الأمامية (-z)
export function headGeo() {
  return cached('head', () => {
    const r = 0.115, g = new THREE.SphereGeometry(r, 28, 22), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (z < r * 0.25) uv.setXY(i, 0.5 - x / (2.15 * r), 0.5 + y / (2.15 * r));
      else uv.setXY(i, 0.03, 0.5 + y / (2.15 * r) * 0.3);
    }
    g.scale(0.94, 1.07, 1.0);
    return g;
  });
}

const texCache = new Map();
function charMats(id) {
  if (texCache.has(id)) return texCache.get(id);
  const d = CHARS[id], S = 256;
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o));
  const skin = std({ color: d.skin, roughness: 0.6 });
  const faceMap = TX.face(256, Object.assign({ skin: d.skin }, d.faceOpt || {}));
  const face = std({ map: faceMap, roughness: 0.6 });
  const jt = TX.fabric(S, Object.assign({}, d.jacket));
  const jacket = std({ map: jt.map, normalMap: jt.normalMap, roughness: 0.9 });
  const pt = TX.fabric(S, { base: hexRgb(d.pants) });
  const pants = std({ map: pt.map, normalMap: pt.normalMap, roughness: 0.92 });
  const hairT = TX.fabric(128, { base: hexRgb(d.hair) });
  const M = {
    skin, face, jacket, pants, shirt: std({ color: d.shirt, roughness: 0.9 }), shoes: std({ color: d.shoes, roughness: 0.55 }),
    hair: std({ color: d.hair, map: hairT.map, roughness: 0.75 }), vest: d.vest ? std({ color: d.vest, roughness: 0.85 }) : null,
    tie: d.tie ? std({ color: d.tie, roughness: 0.5 }) : null, glass: std({ color: 0x0a0c10, roughness: 0.05, metalness: 0.8 }),
    shemagh: d.hairStyle === 'shemagh' ? std({ map: TX.fabric(256, { check: 14, col: '#b3202a' }).map, roughness: 0.95, side: THREE.DoubleSide }) : null,
    black: std({ color: 0x101010, roughness: 0.6 }),
    leather: std({ color: d.leather || '#3a2a1e', roughness: 0.55 }), glove: d.gloves ? std({ color: d.gloves, roughness: 0.5 }) : skin,
    cape: d.cape ? std({ map: TX.fabric(256, { base: hexRgb(d.cape) }).map, roughness: 0.95, side: THREE.DoubleSide }) : null,
    coatIn: std({ color: 0x1a1410, roughness: 0.9, side: THREE.DoubleSide }), gold: std({ color: 0xc9a043, roughness: 0.35, metalness: 0.85 }),
  };
  texCache.set(id, M); return M;
}
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const teamMats = [new THREE.MeshStandardMaterial({ color: 0xf0a83a, emissive: 0x6a3a00, roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: 0x3ac8f0, emissive: 0x004a66, roughness: 0.5 })];

// حل ذراع بعظمتين (عضد + ساعد) في فضاء الجذع
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), DOWN = V(0, -1, 0);
export function solveArm(upper, fore, S, T, pole, a, b) {
  const dir = T.clone().sub(S); let d = dir.length(); d = Math.min(Math.max(d, Math.abs(a - b) + 0.01), (a + b) * 0.999); dir.normalize();
  const cosA = (a * a + d * d - b * b) / (2 * a * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const pp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  const E = S.clone().add(dir.clone().multiplyScalar(a * cosA)).add(pp.multiplyScalar(a * sinA));
  _q.setFromUnitVectors(DOWN, E.clone().sub(S).normalize()); upper.quaternion.copy(_q);
  const T2 = S.clone().add(dir.multiplyScalar(d));
  _q2.setFromUnitVectors(DOWN, T2.sub(E).normalize());
  fore.quaternion.copy(_q.clone().invert().multiply(_q2));
}

export class CharModel {
  constructor(charId, team) {
    this.id = charId; this.team = team;
    const d = CHARS[charId], M = charMats(charId);
    const root = this.root = new THREE.Group();
    const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; (parent || root).add(o); return o; };
    // الورك والساقان
    const hips = this.hips = new THREE.Group(); hips.position.y = 0.96; root.add(hips);
    mesh(roundBox(0.34, 0.2, 0.22, 0.07), M.pants, 0, 0.02, 0, hips);
    mesh(roundBox(0.36, 0.055, 0.24, 0.02), M.leather, 0, 0.11, 0, hips); // حزام جلدي بإبزيم وجراب
    mesh(roundBox(0.06, 0.045, 0.02, 0.006), M.gold, 0, 0.11, -0.125, hips);
    mesh(roundBox(0.08, 0.1, 0.05, 0.015), M.leather, 0.17, 0.04, -0.03, hips);
    // أذيال المعطف الطويل (تتطاير مع الجري وتتبع الساقين)
    this.tails = [];
    if (d.coat) {
      const L = d.coat, tail = (x, z, w, len, kind) => { const g = new THREE.Group(); g.position.set(x, 0.06, z); hips.add(g); mesh(roundBox(w, len, 0.022, 0.009), M.jacket, 0, -len / 2, 0, g); mesh(roundBox(w * 0.96, len * 0.97, 0.004, 0.002), M.coatIn, 0, -len / 2, kind === 'back' ? -0.014 : 0.014, g); this.tails.push({ g, kind, side: Math.sign(x) }); };
      tail(-0.095, -0.118, 0.165, L * 0.92, 'front'); tail(0.095, -0.118, 0.165, L * 0.92, 'front'); tail(0, 0.125, 0.34, L, 'back');
      tail(-0.178, 0.02, 0.022, L * 0.9, 'side'); tail(0.178, 0.02, 0.022, L * 0.9, 'side');
    }
    this.legs = [];
    for (const s of [-1, 1]) {
      const thigh = new THREE.Group(); thigh.position.set(s * 0.095, -0.04, 0); hips.add(thigh);
      mesh(capsule(0.078, 0.3), M.pants, 0, -0.2, 0, thigh);
      const shin = new THREE.Group(); shin.position.y = -0.42; thigh.add(shin);
      mesh(capsule(0.064, 0.32), M.pants, 0, -0.2, 0, shin);
      const foot = new THREE.Group(); foot.position.y = -0.42; shin.add(foot);
      mesh(roundBox(0.11, 0.08, 0.26, 0.035), M.shoes, 0, -0.05, -0.05, foot);
      this.legs.push({ thigh, shin, foot });
    }
    // الجذع (يميل مع التصويب)
    const torso = this.torso = new THREE.Group(); torso.position.y = 0.1; hips.add(torso);
    const chest = this.chest = new THREE.Group(); torso.add(chest);
    mesh(roundBox(0.45, 0.5, 0.26, 0.09), M.jacket, 0, 0.27, 0, chest);
    mesh(roundBox(0.5, 0.17, 0.275, 0.08), M.jacket, 0, 0.43, 0, chest); // صدر وكتفان عريضان
    if (d.cape) { const cp = mesh(cached('cape', () => new THREE.CylinderGeometry(0.2, 0.3, 0.3, 16, 1, true, -Math.PI * 0.62, Math.PI * 1.24)), M.cape, 0, 0.4, 0.012, chest); cp.scale.set(1.18, 1, 0.92); } // عباءة كتف من الخلف والجانبين (مفتوحة من الأمام)
    if (d.hood) { const hd = mesh(cached('hood', () => new THREE.SphereGeometry(0.16, 16, 10, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.45)), M.jacket, 0, 0.54, 0.1, chest); hd.scale.set(1.05, 0.8, 0.9); hd.rotation.x = 0.5; }
    if (d.jacketOpen || d.tie) { mesh(roundBox(0.13, 0.4, 0.03, 0.012), M.shirt, 0, 0.3, -0.134, chest); } // القميص بارز قليلاً عن وجه السترة (لا تداخل يرتجف)
    if (d.tie) { const t = mesh(roundBox(0.045, 0.3, 0.016, 0.006), M.tie, 0, 0.31, -0.153, chest); mesh(roundBox(0.05, 0.04, 0.022, 0.009), M.tie, 0, 0.465, -0.155, chest); t.rotation.x = 0.03; }
    if (d.jacketOpen && !d.tie) mesh(roundBox(0.15, 0.06, 0.06, 0.02), M.shirt, 0, 0.5, -0.06, chest);
    if (d.vest) { mesh(roundBox(0.474, 0.38, 0.3, 0.07), M.vest, 0, 0.27, 0, chest); for (let k = 0; k < 3; k++) mesh(roundBox(0.09, 0.12, 0.05, 0.02), M.vest, -0.12 + k * 0.12, 0.17, -0.168, chest); }
    // الرقبة والرأس
    mesh(cached('neck', () => new THREE.CylinderGeometry(0.052, 0.058, 0.12, 12)), M.skin, 0, 0.55, 0, chest);
    const head = this.head = new THREE.Group(); head.position.y = 0.625; chest.add(head);
    mesh(headGeo(), M.face, 0, 0.05, 0, head).name = 'headMesh';
    for (const s of [-1, 1]) { const e = mesh(cached('ear', () => new THREE.SphereGeometry(0.028, 10, 8)), M.skin, s * 0.104, 0.05, 0.01, head); e.scale.set(0.45, 1, 0.8); }
    { const nose = mesh(cached('nose', () => new THREE.ConeGeometry(0.018, 0.045, 8)), M.skin, 0, 0.045, -0.113, head); nose.rotation.x = -Math.PI / 2 - 0.25; nose.scale.set(1, 1, 0.8); }
    this.buildHair(d, M, head, mesh);
    // قبّعة مقلوبة (محمد)
    if (d.cap) { const cm = new THREE.MeshStandardMaterial({ color: d.cap, roughness: 0.8 }); const dome = mesh(cached('capd', () => new THREE.SphereGeometry(0.126, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), cm, 0, 0.1, 0.01, head); dome.scale.set(1, 0.85, 1.05); const vis = mesh(roundBox(0.13, 0.012, 0.09, 0.005), cm, 0, 0.105, 0.15, head); vis.rotation.x = 0.12; }
    if (d.glasses) { for (const s of [-1, 1]) mesh(roundBox(0.046, 0.028, 0.01, 0.006), M.glass, s * 0.036, 0.075, -0.112, head); mesh(roundBox(0.03, 0.006, 0.006, 0.002), M.glass, 0, 0.082, -0.114, head); }
    // البنية: لكل واحد طوله وعرضه (قوام مميّز مثل شخصيات سان أندرياس)
    const bd = d.build || { h: 1, w: 1 }; this.build = bd; root.scale.set(bd.w, bd.h, bd.w);
    // الذراعان
    this.arms = [];
    for (const s of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(s * 0.25, 0.45, 0); chest.add(sh);
      const dl = mesh(cached('delt', () => new THREE.SphereGeometry(0.074, 12, 10)), M.jacket, 0, 0.0, 0, sh); dl.scale.set(1.05, 0.9, 1.1);
      const upper = new THREE.Group(); sh.add(upper);
      mesh(capsule(0.058, 0.2), M.jacket, 0, -0.14, 0, upper);
      if (s < 0) { const band = mesh(cached('band', () => new THREE.CylinderGeometry(0.064, 0.064, 0.05, 12)), teamMats[team], 0, -0.1, 0, upper); band.castShadow = false; this.band = band; }
      const fore = new THREE.Group(); fore.position.y = -0.29; upper.add(fore);
      mesh(capsule(0.05, 0.18), M.jacket, 0, -0.12, 0, fore);
      if (d.bracers) { mesh(capsule(0.056, 0.09), M.leather, 0, -0.2, 0, fore); mesh(cached('bstrap', () => new THREE.CylinderGeometry(0.06, 0.06, 0.014, 12)), M.gold, 0, -0.17, 0, fore); }
      const hand = mesh(roundBox(0.07, 0.095, 0.04, 0.018), M.glove, 0, -0.29, 0, fore);
      if (d.watch && s < 0) { mesh(cached('watch', () => new THREE.CylinderGeometry(0.056, 0.056, 0.025, 12)), M.gold, 0, -0.225, 0, fore); }
      this.arms.push({ sh, upper, fore, hand, side: s });
    }
    // شارة الفريق على الكتف
    const pad = mesh(roundBox(0.1, 0.03, 0.12, 0.012), teamMats[team], 0.24, 0.505, 0, chest); pad.castShadow = false; this.pad = pad;
    mergeChildren(root);
    this.gun = null; this.gunId = null; this.phase = 0; this.deadT = -1; this.fallDir = 1;
    root.traverse(o => { o.userData.charRoot = this; });
  }
  buildHair(d, M, head, mesh) {
    const st = d.hairStyle;
    if (st === 'quiff') {
      const cap = mesh(cached('cap', () => new THREE.SphereGeometry(0.122, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), M.hair, 0, 0.095, 0.014, head); cap.scale.set(0.97, 0.92, 1.04); cap.rotation.x = 0.56;
      const back = mesh(cached('capb', () => new THREE.SphereGeometry(0.121, 16, 10, 0, Math.PI, 0, Math.PI * 0.6)), M.hair, 0, 0.07, 0.014, head); back.rotation.y = Math.PI; back.scale.set(0.96, 1.02, 1.0);
      const q = mesh(roundBox(0.15, 0.05, 0.1, 0.024), M.hair, 0, 0.185, -0.035, head); q.rotation.x = -0.3;
    } else if (st === 'curly') {
      for (let i = 0; i < 46; i++) { const a = Math.random() * Math.PI * 2, b = Math.random() * 1.15, r = 0.118; const x = Math.sin(b) * Math.cos(a) * r * 0.95, z = Math.sin(b) * Math.sin(a) * r, y = Math.cos(b) * r * 1.1 + 0.07; if (z < -0.06 && y < 0.14) continue; mesh(cached('curl', () => new THREE.IcosahedronGeometry(0.03, 0)), M.hair, x, y, z + 0.005, head); }
    } else if (st === 'buzz') {
      const cap = mesh(cached('buzz', () => new THREE.SphereGeometry(0.119, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), M.hair, 0, 0.08, 0.006, head); cap.scale.set(0.97, 0.95, 1.03); cap.rotation.x = 0.4;
      const back = mesh(cached('buzzb', () => new THREE.SphereGeometry(0.118, 16, 10, 0, Math.PI, 0, Math.PI * 0.6)), M.hair, 0, 0.055, 0.006, head); back.rotation.y = Math.PI; back.scale.set(0.93, 1.05, 1.0);
    } else if (st === 'shemagh') {
      const wrap = mesh(cached('shem', () => new THREE.SphereGeometry(0.13, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6)), M.shemagh, 0, 0.07, 0.01, head); wrap.scale.set(1.0, 1.0, 1.06);
      const egal = mesh(cached('egal', () => new THREE.TorusGeometry(0.115, 0.012, 6, 24)), M.black, 0, 0.13, 0.01, head); egal.rotation.x = Math.PI / 2; egal.scale.set(0.95, 1.05, 1);
      const drape = mesh(cached('drape', () => new THREE.CylinderGeometry(0.12, 0.16, 0.26, 16, 1, true, Math.PI * 0.15, Math.PI * 1.7)), M.shemagh, 0, -0.06, 0.02, head); drape.rotation.y = Math.PI * 0.5 + Math.PI;
    }
  }
  setWeapon(id, scope) {
    if (this.gunId === id + (scope || '')) return;
    if (this.gun) this.chest.remove(this.gun.group);
    this.gun = id ? buildGun(id, scope) : null; this.gunId = id + (scope || '');
    if (this.gun) { this.gun.group.scale.setScalar(1); this.chest.add(this.gun.group); }
  }
  // المسدس بالجراب على الفخذ اليمين (لمّا ما يكون بالإيد)
  setHolster(id) {
    if (this.holsterId === id) return; this.holsterId = id;
    if (this.holster) { this.legs[1].thigh.remove(this.holster); this.holster = null; }
    if (!id) return;
    const h = this.holster = new THREE.Group(), leather = new THREE.MeshStandardMaterial({ color: 0x2a1f17, roughness: 0.85 });
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.17, 0.11), leather); pouch.position.set(0, -0.06, 0.005); h.add(pouch);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.008, 4, 16), leather); strap.rotation.x = Math.PI / 2; strap.position.set(-0.085, -0.1, 0); strap.scale.set(1, 1.05, 0.7); h.add(strap);
    const gun = buildGun(id).group; gun.scale.setScalar(0.92); gun.rotation.set(-Math.PI / 2, 0, 0); gun.position.set(0, 0.06, 0.015); h.add(gun); // السبطانة لجوّا الجراب، والمقبض طالع
    h.position.set(0.085, -0.14, 0.01); this.legs[1].thigh.add(h);
  }
  // st: { yaw, pitch, speed, vx, vz, crouch, onGround, alive, reloading, fireT, ads }
  update(st, dt) {
    const root = this.root;
    this.t = (this.t || 0) + dt;
    if (!st.alive) {
      // سقوط على مرحلتين: انهيار الركبتين ثم السقوط مع التفاف بسيط وارتداد خفيف
      if (this.deadT < 0) { this.deadT = 0; this.fallDir = Math.random() < 0.6 ? 1 : -1; this.twist = (Math.random() - 0.5) * 0.9; }
      this.deadT += dt;
      const k1 = Math.min(1, this.deadT / 0.22), e1 = 1 - Math.pow(1 - k1, 2);
      const t = Math.min(1, Math.max(0, (this.deadT - 0.12) / 0.6)), e = t < 1 ? 1 - Math.pow(1 - t, 3) : 1;
      const bounce = t >= 1 ? Math.max(0, Math.sin(Math.min(1, (this.deadT - 0.72) / 0.25) * Math.PI)) * 0.04 : 0;
      root.rotation.set(this.fallDir * e * Math.PI / 2 * 0.96, st.yaw + this.twist * e, this.twist * 0.4 * e, 'YXZ');
      this.hips.position.y = 0.96 - e1 * 0.32 - e * 0.28 + bounce;
      for (const a of this.arms) { a.upper.quaternion.setFromEuler(new THREE.Euler(-0.5 * e - 0.6 * e1 * (1 - e), 0, a.side * (0.25 + 1.1 * e))); a.fore.rotation.set(-0.5 * e, 0, 0); }
      for (const l of this.legs) { l.thigh.rotation.x = 1.1 * e1 * (1 - e) + 0.25 * e; l.shin.rotation.x = -1.6 * e1 * (1 - e) - 0.3 * e; }
      for (const T of this.tails) T.g.rotation.set(T.kind === 'back' ? -0.3 * e : 0.2 * e, 0, 0);
      this.torso.rotation.set(0.3 * e1 * (1 - e), 0, 0);
      if (this.gun) this.gun.group.visible = this.deadT < 0.15;
      return;
    }
    if (this.deadT >= 0) { this.deadT = -1; if (this.gun) this.gun.group.visible = true; }
    root.rotation.set(0, st.yaw, 0, 'YXZ'); this.hips.rotation.set(0, 0, 0); this.hips.position.z = 0;
    // ===== حالات الحركة (القسم 3) =====
    const swim = !!st.swim, climbK = st.climb != null ? st.climb : -1, vy = st.vy || 0, landT = st.landT || 0;
    const c = Math.max(st.crouch || 0, Math.min(0.8, landT * 1.4)), speed = st.speed || 0, k = Math.min(1, speed / 5.6);
    const back = (st.vx * -Math.sin(st.yaw) + st.vz * -Math.cos(st.yaw)) < -0.3 ? -1 : 1;
    const air = !st.onGround && !swim && climbK < 0, falling = air && vy < -7;
    // مشي بلا انزلاق: طول الخطوة من زاوية الفخذ، وسرعة الدورة = السرعة ÷ طول الدورة (القدم تثبت بالأرض)
    const amp = 0.26 + 0.36 * k, cycle = 4 * 0.84 * Math.sin(amp) * (1 - c * 0.35);
    if (swim) this.phase += dt * (speed > 0.4 ? (st.under ? 3.2 : 4.4) + speed * 0.6 : 1.6); else if (climbK < 0) this.phase += dt * (2 * Math.PI * speed / Math.max(0.5, cycle)) * back;
    const ph = this.phase;
    this.body(st);
    if (st.sit) {
      // گاعد بمركبة: الفخذين لگدّام والساقين نازلة، والإيدين على المقود (الماطور: أعلى ولگدّام)
      if (this.gun) this.gun.group.visible = false;
      for (const T of this.tails) T.g.rotation.set(T.kind === 'back' ? 0.2 : -1.2, 0, 0);
      this.hips.position.y = 0.96; this.torso.rotation.set(st.bike ? 0.35 : 0.08, 0, 0); this.head.rotation.set(st.bike ? -0.25 : -0.05, 0, 0);
      for (let i = 0; i < 2; i++) { const L = this.legs[i]; L.thigh.rotation.set(st.bike ? 1.15 : 1.45, 0, (i ? -1 : 1) * (st.bike ? 0.12 : 0.06)); L.shin.rotation.x = st.bike ? -1.5 : -1.45; L.foot.rotation.x = 0.1; }
      for (const A of this.arms) solveArm(A.upper, A.fore, A.sh.position, V(A.side * (st.bike ? 0.3 : 0.2), st.bike ? 0.12 : 0.18, st.bike ? -0.42 : -0.38), V(A.side * 0.8, -1, 0.2), 0.29, 0.29);
      return;
    }
    if (swim) {
      // سباحة واقعية: على السطح «كرول» (إيد تسحب تحت الماي والثانية ترجع فوگ الظهر، ورفس سريع، والراس يلتفت للنَّفَس)،
      // تحت الماي «صدر» (الإيدين تنفتح وتلم والرجلين ضفدع)، وإذا واگف يطفو عمودي ويحرّك إيديه ورجليه بهدوء
      const go = Math.min(1, speed / 1.4); this.swimK = (this.swimK || 0) + (go - (this.swimK || 0)) * Math.min(1, dt * 3); const G = this.swimK, U = st.under ? 1 : 0;
      this.uwK = (this.uwK || 0) + (U - (this.uwK || 0)) * Math.min(1, dt * 3); const W = this.uwK;
      if (this.gun) this.gun.group.visible = false;
      for (const T of this.tails) T.g.rotation.set(T.kind === 'back' ? -0.15 * G : 0.15 * G, 0, 0); // أذيال المعطف تمشي ويّا الجسم بالماي
      this.hips.rotation.x = -1.38 * G + (st.vyRel || 0); this.hips.position.y = 0.96 + 0.34 * G + Math.sin(this.t * 1.6) * 0.02 * (1 - G); this.hips.position.z = 0.42 * G;
      this.torso.rotation.set(0.18 * G, 0, Math.sin(ph) * 0.18 * G * (1 - W)); // دوران الجسم مع الضربة
      const breathe = Math.sin(ph) > 0.7 && Math.floor(ph / (2 * Math.PI)) % 2 === 0 ? 1 : 0; this.brK = (this.brK || 0) + (breathe - (this.brK || 0)) * Math.min(1, dt * 6);
      this.head.rotation.set(G * (0.85 - 0.4 * W) - 0.1, this.brK * 0.9 * G * (1 - W), 0);
      for (let i = 0; i < 2; i++) {
        const L = this.legs[i], q = ph * 2 + (i ? Math.PI : 0), fr = (ph % (2 * Math.PI)) / (2 * Math.PI), kick = Math.max(0, Math.sin(ph));
        const flutter = [Math.sin(q) * 0.2, -0.18 - Math.max(0, Math.sin(q + 1)) * 0.3], frog = [0.15 + kick * 0.9, -0.2 - kick * 1.5], tread = [Math.sin(this.t * 2.4 + i * 2) * 0.35 + 0.25, -0.5 - Math.max(0, Math.sin(this.t * 2.4 + i * 2 + 1)) * 0.6];
        const sw = [flutter[0] + (frog[0] - flutter[0]) * W, flutter[1] + (frog[1] - flutter[1]) * W];
        L.thigh.rotation.set(tread[0] + (sw[0] - tread[0]) * G, 0, i ? -0.12 * W * kick : 0.12 * W * kick); L.shin.rotation.x = tread[1] + (sw[1] - tread[1]) * G; L.foot.rotation.x = 0.6 * G;
      }
      for (let i = 0; i < 2; i++) {
        const A = this.arms[i], s = A.side, q = ph + (i ? Math.PI : 0), sq = Math.sin(q), cq = Math.cos(q);
        // كرول: مسار بيضاوي — دخول قدّام الراس ← سحب تحت الجسم ← خروج عند الورك ← رجوع فوگ الظهر
        const crawl = V(s * (0.17 + 0.12 * Math.max(0, -sq)), 0.3 + 0.48 * cq, -0.08 - 0.3 * sq);
        const bk = Math.sin(ph), breast = V(s * (0.14 + 0.32 * Math.max(0, bk)), 0.62 - 0.3 * Math.max(0, bk) - 0.2 * Math.max(0, -bk), -0.22);
        const tread = V(s * (0.34 + Math.sin(this.t * 2.6 + i) * 0.1), 0.05, -0.2 + Math.cos(this.t * 2.6 + i) * 0.12);
        const tgt = tread.lerp(crawl.lerp(breast, W), G);
        solveArm(A.upper, A.fore, A.sh.position, tgt, V(s * 0.9, -0.3, 0.6 - 0.9 * W), 0.29, 0.29);
      }
      return;
    }
    if (this.gun) this.gun.group.visible = climbK < 0;
    if (climbK >= 0) {
      // تسلّق: الإيدين تمسك الحافة وتسحب، والركبة تطلع وبعدين يوگف
      const e = climbK, reach = Math.min(1, e / 0.25), pull = Math.max(0, Math.min(1, (e - 0.2) / 0.5)), knee = Math.max(0, Math.min(1, (e - 0.45) / 0.35)) * (1 - Math.max(0, (e - 0.85) / 0.15));
      this.hips.position.y = 0.96 - knee * 0.12; this.torso.rotation.set(0.5 * pull * (1 - knee * 0.5), 0, 0); this.head.rotation.set(-0.3 * (1 - pull), 0, 0);
      for (let i = 0; i < 2; i++) { const L = this.legs[i]; const up = i === 1 ? knee : knee * 0.4; L.thigh.rotation.x = 1.3 * up + 0.15 * pull; L.shin.rotation.x = -1.7 * up - 0.3 * pull; L.foot.rotation.x = 0.3 * up; }
      for (const A of this.arms) { const hy = 0.9 - pull * 0.95, hz = -0.32 + pull * 0.05; solveArm(A.upper, A.fore, A.sh.position, V(A.side * 0.2, hy * reach + 0.05 * (1 - reach), hz), V(A.side * 0.7, -1, 0.3), 0.29, 0.29); }
      return;
    }
    // الساقان
    for (let i = 0; i < 2; i++) {
      const L = this.legs[i], p = ph + (i ? Math.PI : 0);
      let th = Math.sin(p) * amp * Math.min(1, k * 3) + Math.max(0, Math.sin(p)) * 0.25 * k * k, sh = -Math.max(0, Math.sin(p + 1.4)) * (0.55 + 0.95 * k * k) * Math.min(1, k * 3) - 0.06 * k;
      th += c * 1.25; sh -= c * 2.0;
      if (falling) { const f = this.t * 9 + i * 2; th = 0.35 + Math.sin(f) * 0.5; sh = -0.9 + Math.cos(f) * 0.35; }
      else if (air) { th = 0.55 + c * 0.6 - (i ? 0.25 : 0); sh = -0.95 + (i ? 0.3 : 0); }
      L.thigh.rotation.x = th; L.shin.rotation.x = sh; L.foot.rotation.x = -(th + sh) * 0.6;
    }
    this.hips.position.y = 0.96 - c * 0.4 + (air ? 0 : Math.abs(Math.cos(ph)) * (0.03 + 0.04 * k) * k - 0.03 * k);
    this.hips.rotation.y = -Math.sin(ph) * 0.07 * k; this.hips.rotation.z = Math.cos(ph) * 0.03 * k;
    // الجذع يتبع زاوية التصويب + تنفّس + ميل جانبي + ارتداد عند الإصابة
    const pitch = st.pitch || 0, lean = st.lean || 0, hurt = st.hurt ?? 9, fl = hurt < 0.3 ? (0.3 - hurt) / 0.3 : 0;
    this.torso.rotation.x = pitch * 0.55 + c * 0.25 + k * k * 0.22 - fl * 0.28;
    this.torso.rotation.z = -lean * 0.32;
    this.hips.position.x = lean * 0.06;
    this.head.rotation.x = pitch * 0.45 - c * 0.15 + fl * 0.15;
    this.head.rotation.z = lean * 0.12;
    this.torso.rotation.y = Math.sin(ph) * 0.06 * k;
    this.chest.scale.set(1, 1 + Math.sin(this.t * 1.7) * 0.008 * (1 - k), 1 + Math.sin(this.t * 1.7) * 0.012 * (1 - k));
    // أذيال المعطف: تتبع الساقين وتتطاير خلفه عند الجري وترفرف بلطف
    for (const T of this.tails) {
      const fl2 = Math.sin(this.t * 9 + T.side * 1.7) * 0.05 * k + Math.sin(this.t * 2.1 + T.side) * 0.015;
      if (T.kind === 'front') { const leg = this.legs[T.side < 0 ? 0 : 1].thigh.rotation.x; T.g.rotation.set(Math.max(-0.1, leg * 0.92) - k * 0.12 + fl2, 0, T.side * (0.04 + c * 0.25)); }
      else if (T.kind === 'back') T.g.rotation.set(-(0.06 + k * 0.55 + (air ? 0.4 : 0) + c * 0.5) + fl2, 0, 0);
      else T.g.rotation.set(-k * 0.3 + fl2, 0, T.side * (0.06 + k * 0.12 + c * 0.3));
    }
    // السلاح واليدان
    const P = this.gun ? this.gun.P : null, g = this.gun ? this.gun.group : null;
    let grip, fore;
    if (g) {
      const pistol = P.pistol, knife = P.knife, nade = P.nade;
      const recoil = Math.max(0, st.fireT || 0), stab = knife ? st.stab || 0 : 0;
      const base = knife ? V(0.2 - stab * 0.12, 0.28 + stab * 0.16, -0.3 - stab * 0.42) : nade ? V(0.18, 0.42, -0.25) : pistol ? V(0.06, 0.44, -0.42) : V(0.11, 0.36, -0.2);
      if (st.reloading) base.add(V(-0.03, -0.06, 0.04));
      g.position.copy(base).add(V(0, recoil * 0.01, recoil * 0.06));
      g.rotation.set(st.reloading ? -0.35 : recoil * 0.12 - stab * 0.5, 0, st.reloading ? 0.3 : 0);
      g.updateMatrix();
      grip = V(...P.grip).applyMatrix4(g.matrix); fore = V(...P.fore).applyMatrix4(g.matrix);
      if (st.reloading) fore = V(0.04, 0.22, -0.2);
      if (pistol) fore = grip.clone().add(V(-0.03, -0.01, 0.01));
      if (knife || nade) fore = V(-0.2, 0.18, -0.12);
    } else {
      // إيدين فاضية: نازلة طبيعي جنب الجسم، تتمرجح بالمشي، وبالركض تنثني 90° وتضخ قدّام وورا
      const sw = Math.sin(ph) * Math.min(1, k * 3), runK = Math.max(0, Math.min(1, (k - 0.55) / 0.3));
      const hang = (s, w) => V(s * 0.25, -0.08 + Math.abs(w) * 0.05, -0.02 - w * 0.2), pump = (s, w) => V(s * 0.2, 0.1 + Math.max(0, w) * 0.16, -0.12 - w * 0.3);
      grip = hang(1, -sw).lerp(pump(1, -sw), runK); fore = hang(-1, sw).lerp(pump(-1, sw), runK);
      if (falling) { grip = V(0.42, 0.55 + Math.sin(this.t * 11) * 0.15, -0.1); fore = V(-0.42, 0.55 + Math.cos(this.t * 11) * 0.15, -0.1); }
    }
    const R = this.arms[1], L = this.arms[0];
    // بدون سلاح: الكوع يأشّر لورا (طبيعي)، ويّا السلاح: لبرّا وتحت
    solveArm(R.upper, R.fore, R.sh.position, grip, g ? V(0.6, -1, 0.3) : V(0.15, -0.4, 1), 0.29, 0.29);
    solveArm(L.upper, L.fore, L.sh.position, fore, g ? V(-0.7, -1, 0.1) : V(-0.15, -0.4, 1), 0.29, 0.29);
  }
  // شكل الجسم (القسم 3): الدهون تعرّض البطن والجذع، والعضلات تعرّض الصدر والذراعين
  body(st) {
    const f = st.fat || 0, m = st.muscle || 0, key = f.toFixed(2) + m.toFixed(2); if (this.bodyKey === key) return; this.bodyKey = key;
    this.torso.scale.set(1 + f * 0.2 + m * 0.1, 1, 1 + f * 0.3 + m * 0.06);
    this.hips.scale.set(1 + f * 0.16, 1, 1 + f * 0.22);
    for (const A of this.arms) A.upper.scale.set(1 + m * 0.3 + f * 0.12, 1, 1 + m * 0.3 + f * 0.12);
  }
  dispose() { this.root.traverse(o => { if (o.isMesh && o.geometry && !geoCache.has(o.geometry)) { } }); }
}

// صورة مصغّرة للشخصية (لشاشة الاختيار)
export function prewarmChars() { for (const id of Object.keys(CHARS)) charMats(id); }
// القسم 8: لبس اللاعب من محل الأزياء والحلاق — مواد جديدة لنموذج واحد بس (ما تأثّر على الآخرين)
// look = { jacket:'#hex', pants:'#hex', shirt:'#hex', hair:'#hex', face:'keep'|'clean'|'stubble'|'beard'|'mustache' }
const dressCache = new Map();
export function dressModel(model, charId, look) {
  if (!model || !look || !CHARS[charId]) return;
  const d = CHARS[charId], M = charMats(charId), key = charId + JSON.stringify(look);
  let N = dressCache.get(key);
  if (!N) {
    const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o));
    N = new Map();
    if (look.jacket) { const jt = TX.fabric(256, { base: hexRgb(look.jacket) }); N.set(M.jacket, std({ map: jt.map, normalMap: jt.normalMap, roughness: 0.9 })); }
    if (look.pants) { const pt = TX.fabric(256, { base: hexRgb(look.pants) }); N.set(M.pants, std({ map: pt.map, normalMap: pt.normalMap, roughness: 0.92 })); }
    if (look.shirt) N.set(M.shirt, std({ color: look.shirt, roughness: 0.9 }));
    if (look.hair) { const ht = TX.fabric(128, { base: hexRgb(look.hair) }); N.set(M.hair, std({ color: look.hair, map: ht.map, roughness: 0.75 })); }
    if (look.face && look.face !== 'keep') {
      const f = Object.assign({}, d.faceOpt || {}), hc = look.hair || d.hair;
      delete f.beard; delete f.beardA; delete f.beardTex; delete f.stubble; delete f.mustache;
      if (look.face === 'stubble') f.stubble = 'rgba(30,20,14,0.42)';
      if (look.face === 'beard') { f.beard = hc; f.beardA = 0.92; f.beardTex = true; f.mustache = hc; }
      if (look.face === 'mustache') f.mustache = hc;
      N.set(M.face, std({ map: TX.face(256, Object.assign({ skin: d.skin }, f)), roughness: 0.6 }));
    }
    dressCache.set(key, N);
  }
  const swap = m0 => N.get(m0) || m0;
  model.root.traverse(o => { if (!o.isMesh) return; if (!o.userData.dress0) o.userData.dress0 = o.material; const b = o.userData.dress0; o.material = Array.isArray(b) ? b.map(swap) : swap(b); });
}
