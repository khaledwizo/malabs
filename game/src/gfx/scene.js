// المشهد: سماء الغروب، الشمس والظلال، الماء، توهّج الفوانيس، ولافتات الخط العربي
import * as THREE from 'three';
import { EPITAPHS } from '../world/epitaphs.js';
import { modelParts, emissiveMats } from './models.js';
import { Batch, boxInto } from './geo.js';
import { makeMaterials, signMat } from './mats.js';

export function gfxKit(Q) {
  const mats = makeMaterials(Q);
  return { THREE, mats, Batch, boxInto, Q };
}

// قبة سماء بتدرّج لوني وقرص شمس/قمر وغيوم ونجوم وومضات برق
export function makeSky(info, sunDir) {
  const g = new THREE.SphereGeometry(900, 32, 16);
  const C = c => new THREE.Color(c);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: C(info.sky.top) }, mid: { value: C(info.sky.mid) }, bot: { value: C(info.sky.bottom) }, sun: { value: new THREE.Vector3(...sunDir).normalize() }, t: { value: 0 },
      night: { value: 0 }, flash: { value: 0 }, cloud: { value: 0.45 }, cloudCol: { value: C(0xffb894) }, sunVis: { value: 1 }, moon: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 top, mid, bot, sun, cloudCol; uniform float t, night, flash, cloud, sunVis, moon; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        float y = vP.y;
        vec3 c = y > 0.0 ? mix(mid, top, pow(clamp(y*1.6,0.,1.), 0.7)) : mix(mid, bot, clamp(-y*4.0,0.,1.));
        float sd = max(dot(vP, sun), 0.0);
        c += (vec3(1.0,0.75,0.45) * pow(sd, 12.0) * 0.55 + vec3(1.0,0.9,0.7) * pow(sd, 900.0) * 6.0) * sunVis;
        // القمر وهالته
        c += moon * (vec3(0.85,0.9,1.0) * smoothstep(0.9993, 0.99955, sd) * 2.2 + vec3(0.25,0.3,0.42) * pow(sd, 60.0) * 0.6);
        float cl = 0.0;
        if (y > 0.02) {
          vec2 uv = vP.xz / (y + 0.25) * 2.0 + vec2(t*0.004 + flash*0.0, t*0.0015);
          cl = n(uv) * 0.6 + n(uv*2.3)*0.3 + n(uv*5.1)*0.1;
          cl = smoothstep(0.62 - cloud * 0.5, 0.9 - cloud * 0.25, cl) * smoothstep(0.02, 0.3, y);
          vec3 cc = cloudCol * (0.8 + 0.4 * n(uv * 3.7)) + vec3(1.0,0.6,0.3)*pow(sd,4.0)*0.5*sunVis;
          c = mix(c, cc, cl * (0.5 + cloud * 0.45));
        }
        // نجوم الليل
        if (night > 0.01 && y > 0.04) { vec2 sp = vP.xz / (y + 0.3) * 70.0; vec2 ip = floor(sp); float hh = h(ip); float st = step(0.982, hh) * smoothstep(0.45, 0.0, length(fract(sp) - 0.5)); c += vec3(0.85,0.9,1.0) * st * night * (0.55 + 0.45*sin(t*2.3 + hh*60.0)) * (1.0 - cl) * smoothstep(0.04, 0.3, y); }
        c += flash * (vec3(0.55,0.6,0.75) * (0.35 + cl * 1.6));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = -10;
  return mesh;
}

