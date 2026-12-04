// القسم 14 (أ): الحفظ مثل سان أندرياس — قرص حفظ أزرق يدور بكل بيت تملكه (وبغرفة الضيوف بالمضيف من البداية)
// تفاعل معه ← ثلاث خانات حفظ (تاريخ، نسبة التختيم، المال، آخر مهمّة). الحفظ يمضّي 6 ساعات (نهار ↔ ليل) ويرجّع الصحة والتحمّل كاملين.
// التحميل من «الإعدادات ← متقدّم». «الحفظ التلقائي» (بالإعدادات): مفتوح = تقدّمك يبقى دائماً؛ مطفي = كل تشغيل يرجع لآخر خانة
import * as THREE from 'three';
import { Save } from '../core/save.js';
import { Audio } from '../core/audio.js';
import { Economy, fmtIQD } from './economy.js';
import { Progress } from './progress.js';
import { DSTORY } from './darkdata.js';

const KEY = 'rafidain.slots.v1', N = 3;
const MUDHIF_SAVE = [-55.2, -8.4]; // غرفة الضيوف بالمضيف
export const loadSlots = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
const fmtT = t => { try { return new Date(t).toLocaleString('ar-IQ', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
export function slotLine(S, i) { const o = S[i]; return o ? `${o.mission || 'بداية القصة'} · ${o.pct}% · ${fmtIQD(o.money)} · ${fmtT(o.t)}` : 'خانة فارغة'; }

export class Slots {
  constructor(g) { this.g = g; this.pts = []; this.on = false; }
  start() { this.on = true; this.rebuild(); }
  stop() { this.on = false; if (this.grp) { this.g.scene.remove(this.grp); this.grp = null; } }
  // أماكن الحفظ: المضيف + بيوتك
  rebuild() {
    const g = this.g, P = g.props, L = [{ x: MUDHIF_SAVE[0], z: MUDHIF_SAVE[1], name: 'غرفة الضيوف بالمضيف' }];
    if (P && P.list) for (const p of P.list) if (!p.biz && P.S.own[p.id]) L.push({ x: p.x + 1.1, z: p.z - 0.6, name: p.name });
    this.pts = L; if (this.grp) g.scene.remove(this.grp); if (!g.scene) return;
    const grp = this.grp = new THREE.Group(); g.scene.add(grp);
    const blue = new THREE.MeshStandardMaterial({ color: 0x1d5fd0, emissive: 0x0a2a70, emissiveIntensity: 0.8, roughness: 0.4 }), steel = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.8, roughness: 0.3 }), white = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.6 });
    for (const p of L) {
      const d = new THREE.Group(); d.position.set(p.x, 1.05, p.z); grp.add(d); p.m = d;
      d.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.05), blue));
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.056), steel); sh.position.y = 0.13; d.add(sh);
      const lb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.17, 0.056), white); lb.position.y = -0.08; d.add(lb);
      const gl = new THREE.PointLight(0x4a8aff, 0.7, 3.5); gl.position.y = 0.2; d.add(gl);
    }
  }
  update(dt) { if (!this.on || !this.grp) return; this.t = (this.t || 0) + dt; for (const p of this.pts) if (p.m) { p.m.rotation.y += dt * 1.6; p.m.position.y = 1.05 + Math.sin(this.t * 2 + p.x) * 0.06; }
    if ((this.rbT = (this.rbT || 0) - dt) <= 0) { this.rbT = 5; const P = this.g.props, n = P ? Object.keys(P.S.own).length : 0; if (n !== this.nOwn) { this.nOwn = n; this.rebuild(); } } }
  interact(me) {
    if (!this.on || this.g.drive) return null; const p = this.pts.find(p => Math.hypot(p.x - me.pos[0], p.z - me.pos[2]) < 1.6);
    if (!p) return null; const D = this.g.dark; if ((D && D.act) || (this.g.quests && this.g.quests.act)) return { label: '💾 لا يمكنك الحفظ أثناء مهمّة', fn: () => this.g.ui.toast('أكمِل المهمّة أو ألغِها أوّلاً') };
    return { label: '💾 احفظ اللعبة', fn: () => this.open(p) };
  }
  open(p) {
    const S = loadSlots(), items = [];
    for (let i = 1; i <= N; i++) items.push({ icon: S[i] ? '💾' : '➕', label: `الخانة ${i}`, price: slotLine(S, i), fn: () => { if (S[i] && !confirm(`الكتابة فوق الخانة ${i}؟`)) return true; this.save(i, p); return false; } });
    this.g.trip.menu('💾 حفظ اللعبة', `${p.name} — الحفظ يمضّي 6 ساعات ويرجّع صحتك كاملة`, items);
  }
  save(i, p) {
    const g = this.g, me = g.mp, D = g.dark;
    // 6 ساعات: النهار يصير ليل والليل نهار، صحة وتحمّل كاملان
    if (me) me.hp = me.maxHp || 100; if (g.body && g.body.S) { g.body.S.stamina = 100; g.body.save && g.body.save(); }
    if (g.weather && g.weather.id) { const night = /night|horror/.test(g.weather.id); try { g.weather.blendTo(night ? 'day' : 'night', 3); } catch (e) { } }
    const last = D && D.S && DSTORY.filter(m => m.main && D.S.done[m.id]).pop();
    const S = loadSlots(); S[i] = { t: Date.now(), pct: Progress.pct(), money: Economy.money, mission: last ? last.title : '', place: p.name, snap: Save.snap() }; S.last = i;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { g.ui.toast('⚠ المساحة ممتلئة — لم يُحفَظ'); return; }
    Save.flush(); Audio.play('buy');
    const f = document.getElementById('fadeFx') || (() => { const d = document.createElement('div'); d.id = 'fadeFx'; document.body.appendChild(d); return d; })();
    f.textContent = `💾 حُفِظت اللعبة بالخانة ${i} — مضت 6 ساعات`; f.classList.add('on'); setTimeout(() => f.classList.remove('on'), 1800);
  }
}
// تحميل خانة (من الإعدادات): يرجّع اللقطة ويعيد تشغيل اللعبة
export async function loadSlot(i) { const S = loadSlots(); if (!S[i] || !S[i].snap) return false; S.last = i; localStorage.setItem(KEY, JSON.stringify(S)); await Save.loadSnap(S[i].snap); location.reload(); return true; }
