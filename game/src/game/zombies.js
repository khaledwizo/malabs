// رسم الزومبي (القسم 7): نموذج «Male City Zombie» المستورد (CC0) بعظامه وحركاته الثمانية
// (مشي، ركض، وقوف، هجوم×2، إصابة، موت، صرخة)، ونسخة بديلة ملوّنة من شخصياتنا حتى يكتمل التحميل
import * as THREE from 'three';
import { CharModel } from './chars.js';
import { Assets } from '../core/assets.js';

const SCALE = { walker: 1, runner: 0.96, brute: 1.22 };
const TINT = { walker: 0x6f8a5a, runner: 0x8a7a5a, brute: 0x5a6a4a };

export class ZombieModel {
  constructor(p) {
    this.id = p.char; this.team = p.team; this.kind = p.zombie || 'walker';
    this.root = new THREE.Group(); this.inner = new THREE.Group(); this.root.add(this.inner);
    // بديل فوري: شخصية بلون شاحب مخضرّ
    this.fb = new CharModel(['mohammed', 'ibrahim', 'khaled', 'saif'][p.id % 4], 1);
    const tint = new THREE.Color(TINT[this.kind]);
    this.fb.root.traverse(o => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); o.material.color.lerp(tint, 0.55); } });
    this.root.add(this.fb.root);
    this.load();
    this.cur = null; this.oneT = 0; this.deadAt = -1; this.wasAlive = true;
  }
  async load() {
    if (!Assets.has('zombie_city')) return;
    try {
      const { scene, clips } = await Assets.skinned('zombie_city');
      if (this.gone) return;
      const s = SCALE[this.kind] || 1; scene.scale.setScalar(s); scene.rotation.y = Math.PI;
      const tint = this.kind === 'brute' ? new THREE.Color(0x9aa88a) : this.kind === 'runner' ? new THREE.Color(0xd8c8b0) : null;
      scene.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.frustumCulled = false; if (tint && o.material) { o.material = o.material.clone(); o.material.color.multiply(tint); } } });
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
