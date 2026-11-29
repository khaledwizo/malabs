// رسم الزومبي (القسم 7): نموذج «Male City Zombie» المستورد (CC0) بعظامه وحركاته الثمانية
// (مشي، ركض، وقوف، هجوم×2، إصابة، موت، صرخة)، ونسخة بديلة ملوّنة من شخصياتنا حتى يكتمل التحميل
import * as THREE from 'three';
import { CharModel } from './chars.js';
import { Assets } from '../core/assets.js';

const SCALE = { walker: 1, rotten: 1, runner: 0.96, bomber: 1.02, brute: 1.2, giant: 1.75 };
const TINT = { walker: 0x6f8a5a, rotten: 0x5f6e4c, runner: 0x8a7a5a, bomber: 0xb0603a, brute: 0x5a6a4a, giant: 0x4e5a44 };
// تلوين المجسّم المستورد حسب النوع (يضرب بلون الخامة الأصلي)
const GLB_TINT = { runner: 0xd8c8b0, bomber: 0xffb08a, brute: 0x9aa88a, giant: 0x7a8a6e };

export class ZombieModel {
  constructor(p) {
    this.id = p.char; this.team = p.team; this.kind = p.zombie || 'walker';
    this.root = new THREE.Group(); this.inner = new THREE.Group(); this.root.add(this.inner);
    // بديل فوري: شخصية بلون شاحب مخضرّ
    this.fb = new CharModel(['mohammed', 'ibrahim', 'khaled', 'saif'][p.id % 4], 1);
    const tint = new THREE.Color(TINT[this.kind]), rot = this.kind === 'rotten';
    this.fb.root.traverse(o => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); o.material.color.lerp(tint, rot ? 0.7 : 0.55).multiplyScalar(rot ? 0.75 : 1); if (rot) o.material.roughness = 1; } });
    this.fb.root.scale.setScalar(SCALE[this.kind] || 1);
    if (this.kind === 'bomber') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff4a10, emissiveIntensity: 1.4, roughness: 0.5 })); b.position.set(0, 1.15 * (SCALE.bomber), -0.12); this.root.add(b); this.glow = b; }
    this.root.add(this.fb.root);
    this.load();
    this.cur = null; this.oneT = 0; this.deadAt = -1; this.wasAlive = true;
  }
  async load() {
    if (!Assets.has('zombie_city') || this.kind === 'rotten') return; // المتعفّن نسخة من شخصياتنا بلون الموت (تنوّع بالأشكال)
    try {
      const { scene, clips } = await Assets.skinned('zombie_city');
      if (this.gone) return;
      const s = SCALE[this.kind] || 1; scene.scale.setScalar(s); scene.rotation.y = Math.PI;
      const tint = GLB_TINT[this.kind] ? new THREE.Color(GLB_TINT[this.kind]) : null;
      scene.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = false; o.frustumCulled = false; /* الظل يضاعف كلفة الهيكل العظمي على الهاتف */ if (tint && o.material) { o.material = o.material.clone(); o.material.color.multiply(tint); } } });
      this.inner.add(scene); this.root.remove(this.fb.root); this.fb = null;
      this.mix = new THREE.AnimationMixer(scene); this.acts = {};
      for (const c of clips) this.acts[c.name] = this.mix.clipAction(c);
      for (const k of ['attack', 'attack2', 'hit', 'die', 'scream']) if (this.acts[k]) { this.acts[k].setLoop(THREE.LoopOnce, 1); this.acts[k].clampWhenFinished = true; }
      this.play('scream', 0.1); this.oneT = 1.6;
    } catch (e) { console.warn('zombie model', e); }
  }
  play(name, fade = 0.2) {
    const a = this.acts && this.acts[name]; if (!a || this.cur === name) return;
    const prev = this.cur && this.acts[this.cur];
    a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.play(); if (prev) a.crossFadeFrom(prev, fade, false);
    this.cur = name;
  }
  attack() { if (!this.mix || this.deadAt >= 0) return; this.play(Math.random() < 0.5 ? 'attack' : 'attack2', 0.1); this.oneT = 0.9; }
  hurt() { if (!this.mix || this.deadAt >= 0 || this.oneT > 0.3) return; this.play('hit', 0.08); this.oneT = 0.45; }
  setWeapon() { } setHolster() { }
  die() { }
  revive() { this.deadAt = -1; this.cur = null; }
  dispose() { this.gone = true; }
  update(st, dt) {
    if (this.glow) { this.glow.material.emissiveIntensity = 0.8 + Math.abs(Math.sin(performance.now() / 160)) * 2; this.glow.visible = st.alive; }
    if (this.fb) { this.fb.update({ ...st, ads: 0, fireT: 0, reloading: false }, dt); return; }
    this.inner.rotation.y = st.yaw;
    if (!st.alive) { if (this.deadAt < 0) { this.deadAt = 0; this.play('die', 0.12); } this.mix.update(dt); return; }
    this.oneT -= dt;
    if (this.oneT <= 0) {
      const sp = st.speed || 0;
      if (sp > 3.1 && this.acts.run) { this.play('run'); this.acts.run.timeScale = Math.min(1.6, Math.max(0.7, sp / 4.2)); }
      else if (sp > 0.25) { this.play('walk'); this.acts.walk.timeScale = Math.min(2.2, Math.max(0.6, sp / 1.25)); }
      else this.play('idle');
    }
    this.mix.update(dt);
  }
}