// ماء متموّج بسيط (يعكس لون السماء ويتحرك)
function waterMaterial(info) {
  return new THREE.ShaderMaterial({
    transparent: true, fog: true, side: THREE.DoubleSide, // يبين من تحت الماي هم
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { mirror: { value: null }, mirrorM: { value: new THREE.Matrix4() }, useMirror: { value: 0 }, mirrorH: { value: -999 }, t: { value: 0 }, sky: { value: new THREE.Color(info.sky.mid) }, top: { value: new THREE.Color(info.sky.top) }, deep: { value: new THREE.Color(0x16302e) }, sun: { value: new THREE.Vector3(...info.sun.dir).normalize() }, glint: { value: 1 }, rain: { value: 0 }, flash: { value: 0 } }]),
    vertexShader: `varying vec3 vW; varying vec3 vN; varying vec4 vM; uniform float t; uniform mat4 mirrorM;
      #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vM = mirrorM * w; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float t, glint, rain, flash, useMirror, mirrorH; uniform vec3 sky, top, deep, sun; uniform sampler2D mirror; varying vec3 vW; varying vec4 vM;
      #include <fog_pars_fragment>
      void main(){
        vec2 p = vW.xz;
        float w1 = sin(p.x*1.3 + t*1.1) * cos(p.y*1.1 - t*0.8), w2 = sin(p.x*3.1 - t*1.7 + p.y*2.3) * 0.5, w3 = sin(p.y*5.7 + t*2.3) * 0.25;
        float rr = rain * (sin(length(fract(p * 0.7) - 0.5) * 60.0 - t * 14.0) * 0.5 + sin(p.x * 9.1 + p.y * 7.3 + t * 9.0) * 0.5);
        vec3 n = normalize(vec3((w1 + w2) * 0.08 + rr * 0.05, 1.0, (w2 + w3) * 0.08 + rr * 0.05));
        vec3 v = normalize(cameraPosition - vW);
        float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        vec3 r = reflect(-v, n);
        vec3 refl = mix(sky, top, clamp(r.y * 2.2, 0.0, 1.0));
        // مراية حقيقية: البنايات والناس ينعكسون، ويتموّجون ويّا الموج
        if (useMirror > 0.5 && abs(vW.y - mirrorH) < 0.08) { vec2 mu = vM.xy / vM.w + n.xz * 0.22; vec3 mr = texture2D(mirror, clamp(mu, 0.001, 0.999)).rgb; refl = mix(refl, mr, 0.85); }
        vec3 c = mix(deep, refl, 0.12 + fr * 0.7);
        float gl = pow(max(dot(r, sun), 0.0), 60.0);
        c += vec3(1.0,0.78,0.45) * (gl * 2.2 + pow(max(dot(r, sun), 0.0), 8.0) * 0.25) * glint + flash * fr * vec3(0.6,0.65,0.8);
        gl_FragColor = vec4(c, 0.92);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

// توهّج ناعم (sprite) للفوانيس
let glowTex = null;
function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,220,160,1)'); g.addColorStop(0.25, 'rgba(255,170,80,0.5)'); g.addColorStop(1, 'rgba(255,140,40,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c); glowTex.colorSpace = THREE.SRGBColorSpace; return glowTex;
}

// ===== تحميل المناطق حسب المسافة (القسم 1) =====
const CELL = 48;
// مواد التفاصيل الصغيرة: تختفي قبل المباني (LOD بسيط بدون ذاكرة إضافية)
const DETAIL_MATS = new Set(['glass', 'glassDark', 'lattice', 'latticeBlue', 'ammo', 'gold', 'brass', 'copper', 'chrome', 'rubber', 'sack', 'clothRed', 'clothCream', 'clothGreen', 'leafGreen', 'leafDark', 'gunmetal', 'olive', 'tan', 'bone', 'paintWhite']);
// يقسّم دفعة هندسة إلى خلايا حسب مركز كل مثلّث؛ المثلّثات العملاقة (أرض، أسوار) تبقى بخلية عامة ترسم دائماً
function splitCells(bt, size) {
  const P = bt.p, N = bt.n, U = bt.u, C = bt.c, I = bt.i, buckets = new Map();
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const x0 = Math.min(P[a], P[b], P[c]), x1 = Math.max(P[a], P[b], P[c]), z0 = Math.min(P[a + 2], P[b + 2], P[c + 2]), z1 = Math.max(P[a + 2], P[b + 2], P[c + 2]);
    const key = (x1 - x0 > size * 0.9 || z1 - z0 > size * 0.9) ? 'G' : Math.floor((x0 + x1) / 2 / size) + ',' + Math.floor((z0 + z1) / 2 / size);
    let k = buckets.get(key); if (!k) { k = { tris: [], box: key === 'G' ? null : [1e9, 1e9, -1e9, -1e9] }; buckets.set(key, k); }
    k.tris.push(t); if (k.box) { const B = k.box; if (x0 < B[0]) B[0] = x0; if (z0 < B[1]) B[1] = z0; if (x1 > B[2]) B[2] = x1; if (z1 > B[3]) B[3] = z1; }
  }
  const out = [];
  for (const k of buckets.values()) {
    const map = new Map(), p = [], n = [], u = [], col = [], idx = [];
    for (const t of k.tris) for (let j = 0; j < 3; j++) {
      const v = I[t + j]; let r = map.get(v);
      if (r === undefined) { r = p.length / 3; map.set(v, r); p.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); n.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); u.push(U[v * 2], U[v * 2 + 1]); col.push(C[v * 3], C[v * 3 + 1], C[v * 3 + 2]); }
      idx.push(r);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    out.push({ geo: g, box: k.box });
  }
  return out;
}

// يحوّل نتائج الباني إلى شبكات three
export function buildWorldMeshes(B, kit, info) {
  const group = new THREE.Group(), Q = kit.Q;
  const props = new Map(); // id → [[mesh, s, e]]
  const cells = []; // خلايا التحميل حسب المسافة: { x0,z0,x1,z1, det, mesh }
  for (const [key, bt] of B.batches) {
    if (!bt.count) continue;
    const mat = key.split('#')[0];
    const m = kit.mats[mat]; if (!m) { console.warn('no mat', mat); continue; }
    // الهندسة الثابتة تنقسم لخلايا (CELL م) حتى نرسم القريب بس ونخفي البعيد؛ التفاصيل الصغيرة تختفي أبكر (LOD)
    if (!key.includes('#d') && bt.i.length > 600) {
      for (const part of splitCells(bt, CELL)) {
        const mesh = new THREE.Mesh(part.geo, m.mat);
        mesh.castShadow = Q.shadow > 0 && mat !== 'glow' && mat !== 'glass'; mesh.receiveShadow = Q.shadow > 0;
        mesh.matrixAutoUpdate = false; mesh.updateMatrix(); group.add(mesh);
        if (part.box) cells.push({ b: part.box, det: DETAIL_MATS.has(mat), mesh, cast: mesh.castShadow });
      }
      continue;
    }
    const mesh = new THREE.Mesh(bt.build(), m.mat);
    mesh.castShadow = Q.shadow > 0 && mat !== 'glow' && mat !== 'glass';
    mesh.receiveShadow = Q.shadow > 0;
    mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    group.add(mesh);
    for (const [id, s0, e0] of (B.dyn.get(key) || [])) { let L = props.get(id); if (!L) { L = []; props.set(id, L); } L.push([mesh, s0, e0]); }
  }
  // إخفاء/إعادة جسم متحطّم: نطوي رؤوسه داخل الأرض ونحفظ الأصل لإعادته
  const saved = new Map();
  group.userData.setProp = (id, on) => {
    for (const [mesh, s0, e0] of (props.get(id) || [])) {
      const P = mesh.geometry.attributes.position, A = P.array, k = id + ':' + mesh.id + ':' + s0; // جزء لكل مدى (قد يكون للجسم عدّة أجزاء بنفس المادّة)
      if (!on) { if (saved.has(k)) continue; saved.set(k, A.slice(s0 * 3, e0 * 3)); for (let i = s0; i < e0; i++) { A[i * 3 + 1] = -60; } }
      else { const S = saved.get(k); if (!S) continue; A.set(S, s0 * 3); saved.delete(k); }
      P.addUpdateRange(s0 * 3, (e0 - s0) * 3); P.needsUpdate = true;
    }
  };
  // النماذج المرخّصة المكرّرة (فوانيس خشبية، أسماك...) كـ InstancedMesh
  const dummy = new THREE.Object3D();
  const lampInst = []; // [InstancedMesh, attr, L] لنماذج الفوانيس (لإطفاء زجاج المكسور منها)
  for (const [proto, L] of B.inst) {
    for (const { geo, mat } of modelParts(proto, kit.Q.aniso || 4)) {
      const im = new THREE.InstancedMesh(geo, mat, L.length);
      if (proto === 'lantern' && mat.emissiveMap) {
        const at = new THREE.InstancedBufferAttribute(new Float32Array(L.length).fill(1), 1); geo.setAttribute('lampOn', at); lampInst.push([im, at, L]);
        if (!mat.userData.lampPatched) { mat.userData.lampPatched = true; mat.onBeforeCompile = sh => { sh.vertexShader = 'attribute float lampOn;\nvarying float vLampOn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLampOn = lampOn;'); sh.fragmentShader = 'varying float vLampOn;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vLampOn;'); }; }
      }
      L.forEach(([x, y, z, ry, s, sy], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(s, sy, s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
      im.castShadow = Q.shadow > 0; im.receiveShadow = Q.shadow > 0; im.computeBoundingSphere(); group.add(im);
    }
  }
  // توهّج زجاج الفوانيس يتبع شدّة إنارة الشوارع (خافت نهاراً، ساطع ليلاً)
  group.userData.setLampGlow = k => { for (const m of emissiveMats) m.emissiveIntensity = 0.25 + Math.min(2.2, k) * 0.9; };
  // الماء
  const wm = waterMaterial(info), waters = [];
  for (const w of B.water) {
    const g = w.round ? new THREE.CircleGeometry(w.r, 20) : new THREE.PlaneGeometry(w.w, w.d, 1, 1);
    g.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(g, wm); mesh.position.set(w.x, w.y, w.z); mesh.receiveShadow = false; group.add(mesh); waters.push(mesh);
  }
  // اللافتات
  const eps = [];
  for (const s of (B.signs || [])) {
    if (s.opt && s.opt.epitaph != null) { eps.push(s); continue; }
    const g = new THREE.PlaneGeometry(s.w, s.h || s.w / 4);
    const mesh = new THREE.Mesh(g, signMat(s.text, s.opt || {})); mesh.position.set(s.x, s.y, s.z); mesh.rotation.order = 'YXZ'; mesh.rotation.y = s.ry; if (s.rx) mesh.rotation.x = s.rx; mesh.receiveShadow = Q.shadow > 0; group.add(mesh);
  }
  if (eps.length) group.add(epitaphMesh(eps, Q));
  // توهّج الفوانيس
  if (B.glows.length) {
    const pos = new Float32Array(B.glows.length * 3), sizes = new Float32Array(B.glows.length), fl = new Float32Array(B.glows.length);
    B.glows.forEach((g, i) => { pos[i * 3] = g.x; pos[i * 3 + 1] = g.y; pos[i * 3 + 2] = g.z; sizes[i] = g.size; fl[i] = g.fl || 0; });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1)); geo.setAttribute('fl', new THREE.BufferAttribute(fl, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { map: { value: glowTexture() }, scale: { value: 600 }, gain: { value: 1 }, t: { value: 0 } },
      vertexShader: `attribute float size; attribute float fl; uniform float scale, t; varying float vF; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0);
        float k = position.x * 3.7 + position.z * 1.3; float f = 0.78 + 0.22 * (sin(t * 23.0 + k) * 0.5 + sin(t * 7.3 + k * 2.0) * 0.3 + sin(t * 51.0 + k) * 0.2); if (sin(t * 1.7 + k * 5.0) > 0.93) f *= 0.15;
        vF = mix(1.0, f, fl); gl_PointSize = size * scale / -mv.z * (0.7 + 0.3 * vF); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; uniform float gain; varying float vF; void main(){ vec4 c = texture2D(map, gl_PointCoord); gl_FragColor = vec4(c.rgb * 1.2 * gain * vF, c.a * 0.85); }`,
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; group.add(pts); group.userData.glowMat = mat; group.userData.glowSizes = [geo.attributes.size, sizes.slice()];
  }
  // أضواء نقطية حقيقية (محدودة العدد حسب الجودة)
  // مجمّع أضواء نقطية حقيقية: تُسند لأقرب الفوانيس إلى الكاميرا (عدد ثابت حسب الجودة لتفادي إعادة ترجمة الظلال)
  // ضوء واحد لكل فانوس (نحذف المكرّر القريب) — ويمكن إطفاؤه إذا انكسر
  const all = []; for (const l of B.lights) { const dup = all.find(o => (o.x - l.x) ** 2 + (o.y - l.y) ** 2 + (o.z - l.z) ** 2 < 1.1); if (dup) { if (l.intensity > dup.intensity) Object.assign(dup, l); } else all.push({ ...l }); }
  const maxL = [0, 4, 6, 10][Q.details] || 0, pool = [];
  for (let i = 0; i < maxL; i++) { const pl = new THREE.PointLight(0xffb060, 0, 8, 1.6); pl.userData.idx = -1; group.add(pl); pool.push(pl); }
  const flick = (t, i, k) => { if (k === 2) return 0.86 + 0.14 * (Math.sin(t * 13 + i * 7.1) * 0.5 + Math.sin(t * 5.3 + i * 3.7) * 0.3 + Math.sin(t * 29 + i) * 0.2); let f = 0.74 + 0.26 * (Math.sin(t * 23 + i * 7.1) * 0.5 + Math.sin(t * 7.3 + i * 3.7) * 0.3 + Math.sin(t * 51 + i) * 0.2); if (Math.sin(t * 1.7 + i * 5) > 0.93) f *= 0.12; return f; };
  let pickT = 0; const d2 = new Float32Array(all.length);
  group.userData.updateLights = (cx, cy, cz, t, dt, mul) => {
    if (!maxL) return;
    if ((pickT -= dt) <= 0) {
      pickT = 0.25;
      for (let i = 0; i < all.length; i++) { const l = all[i]; d2[i] = l.off ? 1e12 : ((l.x - cx) ** 2 + (l.y - cy) ** 2 + (l.z - cz) ** 2) / (l.intensity * l.intensity + 0.5); }
      const order = [...all.keys()].sort((a, b) => d2[a] - d2[b]).slice(0, maxL), want = new Set(order);
      const free = pool.filter(p => !want.has(p.userData.idx));
      for (const i of order) { if (pool.some(p => p.userData.idx === i)) continue; const p = free.shift(); if (!p) break; const l = all[i]; p.userData.idx = i; p.position.set(l.x, l.y, l.z); p.color.setHex(l.color); p.distance = l.dist * (mul > 1.2 ? 1.25 : 1); p.userData.fade = 0; }
    }
    for (const p of pool) { const i = p.userData.idx; if (i < 0) { p.intensity = 0; continue; } const l = all[i]; p.userData.fade = l.off ? 0 : Math.min(1, (p.userData.fade ?? 1) + dt * 3); p.intensity = l.intensity * mul * p.userData.fade * (l.fl ? flick(t, i, l.fl) : 1); }
  };
  // فانوس انكسر (on=false) أو رجع بجولة جديدة: الضوء والتوهّج وزجاج النموذج قرب النقطة c
  group.userData.lampAt = (c, on) => {
    for (const l of all) if ((l.x - c[0]) ** 2 + (l.y - c[1]) ** 2 + (l.z - c[2]) ** 2 < 0.9) l.off = !on;
    const gs = group.userData.glowSizes; if (gs) { const [at, s0] = gs; B.glows.forEach((g, i) => { if ((g.x - c[0]) ** 2 + (g.y - c[1]) ** 2 + (g.z - c[2]) ** 2 < 0.5) at.array[i] = on ? s0[i] : 0; }); at.needsUpdate = true; }
    for (const [im, at, L] of lampInst) { L.forEach(([x, y, z, ry, sc], i) => { const hx = x + Math.cos(ry) * 1.53 * sc, hz = z - Math.sin(ry) * 1.53 * sc; if ((hx - c[0]) ** 2 + (hz - c[2]) ** 2 < 0.5) at.array[i] = on ? 1 : 0; }); at.needsUpdate = true; }
  };
  group.userData.waters = waters; group.userData.waterMat = wm;
  // تحديث الخلايا: كل خلية تنرسم إذا كانت ضمن مسافة الرؤية (المباني) أو مسافة التفاصيل — حسب مستوى الجودة
  let stT = 0;
  group.userData.cells = cells;
  group.userData.stream = (cx, cz, dt, mul = 1) => {
    if ((stT -= dt) > 0) return; stT = 0.15;
    const V = Q.view * mul, D = Q.detail * mul, SH = (Q.shExt || 40) + 6; let on = 0;
    for (const c of cells) {
      const b = c.b, dx = Math.max(b[0] - cx, 0, cx - b[2]), dz = Math.max(b[1] - cz, 0, cz - b[3]), d = Math.hypot(dx, dz);
      const v = d < (c.det ? D : V); if (c.mesh.visible !== v) c.mesh.visible = v; if (v) on++;
      if (Q.shadow > 0 && c.cast !== false) { const sh = v && d < SH; if (c.mesh.castShadow !== sh) c.mesh.castShadow = sh; } // الظل للقريب بس
    }
    group.userData.cellsOn = on;
  };
  return group;
}

export function setupLights(scene, info, Q, bounds) {
  const sunDir = new THREE.Vector3(...info.sun.dir).normalize();
  const hemi = new THREE.HemisphereLight(info.sky.top, 0x8a6a4a, 0.9); scene.add(hemi);
  const amb = new THREE.AmbientLight(0xffe2c4, 0.25); scene.add(amb);
  const sun = new THREE.DirectionalLight(info.sun.color, info.sun.intensity);
  const cx = (bounds[0] + bounds[2]) / 2, cz = (bounds[1] + bounds[3]) / 2, ext = Math.max(bounds[2] - bounds[0], bounds[3] - bounds[1]) * 0.62;
  sun.position.set(cx + sunDir.x * 120, sunDir.y * 120, cz + sunDir.z * 120); sun.target.position.set(cx, 0, cz);
  scene.add(sun); scene.add(sun.target);
  // الظل يتبع اللاعب بمساحة أصغر (دقّة أعلى بثلاث-أربع مرّات): كانت الخريطة كلها بخريطة ظل واحدة
  // فيصير البكسل ~٢٤سم ويتكسّر ظل الدرج والأروقة. نثبّت المركز على شبكة بكسلات الظل كي لا يرتعش
  const se = Q.shExt || (Q.shadow >= 2048 ? 55 : 40); // قريبة/كاملة حسب الجودة
  if (Q.shadow > 0) {
    sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow);
    const c = sun.shadow.camera; c.left = -se; c.right = se; c.top = se; c.bottom = -se; c.near = 10; c.far = 320; c.updateProjectionMatrix();
    sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.02; sun.shadow.radius = 2;
  }
  const _f = new THREE.Vector3(), _X = new THREE.Vector3(), _Y = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
  const follow = (cam, sd) => {
    if (!(Q.shadow > 0)) return;
    _d.copy(sd || sunDir); if (_d.y < 0.15) { _d.y = 0.15; } _d.normalize();
    cam.getWorldDirection(_f); _f.y = 0; if (_f.lengthSq() < 1e-6) _f.set(0, 0, -1); _f.normalize();
    const tx = cam.position.x + _f.x * se * 0.35, tz = cam.position.z + _f.z * se * 0.35, texel = 2 * se / Q.shadow;
    _X.crossVectors(UP, _d).normalize(); _Y.crossVectors(_d, _X);
    const u = Math.round((tx * _X.x + tz * _X.z) / texel) * texel, v = Math.round((tx * _Y.x + tz * _Y.z) / texel) * texel, w = tx * _d.x + tz * _d.z;
    sun.target.position.set(_X.x * u + _Y.x * v + _d.x * w, _X.y * u + _Y.y * v + _d.y * w, _X.z * u + _Y.z * v + _d.z * w);
    sun.position.copy(sun.target.position).addScaledVector(_d, 140); sun.target.updateMatrixWorld();
  };
  return { sun, hemi, amb, sunDir, follow };
}

// كتابات الشواهد: أطلس واحد (24 شاهد) وشبكة واحدة مدموجة لكل القبور — نص منقوش غامق على الحجر
function epitaphMesh(eps, Q) {
  const C = 4, Rn = 6, cw = 256, ch = 340, cv = document.createElement('canvas'); cv.width = cw * C; cv.height = ch * Rn;
  const x = cv.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
  EPITAPHS.forEach((L, i) => {
    const ox = (i % C) * cw, oy = Math.floor(i / C) * ch;
    // لوح رخام قديم مصفرّ بحافة متآكلة، والكتابة منقوشة غامقة
    const gr = x.createLinearGradient(ox, oy, ox + cw, oy + ch); gr.addColorStop(0, 'rgba(214,204,182,.96)'); gr.addColorStop(1, 'rgba(184,172,150,.96)'); x.fillStyle = gr; x.fillRect(ox + 10, oy + 10, cw - 20, ch - 20);
    for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(90,80,64,${0.05 + Math.random() * 0.12})`; x.fillRect(ox + 10 + Math.random() * (cw - 24), oy + 10 + Math.random() * (ch - 24), 2 + Math.random() * 6, 1 + Math.random() * 3); }
    x.strokeStyle = 'rgba(60,50,38,.7)'; x.lineWidth = 5; x.strokeRect(ox + 20, oy + 20, cw - 40, ch - 40);
    L.forEach((t, k) => {
      const big = k === 1, y = oy + 62 + k * 66 + (k > 1 ? 6 : 0);
      x.font = `${big ? 700 : 500} ${big ? 34 : 28}px "Noto Naskh Arabic","Amiri",serif`;
      x.fillStyle = 'rgba(255,248,232,.35)'; x.fillText(t, ox + cw / 2 + 1.5, y + 1.5, cw - 40); // حافة النقش
      x.fillStyle = 'rgba(30,24,18,.95)'; x.fillText(t, ox + cw / 2, y, cw - 48);
    });
    x.font = '500 24px "Noto Naskh Arabic","Amiri",serif'; x.fillStyle = 'rgba(38,32,26,.85)'; x.fillText('الفاتحة', ox + cw / 2, oy + ch - 40);
  });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const pos = [], uv = [], idx = [];
  eps.forEach((s, n) => {
    const i = s.opt.epitaph % EPITAPHS.length, u0 = (i % C) / C, v1 = 1 - Math.floor(i / C) / Rn, u1 = u0 + 1 / C, v0 = v1 - 1 / Rn;
    const hw = s.w / 2, hh = s.h / 2, c = Math.cos(s.ry), sn = Math.sin(s.ry), b = pos.length / 3;
    // مستوي يواجه +z ثم يدور حول y بزاوية ry
    for (const [lx, ly] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]) pos.push(s.x + lx * c, s.y + ly, s.z - lx * sn);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1); idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = Q.shadow > 0; return mesh;
}
