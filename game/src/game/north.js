// القسم 13 (أ): تشغيل «جبهة الشمال» — تنبني لمّا يبدأ طور القصة:
// جبال ثلجية حول المنطقة، أرض ثلجية تسدّ الفراغ، خريطة خاصّة بالشمال (تتبدّل حسب مكانك)، ثلج يتساقط وأنت هناك،
// طائرتان واقفتان (المطار الصغير ومطار الشمال) وموقف «رحلة» بالمطارين، الرحلة بالطيران: تطلع من حدود المنطقة بالجوّ فتوصل للثانية،
// القسم الوسطاني من «جسر الصمود» (ينهار بمشهد سينمائي)، قوافل المدرّعات (لغم/درون)، ولمعة منظار القنّاص
import * as THREE from 'three';
import { N, SOUTH_AIR, inNorth } from '../world/maps/northdata.js';
import { buildMountains, buildGroundFill } from '../gfx/mountains.js';
import { MapView } from '../ui/maps.js';
import { Audio } from '../core/audio.js';
import { Economy, fmtIQD } from './economy.js';
import { Input } from '../core/input.js';
import { Assets } from '../core/assets.js';
import { NORTH_FOLK, DPER } from './darkdata.js';
import { installNorthC } from './northc.js';

const KEY = 'rafidain.north.v1';
const load = () => { try { return Object.assign({ bridge: 'up', flights: 0 }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { bridge: 'up', flights: 0 }; } };
const FARE = 50000;
const MAIN_EDGE = [-400, -82, 802, 152]; // حدود العالم الأصلي (souq.js bounds)
const $ = id => document.getElementById(id);
const M = {}; const mat = (k, o) => M[k] || (M[k] = new THREE.MeshStandardMaterial(o));
const bx = (G, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; G.add(o); return o; };
const cy = (G, r, h, m, x, y, z, rz = 0, seg = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = true; G.add(o); return o; };

// مدرّعة مرسومة: «tank» دبّابة بجنزير وبرج ومدفع، «apc» ناقلة جند بثماني عجلات، «truck» شاحنة إمداد عسكرية بغطاء
export function mkArmor(kind) {
  const G = new THREE.Group(), ol = mat('arOl', { color: 0x4d5436, roughness: 0.8, metalness: 0.15 }), dk = mat('arDk', { color: 0x262822, roughness: 0.9 }), tr = mat('arTr', { color: 0x1c1c1a, roughness: 0.95 }), cv = mat('arCv', { color: 0x5c5a40, roughness: 1 }), sn = mat('arSn', { color: 0xeef2f6, roughness: 0.9 });
  if (kind === 'tank') {
    bx(G, 3.3, 1.0, 6.6, ol, 0, 1.0, 0); bx(G, 3.0, 0.5, 1.2, ol, 0, 1.25, -3.5, -0.5); // البدن ومقدّمته المائلة
    for (const s of [-1, 1]) { bx(G, 0.75, 1.05, 7.0, tr, s * 1.55, 0.55, 0); for (let i = 0; i < 6; i++) cy(G, 0.38, 0.6, dk, s * 1.55, 0.42, -2.6 + i * 1.04, Math.PI / 2, 10); bx(G, 0.85, 0.08, 7.1, ol, s * 1.55, 1.1, 0); }
    const T = new THREE.Group(); T.position.set(0, 1.5, 0.4); G.add(T); bx(T, 2.3, 0.75, 2.9, ol, 0, 0.38, 0); bx(T, 1.9, 0.2, 2.2, sn, 0, 0.82, 0.2); cy(T, 0.12, 4.2, dk, 0, 0.42, -3.4, 0, 8).rotation.x = Math.PI / 2; cy(T, 0.22, 0.25, dk, 0.5, 0.95, 0.6);
    G.userData.turret = T;
  } else if (kind === 'apc') {
    bx(G, 2.8, 1.5, 7.0, ol, 0, 1.45, 0); bx(G, 2.6, 0.6, 1.4, ol, 0, 1.6, -3.9, -0.6); bx(G, 2.3, 0.15, 4.5, sn, 0, 2.27, 0.6);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) cy(G, 0.55, 0.45, tr, s * 1.35, 0.55, -2.4 + i * 1.55, Math.PI / 2, 12);
    const T = new THREE.Group(); T.position.set(0, 2.2, -0.8); G.add(T); cy(T, 0.55, 0.45, ol, 0, 0.22, 0); cy(T, 0.06, 1.9, dk, 0, 0.3, -1.1, 0, 6).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) bx(G, 0.05, 0.4, 0.5, dk, 1.41, 1.6, -1.6 + i * 1.1); G.userData.turret = T;
  } else {
    bx(G, 2.5, 1.7, 2.2, ol, 0, 1.75, -2.9); bx(G, 2.4, 0.6, 1.6, mat('arGl', { color: 0x1a232c, roughness: 0.1, metalness: 0.5 }), 0, 2.2, -3.9, 0.3);
    bx(G, 2.5, 0.35, 5.2, dk, 0, 0.95, 0.9); bx(G, 2.55, 2.2, 5.0, cv, 0, 2.25, 1.0); bx(G, 2.4, 0.18, 4.8, sn, 0, 3.42, 1.0);
    for (const s of [-1, 1]) for (const z of [-2.9, 0.6, 2.1]) cy(G, 0.52, 0.4, tr, s * 1.2, 0.52, z, Math.PI / 2, 12);
  }
  G.traverse(o => { if (o.isMesh) o.userData.noProbe = true; });
  if (kind === 'tank' && Assets.has('tonk_base') && Assets.has('tonk_turret')) swapTonk(G);
  return G;
}
// الدبّابة الحقيقية من OpenGameArt (CC0 «cool low poly tonk»): بدن + برج، نضبط حجمها (7م) ونقعدها على الأرض بدل المرسومة
async function swapTonk(G) {
  try {
    const [b, t] = await Promise.all([Assets.model('tonk_base'), Assets.model('tonk_turret')]), H = new THREE.Group(), T = new THREE.Group(); H.add(b); T.add(t); H.add(T);
    let box = new THREE.Box3().setFromObject(H); const sz = box.getSize(new THREE.Vector3()); if (sz.x > sz.z * 1.2) H.rotation.y = Math.PI / 2;
    H.scale.setScalar(7 / Math.max(sz.x, sz.z, 0.01)); H.updateMatrixWorld(true); box = new THREE.Box3().setFromObject(H); const c = box.getCenter(new THREE.Vector3());
    H.position.set(-c.x, -box.min.y, -c.z); H.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.noProbe = true; } });
    for (const o of G.children.slice()) G.remove(o); G.add(H); G.userData.turret = T;
  } catch (e) { console.warn('tonk', e); }
}
const ARMOR_LEN = { tank: 7.2, apc: 7.6, truck: 7.4 };

