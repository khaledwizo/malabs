// القسم 14 (ب): تشغيل منطقة «تلّ الحسم» — البرج الكبير بكشّافه الدوّار، مدافع البطّارية (تقصف المدينة من بعيد)،
// صاري الاتصالات، ملاجئ الذخيرة، مروحيّات الغزاة بالمهبط، وعلم القلعة (يتبدّل بعلمنا بعد «الحسم»).
// كل شي يتدمّر يبقى مدمّراً (يُحفظ بحالة الشمال S)
import * as THREE from 'three';
import { N } from '../world/maps/northdata.js';
import { Audio } from '../core/audio.js';

const M = {}; const mat = (k, o) => M[k] || (M[k] = new THREE.MeshStandardMaterial(o));
const bx = (G, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; G.add(o); return o; };
const cy = (G, r, h, m, x, y, z, seg = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); o.position.set(x, y, z); o.castShadow = true; G.add(o); return o; };
const CH = () => mat('nbC', { color: 0x2a2826, roughness: 1 });
const char = G => G.traverse(o => { if (o.isMesh && !o.userData.keep) o.material = CH(); });

function flagTex(ours) {
  const c = document.createElement('canvas'); c.width = 192; c.height = 128; const x = c.getContext('2d');
  if (ours) { x.fillStyle = '#ce1126'; x.fillRect(0, 0, 192, 43); x.fillStyle = '#ffffff'; x.fillRect(0, 43, 192, 42); x.fillStyle = '#000000'; x.fillRect(0, 85, 192, 43); x.fillStyle = '#007a3d'; x.font = 'bold 30px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText('الله أكبر', 96, 65); }
  else { x.fillStyle = '#2a2d30'; x.fillRect(0, 0, 192, 128); x.fillStyle = '#8a9096'; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(40 + k * 34, 30); x.lineTo(64 + k * 34, 64); x.lineTo(40 + k * 34, 98); x.lineTo(52 + k * 34, 98); x.lineTo(76 + k * 34, 64); x.lineTo(52 + k * 34, 30); x.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function installNorthC(P) {
  P.mkZoneC = function () {
    const g = this.g, C = N.C, S = this.S, Z = this.zc = { G: new THREE.Group() }; g.scene.add(Z.G);
    const ir = mat('ncI', { color: 0x5b5f60, roughness: 0.55, metalness: 0.55 }), dk = mat('ncD', { color: 0x2b2d2c, roughness: 0.85 }), ol = mat('arOl', { color: 0x4d5436, roughness: 0.8, metalness: 0.15 }), sn = mat('nbS', { color: 0xeef2f6, roughness: 0.9 }), wd = mat('ncW', { color: 0x6a5238, roughness: 0.9 });
    // ===== البرج الكبير: أربع أرجل حديد، سلالم، كابينة وكشّاف يدور =====
    { const [tx, tz] = C.tower, T = new THREE.Group(); T.position.set(tx, 0, tz); Z.G.add(T);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = bx(T, 0.32, 16.4, 0.32, ir, a * 1.85, 8.2, b * 1.85); l.rotation.set(b * 0.045, 0, -a * 0.045); }
      for (let y = 2; y < 15; y += 2.6) { const w = 4.4 - y * 0.06; for (const s of [-1, 1]) { bx(T, w, 0.1, 0.1, ir, 0, y, s * (w / 2 - 0.05)); bx(T, 0.1, 0.1, w, ir, s * (w / 2 - 0.05), y, 0); } const d = bx(T, w * 1.4, 0.07, 0.07, ir, 0, y + 1.3, w / 2 - 0.05); d.rotation.z = 0.55; }
      bx(T, 4.6, 0.3, 4.6, wd, 0, 16.4, 0); bx(T, 4.0, 2.2, 4.0, wd, 0, 17.65, 0); bx(T, 4.0, 0.7, 4.02, mat('ncG', { color: 0x182028, roughness: 0.15, metalness: 0.5 }), 0, 18.0, 0); bx(T, 4.8, 0.25, 4.8, dk, 0, 18.9, 0); bx(T, 4.9, 0.25, 4.9, sn, 0, 19.1, 0);
      const L = new THREE.Group(); L.position.set(0, 18.0, 2.1); T.add(L); cy(L, 0.35, 0.6, dk, 0, 0, 0.2).rotation.x = Math.PI / 2;
      const beam = new THREE.Mesh(new THREE.ConeGeometry(7, 38, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
      beam.geometry.translate(0, -19, 0); beam.rotation.x = -Math.PI / 2 + 0.38; beam.userData.keep = true; L.add(beam);
      Z.tower = { T, L, beam, fallT: S.tower === 'down' ? 9 : 0 }; if (S.tower === 'down') { T.rotation.z = 1.45; beam.visible = false; char(T); } }
    // ===== مدافع البطّارية: سبطانة طويلة على عربة بذراعين ودرع =====
    Z.guns = C.guns.list.map(([x, z]) => { const G = new THREE.Group(); G.position.set(x, 0, z); Z.G.add(G);
      for (const s of [-1, 1]) { cy(G, 0.55, 0.3, dk, s * 1.15, 0.55, 0.3).rotation.z = Math.PI / 2; const tr = bx(G, 0.18, 0.18, 3.6, ol, s * 0.55, 0.3, -1.9); tr.rotation.y = s * 0.22; }
      bx(G, 2.0, 0.35, 1.2, ol, 0, 0.95, 0.3); bx(G, 2.3, 1.3, 0.08, ol, 0, 1.6, 0.95, -0.15); const B = new THREE.Group(); B.position.set(0, 1.35, 0.2); G.add(B);
      bx(B, 0.55, 0.5, 1.6, ol, 0, 0, -0.2); const brl = cy(B, 0.13, 4.6, dk, 0, 0.05, 2.6, 10); brl.rotation.x = Math.PI / 2; cy(B, 0.2, 0.5, dk, 0, 0.05, 4.9, 10).rotation.x = Math.PI / 2; B.rotation.x = -0.42;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 0, depthWrite: false, fog: false })); fl.position.set(0, 0.05, 5.4); fl.userData.keep = true; B.add(fl);
      const o = { G, B, fl, x, z, t: Math.random() * 6 }; if (S.guns === 'down') { char(G); B.rotation.x = 0.25; B.rotation.z = 0.5; fl.visible = false; } return o; });
    // ===== صاري الاتصالات بصحونه =====
    { const [mx, mz] = C.comms.mast, T = new THREE.Group(); T.position.set(mx, 0, mz); Z.G.add(T);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = bx(T, 0.16, 24, 0.16, ir, a * 1.1, 12, b * 1.1); l.rotation.set(b * 0.035, 0, -a * 0.035); }
      for (let y = 2; y < 23; y += 2.2) { const w = 2.3 - y * 0.05; bx(T, w, 0.06, 0.06, ir, 0, y, w / 2); bx(T, w, 0.06, 0.06, ir, 0, y, -w / 2); bx(T, 0.06, 0.06, w, ir, w / 2, y, 0); bx(T, 0.06, 0.06, w, ir, -w / 2, y, 0); }
      cy(T, 0.05, 7, ir, 0, 27, 0, 6); for (const [y, r] of [[15, 0.9], [19, 0.7]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, 0.9), mat('nrW', { color: 0xe8ecef, roughness: 0.5, metalness: 0.2 })); d.position.set(0.9, y, 0.4); d.rotation.x = -Math.PI / 2 + 0.2; d.rotation.z = -0.6; T.add(d); }
      const blink = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a20, fog: false })); blink.position.y = 30.5; blink.userData.keep = true; T.add(blink);
      Z.mast = { T, blink, fallT: S.comms === 'down' ? 9 : 0 }; if (S.comms === 'down') { T.rotation.x = 1.4; blink.visible = false; char(T); } }
    // ===== أبواب الملاجئ وحطامها =====
    Z.ammo = new THREE.Group(); Z.G.add(Z.ammo); if (S.ammo === 'down') this.ammoWreck();
    // ===== علم القلعة =====
    { const [fx, fz] = C.fort.flag, fm = new THREE.MeshStandardMaterial({ map: flagTex(S.fort === 'ours'), side: THREE.DoubleSide, roughness: 0.8 }), geo = new THREE.PlaneGeometry(2.7, 1.8, 12, 4); geo.translate(1.35, 0, 0);
      const F = new THREE.Mesh(geo, fm); F.position.set(fx + 0.1, 11.2, fz); F.userData.keep = true; Z.G.add(F); Z.flag = { F, base: geo.attributes.position.array.slice() }; }
  };
  P.setFlag = function (ours) { const Z = this.zc; if (!Z) return; Z.flag.F.material.map = flagTex(ours); Z.flag.F.material.needsUpdate = true; };
  P.ammoWreck = function () { const Z = this.zc; if (!Z || Z.ammoW) return; Z.ammoW = true; for (const [x, z] of N.C.ammo.bunkers) { const o = bx(Z.ammo, 9, 0.6, 6, CH(), x, 0.3, z - 1); o.rotation.y = (x % 7) * 0.05; for (let k = 0; k < 5; k++) bx(Z.ammo, 1 + k * 0.3, 0.5, 0.8, CH(), x - 4 + k * 2, 0.6 + (k % 2) * 0.4, z + 2.5, 0.3 * k, k, 0.2); } };
  // تفجيرات المنطقة: tower / guns / ammo / comms / helis
  P.blowC = function (kind) {
    const g = this.g, C = N.C, S = this.S, Z = this.zc, D = g.dark; if (S[kind] === 'down') return false; S[kind] = 'down'; this.save();
    const boom = (x, y, z, i, big) => setTimeout(() => { if (g.fx) { g.fx.explosion([x, y, z], 'frag'); if (big) g.fx.explosion([x + 1.5, y + 3, z - 1], 'frag'); } Audio.play('boom', [x, y, z]); g.shake = Math.min(3, (g.shake || 0) + (big ? 1.2 : 0.6)); if (D && D.burn) D.burn(x, z, big ? 3 : 2, big ? 260 : 140); }, i);
    if (kind === 'tower' && Z) { const [x, z] = C.tower; boom(x, 1, z, 0, true); boom(x + 2, 1, z - 1.5, 300); Z.tower.fallT = 0.001; Z.tower.beam.visible = false; setTimeout(() => { char(Z.tower.T); Audio.play('rumble', [x, 8, z]); }, 400); }
    if (kind === 'guns' && Z) Z.guns.forEach((o, i) => { boom(o.x, 1.4, o.z, i * 700, true); setTimeout(() => { char(o.G); o.B.rotation.x = 0.25; o.B.rotation.z = 0.5; o.fl.visible = false; }, i * 700 + 120); });
    if (kind === 'ammo') { C.ammo.bunkers.forEach(([x, z], i) => { boom(x, 2, z, i * 900, true); boom(x - 3, 4, z + 1, i * 900 + 350, true); }); for (let k = 0; k < 9; k++) { const [x, z] = C.ammo.bunkers[k % 3]; boom(x + (Math.random() - 0.5) * 14, 2 + Math.random() * 6, z + (Math.random() - 0.5) * 8, 3200 + k * 650 + Math.random() * 400, false); } setTimeout(() => this.ammoWreck(), 3000); }
    if (kind === 'comms' && Z) { const [x, z] = C.comms.mast; boom(x, 1, z, 0, true); boom(x, 12, z, 400); Z.mast.fallT = 0.001; Z.mast.blink.visible = false; setTimeout(() => char(Z.mast.T), 400); }
    if (kind === 'helis') { const VH = g.vehicles; for (const V of (VH && VH.list) || []) if (V.enemyHeli && !V.dead) { const v = V; setTimeout(() => VH.explode(v), Math.random() * 600); } C.pad.pads.forEach(([x, z], i) => boom(x, 1.5, z, i * 500, true)); }
    return true;
  };
  // مروحيّات الغزاة واقفة بالمهبط (تُفجَّر بمهمّة «المهبط»)
  P.parkEnemyHelis = function () {
    const VH = this.g.vehicles; if (!VH || !VH.list || this.S.helis === 'down') return;
    for (const [hx, hz] of N.C.pad.pads) { if (VH.list.some(V => V.type === 'heli' && Math.hypot(V.x - hx, V.z - hz) < 9)) continue; const me = this.g.mp; if (me && Math.hypot(me.pos[0] - hx, me.pos[2] - hz) < 12) continue; const V = VH.spawn('heli', hx, hz, -Math.PI / 2, { color: 0x30342e, fuel: 0.5 }); V.keep = true; V.locked = true; V.enemyHeli = true; }
  };
  P.tickZoneC = function (dt) {
    const Z = this.zc; if (!Z) return; const g = this.g, me = g.mp, t = this.t, near = me && me.pos[2] < -1560;
    const Tw = Z.tower; if (this.S.tower !== 'down') { Tw.L.rotation.y = Math.sin(t * 0.35) * 1.4 + Math.PI; const night = g.weather && g.weather.cur ? g.weather.cur.night || 0 : 0; Tw.beam.material.opacity = 0.05 + night * 0.14; }
    else if (Tw.fallT > 0 && Tw.fallT < 1.6) { Tw.fallT += dt; Tw.T.rotation.z = Math.min(1.45, Tw.fallT * Tw.fallT * 0.75); if (Tw.fallT >= 1.55) { const [x, z] = N.C.tower; if (g.fx) g.fx.explosion([x - 16, 1, z], 'frag'); Audio.play('boom', [x - 16, 1, z]); g.shake = Math.min(3, (g.shake || 0) + 1.4); } }
    const Ms = Z.mast; if (this.S.comms !== 'down') Ms.blink.visible = Math.sin(t * 4) > 0; else if (Ms.fallT > 0 && Ms.fallT < 1.7) { Ms.fallT += dt; Ms.T.rotation.x = Math.min(1.4, Ms.fallT * Ms.fallT * 0.6); }
    // المدفعية تقصف المدينة: وميض ودويّ بعيد كل بضع ثوانٍ (ما دامت سليمة)
    if (this.S.guns !== 'down' && this.inN) for (const o of Z.guns) { o.t -= dt; if (o.t <= 0) { o.t = 7 + Math.random() * 9; o.fl.material.opacity = 1; o.B.position.z = -0.35; if (near) Audio.play('rumble', [o.x, 2, o.z]); else Audio.play('snipeFar', [o.x, 2, o.z]); } else { o.fl.material.opacity = Math.max(0, o.fl.material.opacity - dt * 6); o.B.position.z += (0.2 - o.B.position.z) * Math.min(1, dt * 3); } }
    // العلم يرفرف
    const F = Z.flag, a = F.F.geometry.attributes.position, b = F.base; for (let i = 0; i < a.count; i++) { const x = b[i * 3]; a.array[i * 3 + 2] = Math.sin(x * 2.2 - t * 5) * 0.18 * (x / 2.7); } a.needsUpdate = true;
  };
}
