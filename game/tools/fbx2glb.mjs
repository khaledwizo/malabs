// تحويل شخصية FBX (مع ملفات حركات FBX منفصلة) إلى GLB واحد بكل الحركات — يشتغل بـ node داخل CI
// node fbx2glb.mjs <out.glb> <mesh.fbx> <texDir> [name=anim.fbx ...]
// التكستشرات: نطابق اسم المادّة مع ملفات *_BaseColor/_Normal/_OcclusionRoughnessMetallic.png بالمجلد
import fs from 'fs';
import path from 'path';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { NodeIO } from '@gltf-transform/core';

// بيئة متصفح بسيطة يحتاجها المحمّل والمصدّر
globalThis.self = globalThis; globalThis.window = globalThis;
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend && this.onloadend(); }); } readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend && this.onloadend(); }); } };
const [out, meshF, texDir, ...animArgs] = process.argv.slice(2);
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const L = new FBXLoader(); L.manager.setURLModifier(() => 'data:image/png;base64,'); // ما نحمّل الصور هنا
const quiet = fn => { const w = console.warn; console.warn = () => { }; try { return fn(); } finally { console.warn = w; } };
const root = quiet(() => L.parse(ab(meshF), path.dirname(meshF) + '/'));
const clips = [];
for (const a of animArgs) { const [name, f] = a.split('='); const o = quiet(() => L.parse(ab(f), '')); const c = o.animations[0]; if (!c) { console.log('no anim in', f); continue; } c.name = name;
  // أسماء العظام بملف الحركة (mixamorig) غير عن ملف الشخصية: نطابقها بالبادئة، ونشيل حركة الجذر الأفقية (حركة بمكانها)
  const pre = (() => { let p = null; root.traverse(o => { if (!p && o.isBone && /Hips$/.test(o.name)) p = o.name.replace(/Hips$/, ''); }); return p; })();
  c.tracks = c.tracks.filter(t => !t.name.startsWith('root.')).map(t => { if (pre != null) t.name = t.name.replace(/^mixamorig:?/, pre); if (/Hips\.position$/.test(t.name) && name !== 'die') for (let i = 0; i < t.values.length; i += 3) { t.values[i] = t.values[0]; t.values[i + 2] = t.values[2]; } return t; });
  clips.push(c); }
// تنظيف: نشيل خرائط الصور (تنضاف بعدين)، نخلي المواد قياسية
const matNames = new Set();
root.traverse(o => { if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; const nm = ms.map(m => { matNames.add(m.name); const n = new THREE.MeshStandardMaterial({ name: m.name, color: 0xffffff, roughness: 0.8 }); if (o.isSkinnedMesh) n.skinning = true; return n; }); o.material = Array.isArray(o.material) ? nm : nm[0]; } });
// FBX من ميكسامو بوحدة السنتيمتر: نخلي الطول بالمتر
const box = new THREE.Box3().setFromObject(root), h = box.max.y - box.min.y; const k = h > 10 ? 0.01 : 1; root.scale.multiplyScalar(k);
console.log('height', (h * k).toFixed(2), 'm; materials', [...matNames].join(', '), '; clips', clips.map(c => c.name + ':' + c.duration.toFixed(1)).join(' '));
const ex = new GLTFExporter();
const glb = await new Promise((res, rej) => ex.parse(root, res, rej, { binary: true, animations: clips, onlyVisible: false }));
fs.writeFileSync(out, Buffer.from(glb));
// إضافة التكستشرات بالأسماء
const io = new NodeIO(), doc = await io.read(out), files = fs.readdirSync(texDir);
for (const m of doc.getRoot().listMaterials()) {
  const nm = m.getName(), key = nm.replace(/^.*?_?(City_[A-Za-z_]+?\d*)$/, '$1');
  const find = suf => files.find(f => f.includes(key) && f.endsWith(suf + '.png')) || files.find(f => f.toLowerCase().includes(nm.toLowerCase()) && f.endsWith(suf + '.png'));
  const tex = (f, slot) => { if (!f) return null; const t = doc.createTexture(f).setImage(fs.readFileSync(path.join(texDir, f))).setMimeType('image/png').setURI(f); return t; };
  const bc = tex(find('BaseColor')), nr = tex(find('Normal')), orm = tex(find('OcclusionRoughnessMetallic'));
  if (bc) m.setBaseColorTexture(bc); if (nr) m.setNormalTexture(nr); if (orm) { m.setMetallicRoughnessTexture(orm); m.setOcclusionTexture(orm); m.setRoughnessFactor(1); m.setMetallicFactor(1); }
  console.log('material', nm, '→', !!bc, !!nr, !!orm);
}
await io.write(out, doc);
console.log('wrote', out, (fs.statSync(out).size / 1e6).toFixed(2), 'MB');