export class North {
  constructor(g) { this.g = g; this.S = load(); this.inN = false; this.convoys = []; this.t = 0; this.cam = null; }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { } }
  get bridgeDown() { return this.S.bridge === 'down'; }
  start() {
    const g = this.g; this.on = true; if (!this.inN || !this.mainView) this.mainView = g.mapView;
    if (!this.built) { this.built = true; try { this.build(); } catch (e) { console.warn('north build', e); } }
    this.planeT = 0;
  }
  stop() { this.on = false; this.clearFolk(); this.dropDrones(); this.dropMines(); for (const C of this.convoys) this.dropConvoy(C); this.convoys = []; if (this.inN) this.leave(); this.endCine(); this.glint(null); }
  build() {
    const g = this.g, [X0, Z0, X1, Z1] = N.rect;
    if (g.Q) { this.mts = buildMountains([X0 - 10, Z0 - 4, X1 + 4, Z1 + 4], [], 'snow'); g.scene.add(this.mts); try { const gf = buildGroundFill(g.world, N.rect, 170, [0.84, 0.86, 0.9]); if (gf) { gf.name = 'northFill'; g.scene.add(gf); } } catch (e) { console.warn('north fill', e); } }
    // خريطة الشمال: بنفس صنف الخرائط، بمستطيلها وألوانها الثلجية
    const pois = ((g.info && g.info.pois) || []).filter(p => inNorth(p.x, p.z));
    this.view = new MapView(g.world, {
      mapRect: [X0 - 2, Z0 - 2, X1 + 2, Z1 + 2], ground: 'snow', pois,
      zones: [['gorge', X0, N.gorge.z0, X1, N.gorge.z1], ['ice', X0, -1533, X1, -1527], ['paved', N.airport.x0, N.airport.z0, N.airport.x1, N.airport.z1], ['village', N.village.x0, N.village.z0, N.village.x1, N.village.z1], ['gorge', X0, N.C.gully.z0, X1, N.C.gully.z1], ['paved', N.C.pad.x0, N.C.pad.z0, N.C.pad.x1, N.C.pad.z1], ['village', N.C.fort.x0, N.C.fort.z0, N.C.fort.x1, N.C.fort.z1]],
      roads: [[[N.supply[0][0], N.supply[0][1]], [N.supply[3][0], N.supply[3][1]]], [[N.C.road, N.supply[0][1]], [N.C.road, Z0 + 6]], [[X0 + 6, N.C.croad], [X1 - 6, N.C.croad]]],
      areas: [{ name: 'جبهة الشمال', x: -60, z: -1300, big: true }, { name: 'مدينة الثلج', x: -95, z: -1355 }, { name: 'مطار الشمال', x: 345, z: -1222 }, { name: 'قرية الجبل', x: 360, z: -1415 }, { name: 'الوادي العميق', x: -60, z: -1530 }, { name: 'جسر الصمود', x: N.bridge.x, z: -1508 }, { name: 'معسكر الغزاة', x: N.base.c[0], z: N.base.c[1] }, { name: 'طريق الإمداد', x: 340, z: -1580 }, { name: 'تلّ الحسم', x: 60, z: -1760, big: true }, { name: 'خطّ الخندق', x: -40, z: -1696 }, { name: 'وادي الجليد', x: -120, z: -1810 }, { name: 'الثلوج العالية', x: -160, z: -1868 }, { name: 'قلعة الحسم', x: N.C.fort.c[0], z: N.C.fort.c[1] }, { name: 'المهبط', x: N.C.pad.c[0], z: N.C.pad.c[1] }],
    });
    if (this.mainView) this.view.g = this.mainView.g;
    this.mkSpan();
    if (this.bridgeDown) this.applyDown(true);
    this.mkRadar(); this.applyProps(); try { this.mkZoneC(); } catch (e) { console.warn('zoneC', e); }
  }
  // ===================== المنطقة: الخريطة، الثلج، الشعار =====================
  update(dt) {
    if (!this.on) return; this.t += dt; const g = this.g, me = g.mp; if (!me) return;
    const P = g.drive ? [g.drive.x, g.drive.z] : [me.pos[0], me.pos[2]], now = inNorth(P[0], P[1], 30);
    if (now !== this.inN) { if (now) this.enter(); else this.leave(); }
    if (this.inN && g.weather && !g.weather.zone) g.weather.setZone('north');
    if ((this.planeT -= dt) <= 0) { this.planeT = 6; this.parkPlanes(); }
    for (const C of this.convoys) this.tickConvoy(C, dt);
    if (this.inN) this.tickFolk(dt, me);
    this.tickGlint(dt);
    if (this.fall) this.tickFall(dt);
    this.tickDrones(dt); this.tickCrates(dt); this.tickZoneC(dt);
    if (this.radar && !this.radar.down) this.radar.dish.rotation.y += dt * 0.9; else if (this.radar && this.radar.fallT < 1.4) { this.radar.fallT += dt; this.radar.G.rotation.z = Math.min(1.35, this.radar.fallT * this.radar.fallT * 0.9); }
  }
  enter() { const g = this.g; this.inN = true; this.popFolk(); if (this.view) g.mapView = this.view; if (g.weather) g.weather.setZone('north'); if (g.ui.banner) g.ui.banner('جبهة الشمال', 'مدينة الثلج · الوادي العميق · جسر الصمود', '', 3.2); }
  leave() { const g = this.g; this.inN = false; this.clearFolk(); if (this.mainView) g.mapView = this.mainView; if (g.weather) g.weather.setZone(null); }
  // ===================== أهل مدينة الثلج: يمشون بين الشوارع بثياب شتوية، ويهربون من الرصاص =====================
  streetPt() { const R = Math.random; if (R() < 0.55) { const z = N.ew[Math.floor(R() * N.ew.length)] + (R() < 0.5 ? -1 : 1) * (N.hw + 0.9); return [-225 + R() * 340, z]; } const x = N.ns[Math.floor(R() * N.ns.length)] + (R() < 0.5 ? -1 : 1) * (N.hw + 0.9); return [x, -1470 + R() * 225]; }
  popFolk() {
    const A = this.g.ambient; if (!A || !A.on || this.folk) return; this.folk = [];
    const LK = ['mountain', 'citizen', 'elder2', 'woman', 'youth', 'mountain', 'woman', 'citizen', 'mountain', 'elder2', 'youth', 'woman'];
    for (let i = 0; i < LK.length; i++) { const [x, z] = this.streetPt(), w = A.spawn(LK[i], x, z, { name: 'من أهل الشمال', sp: 0.9 + Math.random() * 0.35, seed: 3100 + i * 19 }); w.stroll = false; w.wait = Math.random() * 5; w.northFolk = true; this.folk.push(w); }
    // أهل القرية حول بيوتهم
    for (let i = 0; i < 5; i++) { const V = N.village, w = A.spawn(i % 2 ? 'mountain' : 'woman', V.x0 + 10 + Math.random() * (V.x1 - V.x0 - 20), V.c[1] + (Math.random() - 0.5) * 8, { name: 'من أهل القرية', sp: 0.85, seed: 3400 + i * 23 }); w.stroll = false; w.wait = Math.random() * 6; w.village = true; this.folk.push(w); }
  }
  clearFolk() { if (!this.folk) return; for (const w of this.folk) if (!w.dead) w.remove(); const A = this.g.ambient; if (A) A.walkers = A.walkers.filter(w => !w.dead); this.folk = null; }
  tickFolk(dt, me) {
    if (!this.folk) return; const D = this.g.dark, hot = D && D.hot && D.hot();
    for (const w of this.folk) { if (w.dead || !w.c.alive) continue;
      if (hot && !w.fled && Math.hypot(w.n.x - me.pos[0], w.n.z - me.pos[2]) < 45) { w.fled = true; w.sp = 3.4; const a = Math.atan2(w.n.z - me.pos[2], w.n.x - me.pos[0]); w.goTo(w.n.x + Math.cos(a) * 30, w.n.z + Math.sin(a) * 30); continue; }
      if (D && Math.hypot(w.n.x - me.pos[0], w.n.z - me.pos[2]) < 2.6 && (w.talkCd || 0) < this.t && !this.g.cine) { w.talkCd = this.t + 45; const S = D.S.done || {}, L = [...NORTH_FOLK.general, ...(!S.tr1 ? NORTH_FOLK.mukhtar : []), ...(!S.tr2 ? NORTH_FOLK.salwan : []), ...(S.nf6 && !S.rc12 ? NORTH_FOLK.after : []), ...(S.tr2 && !S.tr3 ? NORTH_FOLK.nizar : []), ...(S.tr3 && !S.tr4 ? NORTH_FOLK.rayyan : []), ...(S.rc3 && !S.tr5 ? NORTH_FOLK.sabri : []), ...(S.rc7 && !S.tr6 ? NORTH_FOLK.firas : []), ...(S.rc12 ? NORTH_FOLK.free : [])]; D.bark(w, DPER.nfolk, L[Math.floor(Math.random() * L.length)]); w.c.focus && w.c.focus(me.pos[0], me.pos[2], 3); }
      if (!w.path && (w.wait -= dt) <= 0) { if (w.village) { const V = N.village; w.goTo(V.x0 + 10 + Math.random() * (V.x1 - V.x0 - 20), V.c[1] + (Math.random() - 0.5) * 10); } else { const [x, z] = this.streetPt(); w.goTo(x, z); } w.wait = 3 + Math.random() * 8; w.fled = false; w.sp = 0.9 + Math.random() * 0.3; }
    }
  }
  // ===================== الطائرات الواقفة والرحلات =====================
  parkPlanes() {
    const VH = this.g.vehicles; if (!VH || !VH.list) return; this.parkEnemyHelis();
    for (const [hx, hz] of [N.heliPad, SOUTH_AIR.heliPad]) { if (VH.list.some(V => V.type === 'heli' && !V.dead && Math.hypot(V.x - hx, V.z - hz) < 30)) continue; const me = this.g.mp; if (me && Math.hypot(me.pos[0] - hx, me.pos[2] - hz) < 10) continue; const V = VH.spawn('heli', hx, hz, Math.PI / 2, { color: 0x3a4a32, fuel: 1 }); V.keep = true; V.locked = false; }
    for (const A of [N.airport, SOUTH_AIR]) { const [x, z, yaw] = A.park; if (VH.list.some(V => V.type === 'plane' && !V.dead && Math.hypot(V.x - x, V.z - z) < 40)) continue; const me = this.g.mp; if (me && Math.hypot(me.pos[0] - x, me.pos[2] - z) < 12) continue; const V = VH.spawn('plane', x, z, yaw, { color: 0xf2f2f0, fuel: 1 }); V.keep = true; V.locked = false; V.northPlane = true; }
    // الحطام القديم يختفي بعد مدّة
    for (const V of VH.list.slice()) if ((V.type === 'plane' || V.type === 'heli') && V.dead && V.leftDeadT === undefined) V.leftDeadT = this.t; else if ((V.type === 'plane' || V.type === 'heli') && V.dead && this.t - V.leftDeadT > 90 && V !== VH.drive) VH.remove(V);
  }
  // الطائرة طالعة من حدود منطقتها وهي بالجوّ: رحلة للمنطقة الثانية (تنزل واقفة على مدرج الوصول)
  planeEdge(V) {
    if (this.transit) return; const inside = inNorth(V.x, V.z), E = MAIN_EDGE, m = 25;
    const out = inside ? (V.x < N.rect[0] + m || V.x > N.rect[2] - m || V.z < N.rect[1] + m || V.z > N.rect[3] - m) : (V.x < E[0] + m || V.x > E[2] - m || V.z < E[1] + m || V.z > E[3] - m);
    if (!out || (V.airT || 0) < 2.5) return;
    const to = inside ? SOUTH_AIR : N.airport;
    this.transit = true; const f = this.fade(true, inside ? '✈ في الطريق إلى المطار الصغير — بغداد…' : '✈ في الطريق إلى جبهة الشمال…'); Audio.play('ui');
    setTimeout(() => { const [x, z, yaw] = to.land; V.x = x; V.z = z; V.yaw = yaw; V.air = false; V.vy = 0; V.speed = 0; V.thrL = 0.15; V.pitch = 0; V.roll = 0; V.y = this.g.vehicles.ground(V, x, z); this.g.vehicles.place(V); this.g.yaw = yaw; this.S.flights++; this.save(); }, 900);
    setTimeout(() => { this.fade(false); this.transit = false; this.g.ui.toast(inside ? '🛬 وصلتَ المطار الصغير' : '🛬 وصلتَ مطار الشمال — البرد قارس!'); }, 2100);
    void f;
  }
  fade(on, text) { let f = $('fadeFx'); if (!f) { f = document.createElement('div'); f.id = 'fadeFx'; document.body.appendChild(f); } if (text !== undefined) f.textContent = text; f.classList.toggle('on', on); return f; }
  // موقف الرحلات: يطيّرك بالطائرة الكبيرة (مشهد قصير) — بعد مهمّة «جناح للشمال»
  interact(me) {
    if (!this.on || this.g.drive) return null;
    for (const [A, toN] of [[SOUTH_AIR, true], [N.airport, false]]) {
      const [kx, kz] = A.kiosk; if (Math.hypot(kx - me.pos[0], kz - me.pos[2]) > 2.8) continue;
      const D = this.g.dark, open = D && D.S && D.S.done && D.S.done.rt6;
      if (!open) return { label: '✈ الرحلات إلى الشمال متوقّفة', fn: () => this.g.ui.toast('الرحلاتُ متوقّفة بسبب الحرب — كلِّم الكابتن نوري في المطار الصغير') };
      return { label: `✈ رحلة إلى ${toN ? 'مطار الشمال' : 'المطار الصغير'} · ${fmtIQD(FARE)}`, fn: () => this.fly(toN) };
    }
    return null;
  }
  fly(toN) {
    if (this.transit) return; if (!Economy.spend(FARE)) { this.g.ui.toast('ثمن التذكرة ' + fmtIQD(FARE)); return; }
    const me = this.g.mp; if (!me) return; this.transit = true; this.fade(true, toN ? '✈ رحلة إلى جبهة الشمال — اربط الحزام…' : '✈ رحلة العودة إلى بغداد…'); Audio.play('heli', [me.pos[0], 1, me.pos[2]]);
    setTimeout(() => { const A = toN ? N.airport : SOUTH_AIR, [kx, kz] = A.kiosk; me.pos[0] = kx + (toN ? 0 : 0); me.pos[2] = kz + (toN ? 2.5 : -2.5); me.pos[1] = 0.1; me.vel[0] = me.vel[1] = me.vel[2] = 0; this.S.flights++; this.save(); }, 1100);
    setTimeout(() => { this.fade(false); this.transit = false; this.g.ui.toast(toN ? '🛬 وصلتَ مطار الشمال' : '🛬 وصلتَ المطار الصغير'); }, 2600);
  }
  // ===================== القسم 14 (أ): درونات استطلاع العدوّ (هدف للرماية) =====================
  spawnDrones(n, c, rad) {
    const g = this.g, C = g.combat; if (!C) return []; C.targets = C.targets || []; this.drones = this.drones || [];
    const body = mat('ndB', { color: 0x2a2d30, roughness: 0.5, metalness: 0.5 }), red = mat('ndR', { color: 0xff2020, emissive: 0xff1010, emissiveIntensity: 1.5 });
    for (let i = 0; i < n; i++) {
      const G = new THREE.Group(); bx(G, 0.5, 0.14, 0.5, body, 0, 0, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { bx(G, 0.5, 0.05, 0.05, body, a * 0.35, 0.02, b * 0.35, 0, a * b * 0.785); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.01, 12), mat('ndP', { color: 0x111111, transparent: true, opacity: 0.45 })); r.position.set(a * 0.5, 0.08, b * 0.5); G.add(r); }
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), red); l.position.y = -0.1; G.add(l); g.scene.add(G);
      const D = { G, x: c[0], y: 18, z: c[1], r: 0.9, hp: 40, ph: i / n * Math.PI * 2, sp: 0.18 + Math.random() * 0.12, rad: rad * (0.5 + Math.random() * 0.5), h: 14 + Math.random() * 12, c, dead: false, fall: 0 };
      D.hit = (dmg, by) => { if (D.dead) return; D.hp -= dmg; Audio.play('hitmark'); if (D.hp <= 0) { D.dead = true; D.vy = 0; if (g.fx) g.fx.explosion([D.x, D.y, D.z], 'frag'); Audio.play('boom', [D.x, D.y, D.z]); } };
      this.drones.push(D); C.targets.push(D);
    }
    return this.drones;
  }
  tickDrones(dt) {
    if (!this.drones || !this.drones.length) return;
    for (const D of this.drones) { if (D.gone) continue;
      if (!D.dead) { D.ph += dt * D.sp; D.x = D.c[0] + Math.cos(D.ph) * D.rad; D.z = D.c[1] + Math.sin(D.ph * 1.3) * D.rad * 0.8; D.y = D.h + Math.sin(D.ph * 3) * 2; D.G.position.set(D.x, D.y, D.z); D.G.rotation.y = -D.ph; D.G.rotation.z = Math.sin(D.ph * 2) * 0.15; }
      else { D.vy = (D.vy || 0) - 14 * dt; D.y += D.vy * dt; D.G.rotation.x += dt * 6; D.G.position.set(D.x, D.y, D.z); const gy = this.g.world.groundBelow ? (this.g.world.groundBelow(D.x, D.y + 1, D.z, 0.3, 60) ?? 0) : 0; if (D.y <= gy + 0.1) { D.gone = true; this.g.scene.remove(D.G); if (this.g.fx) this.g.fx.explosion([D.x, gy + 0.3, D.z], 'frag'); } } }
  }
  dropDrones() { for (const D of this.drones || []) { D.dead = true; D.gone = true; this.g.scene.remove(D.G); } const C = this.g.combat; if (C && C.targets) C.targets = C.targets.filter(t => !(this.drones || []).includes(t)); this.drones = []; }
  // ===================== صناديق الإمداد بمظلّات (إنزال جوّي) =====================
  dropCrate(x, y, z) {
    const g = this.g, G = new THREE.Group(); bx(G, 1.2, 1.0, 1.2, mat('ncW', { color: 0x7a5a32, roughness: 0.9 }), 0, 0, 0); bx(G, 1.25, 0.12, 1.25, mat('ncS', { color: 0x2e5a2e, roughness: 0.8 }), 0, 0.3, 0);
    const ch = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), mat('ncP', { color: 0xf2f2f2, roughness: 0.8, side: THREE.DoubleSide })); ch.position.y = 3.6; G.add(ch);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 3.4, 3), mat('nbI', { color: 0x2c2d30 })); l.position.set(a * 0.9, 2.1, b * 0.9); l.rotation.set(b * 0.25, 0, -a * 0.25); G.add(l); }
    G.position.set(x, y, z); g.scene.add(G); (this.crates = this.crates || []).push({ G, ch, vy: -4, land: false, t: 0 }); Audio.play('pin');
  }
  tickCrates(dt) { for (const C of this.crates || []) { C.t += dt; if (C.land) { if (C.t > 60) { this.g.scene.remove(C.G); C.gone = true; } continue; } const gy = this.g.world.groundBelow ? (this.g.world.groundBelow(C.G.position.x, C.G.position.y, C.G.position.z, 0.5, 400) ?? 0) : 0; C.G.position.y += C.vy * dt; C.G.rotation.y += dt * 0.4; if (C.G.position.y <= gy + 0.5) { C.G.position.y = gy + 0.5; C.land = true; C.t = 0; C.ch.visible = false; Audio.play('land', [C.G.position.x, gy, C.G.position.z]); } } if (this.crates) this.crates = this.crates.filter(c => !c.gone); }
  // ===================== ألغام (تطهير حقل الألغام) =====================
  mkMines(list) {
    const g = this.g, m = mat('nMine', { color: 0x3a4030, roughness: 0.7, metalness: 0.4 }); this.dropMines();
    this.mines = list.map(([x, z]) => { const M = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.1, 12), m); M.position.set(x, 0.03, z); M.visible = false; g.scene.add(M); return { x, z, M, done: false }; }); return this.mines;
  }
  dropMines() { for (const M of this.mines || []) this.g.scene.remove(M.M); this.mines = null; }
  // ===================== تفجير منشآت (مستودع الوقود، محطّة التشويش) =====================
  applyProps() {
    const g = this.g, ch = mat('nbC', { color: 0x2a2826, roughness: 1 });
    if (this.S.depot === 'down' && !this.depotW) { this.depotW = new THREE.Group(); g.scene.add(this.depotW); for (const [tx, tz] of N.depot.tanks) { const c = new THREE.Mesh(new THREE.CylinderGeometry(4.35, 4.0, 3.4, 18, 1, true), ch); c.position.set(tx, 1.7, tz); this.depotW.add(c); const t = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 6.2, 18, 1, true), ch); t.position.set(tx, 3.05, tz); t.scale.set(1.01, 1, 1.01); t.rotation.z = 0.05; this.depotW.add(t); } }
    if (this.S.jammer === 'down' && !this.jamW) { this.jamW = new THREE.Group(); g.scene.add(this.jamW); const [jx, jz] = N.jammer.c; const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 18, 2.6), ch); b.position.set(jx, 9, jz); this.jamW.add(b); const top = new THREE.Mesh(new THREE.BoxGeometry(0.3, 14, 0.3), ch); top.position.set(jx + 6, 1, jz); top.rotation.z = 1.5; this.jamW.add(top); }
  }
  blowProp(kind) {
    if (['tower', 'guns', 'ammo', 'comms', 'helis'].includes(kind)) return this.blowC(kind);
    const g = this.g, D = g.dark, pts = kind === 'depot' ? N.depot.tanks : kind === 'jammer' ? [N.jammer.c, [N.jammer.c[0] + 8, N.jammer.c[1]]] : []; if (!pts.length || this.S[kind] === 'down') return;
    this.S[kind] = 'down'; this.save();
    pts.forEach(([x, z], i) => setTimeout(() => { if (g.fx) { g.fx.explosion([x, 2, z], 'frag'); g.fx.explosion([x + 2, 5, z - 1], 'frag'); } Audio.play('boom', [x, 3, z]); g.shake = Math.min(3, (g.shake || 0) + 1); if (D && D.burn) D.burn(x, z + 5, 3.2, 300); }, i * 650));
    setTimeout(() => this.applyProps(), pts.length * 650 + 200);
  }
  // ===================== رادار المعسكر (مهمّة «تخريب الرادار») =====================
  mkRadar() {
    const g = this.g, [x, z] = N.base.radar, G = new THREE.Group(); G.position.set(x, 0, z); g.scene.add(G);
    const ir = mat('nrI', { color: 0x5a5e62, roughness: 0.55, metalness: 0.6 }), wh = mat('nrW', { color: 0xe8ecef, roughness: 0.5, metalness: 0.2 }), dk = mat('nrD', { color: 0x2c2e30, roughness: 0.8 }), sn = mat('nbS', { color: 0xeef2f6, roughness: 0.9 });
    for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) { const l = bx(G, 0.18, 9.2, 0.18, ir, a * 0.75, 4.6, b * 0.75); l.rotation.set(b * 0.07, 0, -a * 0.07); }
    for (let y = 1.5; y < 9; y += 2.2) { bx(G, 2.4 - y * 0.12, 0.08, 0.08, ir, 0, y, -1.05 + y * 0.05); bx(G, 2.4 - y * 0.12, 0.08, 0.08, ir, 0, y, 1.05 - y * 0.05); bx(G, 0.08, 0.08, 2.4 - y * 0.12, ir, -1.05 + y * 0.05, y, 0); bx(G, 0.08, 0.08, 2.4 - y * 0.12, ir, 1.05 - y * 0.05, y, 0); }
    bx(G, 1.6, 0.3, 1.6, dk, 0, 9.3, 0); const dish = new THREE.Group(); dish.position.set(0, 9.6, 0); G.add(dish);
    const dg = new THREE.SphereGeometry(2.6, 18, 8, 0, Math.PI * 2, 0, 0.75); const d = new THREE.Mesh(dg, wh); d.rotation.x = -Math.PI / 2 - 0.35; d.position.set(0, 1.2, 0.6); d.castShadow = true; dish.add(d); bx(dish, 0.1, 0.1, 2.6, dk, 0, 1.2, -0.6); bx(dish, 0.5, 2.0, 0.4, dk, 0, 0.6, 0.6);
    bx(G, 3.2, 1.8, 2.0, dk, 3.4, 0.9, 1.2); bx(G, 3.3, 0.2, 2.1, sn, 3.4, 1.9, 1.2); bx(G, 0.08, 0.08, 3.0, dk, 1.8, 0.1, 0.3);
    const W = g.world, Dd = { x: x + 0.8, z: z + 0.4, fx: 1, fz: 0, hl: 3.6, hw: 2.0, y0: 0, y1: 2, br: 4.2, ref: 'nradar' }; if (W.dyn) W.dyn.push(Dd);
    this.radar = { G, dish, D: Dd, down: this.S.radar === 'down', fallT: 9 }; if (this.radar.down) { G.rotation.z = 1.35; G.traverse(o => { if (o.isMesh) o.material = mat('nbC', { color: 0x2a2826, roughness: 1 }); }); }
  }
  blowRadar() {
    const g = this.g, R = this.radar; if (!R || R.down) return; R.down = true; R.fallT = 0; this.S.radar = 'down'; this.save(); const [x, z] = N.base.radar;
    if (g.fx) { g.fx.explosion([x, 1, z], 'frag'); setTimeout(() => g.fx && g.fx.explosion([x + 3, 1.5, z + 1], 'frag'), 250); setTimeout(() => g.fx && g.fx.explosion([x, 8, z], 'frag'), 600); } Audio.play('boom', [x, 2, z]); setTimeout(() => Audio.play('boom', [x, 8, z]), 600);
    R.G.traverse(o => { if (o.isMesh) o.material = mat('nbC', { color: 0x2a2826, roughness: 1 }); }); const D = g.dark; if (D && D.burn) { D.burn(x + 3.4, z + 1.2, 2.6, 200); D.burn(x, z, 2, 160); }
  }
  // حاجز كمين: تايرات تحترق وجذع شجرة على طريق الإمداد
  mkRoadblock(x, z) {
    const g = this.g, G = new THREE.Group(); G.position.set(x, 0, z); g.scene.add(G); const rub = mat('nRub', { color: 0x161616, roughness: 0.95 }), wd = mat('nWd', { color: 0x5a3e24, roughness: 0.9 });
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 9, 10), wd); lg.rotation.z = Math.PI / 2; lg.rotation.y = 0.15; lg.position.y = 0.45; lg.castShadow = true; G.add(lg);
    for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.18, 8, 14), rub); t.rotation.x = Math.PI / 2; t.position.set(-3 + i * 2, 0.2 + (i % 2) * 0.36, 1.2); G.add(t); }
    const D = g.dark; if (D && D.burn) D.burn(x - 1, z + 1.2, 1.6, 240); this.rb = G; return G;
  }
  dropRoadblock() { if (this.rb) { this.g.scene.remove(this.rb); this.rb = null; } }
  // ===================== جسر الصمود: القسم الوسطاني =====================
  mkSpan() {
    const g = this.g, Br = N.bridge, [m0, m1] = Br.mid, mid = (m0 + m1) / 2, w = Br.w, x0 = Br.x - w / 2, x1 = Br.x + w / 2;
    const asph = mat('nbA', { color: 0x3a3b3d, roughness: 0.9 }), rust = mat('nbR', { color: 0x7a4a2c, roughness: 0.8, metalness: 0.3 }), iron = mat('nbI', { color: 0x2c2d30, roughness: 0.6, metalness: 0.5 }), snow = mat('nbS', { color: 0xeef2f6, roughness: 0.9 }), white = mat('nbW', { color: 0xe8e8e0, roughness: 0.7 });
    const halves = [];
    for (const [hz, s] of [[m0, 1], [m1, -1]]) { // s: اتجاه الوسط من المفصل
      const H = new THREE.Group(); H.position.set(Br.x, 0, hz); g.scene.add(H); const L = (m1 - m0) / 2;
      bx(H, w, 1.2, L, asph, 0, -0.6, s * L / 2); bx(H, w * 0.9, 0.05, L * 0.9, snow, 0, 0.03, s * L / 2).castShadow = false;
      for (const xx of [-w / 2 - 0.3, w / 2 + 0.3]) { bx(H, 0.6, 2.4, L, rust, xx, -1.2, s * L / 2); bx(H, 0.18, 0.15, L, iron, xx < 0 ? xx - 0.05 : xx + 0.05, 1.12, s * L / 2); for (let z = 0; z < L; z += 2) bx(H, 0.12, 1.15, 0.12, iron, xx < 0 ? xx - 0.05 : xx + 0.05, 0.57, s * (z + 0.5)); }
      for (let z = 1; z < L; z += 3) bx(H, 0.16, 0.02, 1.5, white, 0, 0.022, s * z).castShadow = false;
      halves.push(H);
    }
    // قوس الوسط (نفس معادلة البنّاء): كل قطعة تنضمّ لأقرب نصف
    const arcY = t => -26 + 24 * Math.sin(Math.PI * t), aZ0 = N.gorge.z0 + 1, aZ1 = N.gorge.z1 - 1, n = 26;
    for (const xr of [x0 + 0.6, x1 - 0.6]) for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, za = aZ0 + (aZ1 - aZ0) * t0, zb = aZ0 + (aZ1 - aZ0) * t1, zm = (za + zb) / 2; if (!(zm > m0 - 0.5 && zm < m1 + 0.5)) continue;
      const ya = arcY(t0), yb = arcY(t1), Ls = Math.hypot(zb - za, yb - ya), ang = Math.atan2(yb - ya, zb - za), H = zm < mid ? halves[0] : halves[1];
      const o = bx(H, 1.1, 1.3, Ls + 0.1, rust, xr - Br.x, (ya + yb) / 2, zm - H.position.z, -ang);
      if (i % 2 === 0) { const h = -1.2 - ya; if (h > 0.5) bx(H, 0.45, h, 0.45, iron, xr - Br.x, ya + h / 2, za - H.position.z); }
      void o;
    }
    this.span = { halves, m0, m1 };
  }
  // انهار الجسر (أو كان منهاراً من قبل): نلغي تصادم الوسط، حواجز على الحافّتين، وركام بقاع الوادي
  applyDown(quiet) {
    const g = this.g, W = g.world, Br = N.bridge, [m0, m1] = Br.mid;
    if (W.northDeck && W.bf) for (const i of W.northDeck) { const o = i * 6; W.bf[o + 1] = -9999; W.bf[o + 4] = -9998; }
    if (quiet && this.span) { for (const H of this.span.halves) g.scene.remove(H); this.span = null; }
    if (!this.barriers) {
      this.barriers = []; const red = mat('nbRed', { color: 0xb02a1a, roughness: 0.6 }), wh = mat('nbW', { color: 0xe8e8e0, roughness: 0.7 });
      for (const z of [m0 - 1.2, m1 + 1.2]) {
        const G = new THREE.Group(); G.position.set(Br.x, 0, z); g.scene.add(G); for (let i = 0; i < 6; i++) bx(G, 1.9, 0.9, 0.5, i % 2 ? red : wh, -Br.w / 2 + 1 + i * 2, 0.45, 0);
        const D = { x: Br.x, z, fx: 1, fz: 0, hl: Br.w / 2 + 0.5, hw: 0.35, y0: 0, y1: 1.2, br: Br.w / 2 + 1, ref: 'nbar' }; if (W.dyn) W.dyn.push(D); this.barriers.push({ G, D });
      }
      // ركام بقاع الوادي (يبقى بعد الانهيار)
      const R = new THREE.Group(); g.scene.add(R); const ch = mat('nbC', { color: 0x2a2826, roughness: 1 }), asph = mat('nbA', { color: 0x3a3b3d, roughness: 0.9 }), rust = mat('nbR', { color: 0x7a4a2c, roughness: 0.8, metalness: 0.3 });
      if (quiet) { bx(R, Br.w, 1.2, 15, asph, Br.x - 1, N.gorge.y + 2.5, -1538, 0.5, 0.15, 0.2); bx(R, Br.w, 1.2, 15, asph, Br.x + 1.5, N.gorge.y + 2.2, -1521, -0.45, -0.1, -0.15); for (let i = 0; i < 8; i++) bx(R, 1.1, 1.3, 5 + Math.random() * 4, rust, Br.x - 5 + Math.random() * 10, N.gorge.y + 0.7, -1545 + Math.random() * 30, Math.random() * 0.6, Math.random() * 3, Math.random() * 0.6);
        for (const [dx, dz, k] of [[-2, -1532, 'tank'], [3, -1524, 'apc'], [-4, -1516, 'truck']]) { const A = mkArmor(k); A.position.set(Br.x + dx, N.gorge.y + 0.3, dz); A.rotation.set(0.2, Math.random() * 6, 2.6); A.traverse(o => { if (o.isMesh) o.material = ch; }); R.add(A); } }
      this.rubble = R;
    }
    void m1;
  }
  // ===================== القوافل =====================
  // opt: { path: [[x,z]...], kinds: ['tank','apc',...], speed, gap, stopAt: z (يتوقّف على الجسر), stopFor: ثواني, mine: [x,z] }
  startConvoy(opt) {
    const g = this.g, C = { opt, list: [], s0: 0, speed: opt.speed || 7, state: 'drive', stopT: 0 };
    const L = this.pathLen(opt.path); C.L = L;
    opt.kinds.forEach((k, i) => { const m = mkArmor(k); g.scene.add(m); C.list.push({ k, m, s: -i * (opt.gap || 13), alive: true }); });
    if (opt.mine) { const mm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.12, 14), mat('nMine', { color: 0x3a4030, roughness: 0.7, metalness: 0.4 })); mm.position.set(opt.mine[0], 0.06, opt.mine[1]); g.scene.add(mm); C.mineM = mm; }
    this.convoys.push(C); this.placeConvoy(C); return C;
  }
  pathLen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; }
  at(P, s) { s = Math.max(0, s); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= l || i === P.length - 1) { const t = Math.min(1, s / (l || 1)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]))]; } s -= l; } const e = P[P.length - 1]; return [e[0], e[1], 0]; }
  placeConvoy(C) { for (const v of C.list) { if (!v.alive || v.falling) continue; const [x, z, yaw] = this.at(C.opt.path, C.s0 + v.s); v.x = x; v.z = z; v.m.position.set(x, 0, z); v.m.rotation.set(0, yaw, 0); v.m.visible = C.s0 + v.s >= 0; } }
  tickConvoy(C, dt) {
    if (C.state === 'drive') {
      const lead = C.list[0], me = this.g.mp; let sp = C.speed;
      if (C.opt.stopAt !== undefined && !C.stopped && lead.z !== undefined && lead.z > C.opt.stopAt - 0.5 && lead.z < C.opt.stopAt + 6) { C.stopped = true; C.state = 'stop'; C.stopT = C.opt.stopFor || 25; this.g.ui.toast('⛔ القافلة توقّفت على الجسر لتفحص الطريق!'); }
      C.s0 += sp * dt; this.placeConvoy(C);
      if (C.opt.halt && lead.x !== undefined && Math.hypot(lead.x - C.opt.halt[0], lead.z - C.opt.halt[1]) < 10) { C.state = 'halt'; C.boomAt = [lead.x, lead.z]; Audio.play('crash', [lead.x, 1, lead.z], { k: 0.4 }); }
      if (C.opt.mine && !C.mined) { for (const v of C.list) if (v.alive && Math.hypot(v.x - C.opt.mine[0], v.z - C.opt.mine[1]) < 2.6) { this.mineBoom(C, v); break; } }
      if (C.s0 + C.list[C.list.length - 1].s > C.L) C.state = 'gone';
      if (me && (C.honkT = (C.honkT || 0) - dt) <= 0) { C.honkT = 3.2; Audio.play('rumble', [lead.x || 0, 1, lead.z || 0]); }
    } else if (C.state === 'stop') { if ((C.stopT -= dt) <= 0) { C.state = 'drive'; this.g.ui.toast('⚠ القافلة تتحرّك من جديد!'); } }
    // المدرّعات المحترقة تدخّن
    const fx = this.g.fx; if (fx) for (const v of C.list) if (!v.alive && !v.falling && (v.smT = (v.smT || 0) - dt) <= 0) { v.smT = 0.07; fx.alpha.add(v.m.position.x + (Math.random() - 0.5) * 2, v.m.position.y + 2, v.m.position.z + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 0.4, 1.6, (Math.random() - 0.5) * 0.4, 2.2, 0.5, 2.4, 0.1, 0.1, 0.1, 0.55, -0.3, 0.6); }
  }
  wreck(v) { v.alive = false; const ch = mat('nbC', { color: 0x2a2826, roughness: 1 }); v.m.traverse(o => { if (o.isMesh) o.material = ch; }); if (v.m.userData.turret) { v.m.userData.turret.rotation.set(0.3, 1.2, 0.25); v.m.userData.turret.position.y += 0.4; } }
  mineBoom(C, v) {
    const g = this.g; C.mined = true; C.state = 'boom'; const p = [v.x, 0.8, v.z]; if (C.mineM) { g.scene.remove(C.mineM); C.mineM = null; }
    if (g.fx) { g.fx.explosion(p, 'frag'); setTimeout(() => g.fx && g.fx.explosion([v.x + 1, 1.6, v.z - 1], 'frag'), 200); } Audio.play('boom', p); g.shake = Math.min(3, (g.shake || 0) + 1.2);
    this.wreck(v); v.m.rotation.z = 0.25; v.m.position.y = 0.2; const D = g.dark; if (D && D.burn) { D.burn(v.x, v.z, 2.6, 120); }
    C.boomAt = [v.x, v.z]; const me = g.mp; if (me && me.alive && Math.hypot(me.pos[0] - v.x, me.pos[2] - v.z) < 12) g.sim.damage(me, null, 70, 'qadhif', false);
  }
  dropConvoy(C) { for (const v of C.list) this.g.scene.remove(v.m); if (C.mineM) this.g.scene.remove(C.mineM); this.convoys = this.convoys.filter(o => o !== C); }
  onSpan(v) { const [m0, m1] = N.bridge.mid; return v.alive && Math.abs(v.x - N.bridge.x) < 8 && v.z > m0 - 2 && v.z < m1 + 2; }
  // ===================== الانهيار: مشهد سينمائي =====================
  collapse(C, hitAt) {
    const g = this.g, Br = N.bridge; if (!this.span || this.fall) return false;
    this.S.bridge = 'down'; this.save(); this.applyDown(false);
    const on = C ? C.list.filter(v => this.onSpan(v)) : [];
    for (const v of on) { v.falling = true; const H = v.z < (Br.mid[0] + Br.mid[1]) / 2 ? this.span.halves[0] : this.span.halves[1]; H.attach(v.m); }
    if (C) { C.state = 'boom'; for (const v of C.list) if (!on.includes(v) && v.alive) setTimeout(() => { this.wreck(v); if (g.fx) g.fx.explosion([v.x, 1.2, v.z], 'frag'); Audio.play('boom', [v.x, 1, v.z]); }, 1800 + Math.random() * 1600); }
    this.fall = { t: 0, a: [0, 0], vy: [0, 0], on, hit: hitAt || [Br.x, 0, -1530], booms: 0 };
    const p = this.fall.hit; if (g.fx) { g.fx.explosion(p, 'frag'); for (let i = 1; i < 5; i++) setTimeout(() => g.fx && g.fx.explosion([p[0] + (Math.random() - 0.5) * 8, p[1] + Math.random() * 2, p[2] + (Math.random() - 0.5) * 10], 'frag'), i * 140); }
    Audio.play('boom', p); setTimeout(() => Audio.play('boom', [p[0], p[1] - 10, p[2]]), 700); g.shake = 3;
    this.startCine([[168, 10, -1503], [130, 0, -1510], [108, -10, -1516]], [Br.x, -8, -1531], 7.5, 'انهار «جسر الصمود»... وسقطت القافلة في الوادي!');
    return true;
  }
  tickFall(dt) {
    const F = this.fall, S = this.span, g = this.g; F.t += dt; if (!S) { this.fall = null; return; }
    S.halves.forEach((H, i) => {
      const s = i === 0 ? 1 : -1;
      if (F.t < 1.6) { F.a[i] += (0.15 + F.t * 1.6) * dt; H.rotation.x = s * F.a[i]; }
      else { F.vy[i] += 16 * dt; H.position.y -= F.vy[i] * dt; H.rotation.x += s * dt * 0.5; H.rotation.z += (i ? -1 : 1) * dt * 0.18; H.position.z += s * dt * 1.2;
        if (H.position.y < N.gorge.y + 8 && !H.userData.hit) { H.userData.hit = true; const p = [H.position.x, N.gorge.y + 1, H.position.z + s * 8]; if (g.fx) { g.fx.explosion(p, 'frag'); g.fx.explosion([p[0] + 3, p[1] + 1, p[2] - 2], 'frag'); } Audio.play('boom', p); g.shake = 2.5;
          const D = g.dark; if (D) { (D.fires = D.fires || []).push({ x: p[0], y: N.gorge.y, z: p[2], r: 3.5, t: D.t, until: D.t + 300 }, { x: p[0] + 3, y: N.gorge.y, z: p[2] - 4, r: 2.6, t: D.t, until: D.t + 260 }); } }
        if (H.position.y < N.gorge.y + 2) { H.position.y = N.gorge.y + 2; F.vy[i] = 0; } }
    });
    if (F.t > 1.2 && F.booms < F.on.length && (F.bT = (F.bT || 0) - dt) <= 0) { F.bT = 0.5; const v = F.on[F.booms++]; this.wreck(v); const wp = new THREE.Vector3(); v.m.getWorldPosition(wp); if (g.fx) g.fx.explosion([wp.x, wp.y + 1, wp.z], 'frag'); Audio.play('boom', [wp.x, wp.y, wp.z]); }
    if (F.t > 9) { this.fall = null; }
  }
  // كاميرا المشهد: تمرّ على نقاط بنعومة وتنظر للهدف، بشريطين أسودين وعنوان
  startCine(pts, look, dur, text) {
    const g = this.g; this.cam = { pts, look, dur, t: 0 }; g.cine = true; Input.reset && Input.reset(); document.body.classList.add('ncine');
    let el = $('nCine'); if (!el) { el = document.createElement('div'); el.id = 'nCine'; el.innerHTML = '<i></i><b></b><i></i>'; document.body.appendChild(el); } el.querySelector('b').textContent = text || ''; el.classList.add('on');
  }
  camera(cam, dt) {
    const C = this.cam; if (!C) return false; C.t += dt; const k = Math.min(1, C.t / C.dur), n = C.pts.length - 1, f = k * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, e = u * u * (3 - 2 * u), a = C.pts[i], b = C.pts[i + 1];
    cam.position.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e);
    const sh = (this.g.shake || 0) * 0.03; cam.lookAt(C.look[0] + (Math.random() - 0.5) * sh, C.look[1] + (Math.random() - 0.5) * sh, C.look[2]);
    if (C.t >= C.dur) this.endCine();
    return true;
  }
  endCine() { if (!this.cam) return; this.cam = null; this.g.cine = false; document.body.classList.remove('ncine'); const el = $('nCine'); if (el) el.classList.remove('on'); if (this.onCineEnd) { const f = this.onCineEnd; this.onCineEnd = null; f(); } }
  // ===================== لمعة منظار القنّاص =====================
  glint(p) {
    if (!p) { if (this.gl) this.gl.visible = false; return; }
    if (!this.gl) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.15, 'rgba(255,250,220,.9)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(255,255,240,.9)'; x.fillRect(0, 30, 64, 4); x.fillRect(30, 0, 4, 64);
      this.gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, fog: false })); this.gl.renderOrder = 8; this.g.scene.add(this.gl); }
    this.gl.position.set(p[0], p[1], p[2]); this.gl.visible = true; this.glT = 0;
  }
  tickGlint(dt) { if (!this.gl || !this.gl.visible) return; this.glT += dt; const s = 1.2 + Math.sin(this.glT * 22) * 0.5; this.gl.scale.set(s, s, 1); }
}
installNorthC(North.prototype);
