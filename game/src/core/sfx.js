// أصوات جاهزة من مجلد الموارد (ogg CC0) تتشغّل بموضع ثلاثي الأبعاد عبر محرّك الصوت، مع أصوات مولّدة احتياطية
import { Audio } from './audio.js';
import { Assets, RES_BASE } from './assets.js';
const buf = new Map();
async function load(id) {
  if (buf.has(id)) return buf.get(id); const p = (async () => { await Assets.ready(); const e = Assets.index[id]; if (!e || !Audio.ctx) return null; const r = await fetch(RES_BASE + e.file); return await Audio.ctx.decodeAudioData(await r.arrayBuffer()); })().catch(() => null);
  buf.set(id, p); return p;
}
export const Sfx = {
  async play(id, pos, vol = 1, rate = 1) { try { const b = await load(id); if (!b || !Audio.ctx) return null; const s = Audio.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const o = Audio.out(pos, vol, 4, 60); s.connect(o); s.start(); return s; } catch (e) { return null; } },
  has(id) { return Assets.has(id); },
  // زجاج يتكسّر (مولّد)
  glass(pos) { if (!Audio.ctx) return; const o = Audio.out(pos, 0.7, 4, 50), t = Audio.ctx.currentTime; for (let i = 0; i < 6; i++) Audio.nz(o, t + i * 0.035 + Math.random() * 0.02, 0.09 + Math.random() * 0.1, 7000, 3500, 4, 'highpass', 0.5); Audio.osc(o, t, 0.25, 5200, 2600, 'triangle', 0.05); },
  // أنين الزومبي (مولّد): نغمة منخفضة متعرّجة مع ضجّة
  groan(pos, k = 1) { if (!Audio.ctx) return; const o = Audio.out(pos, 0.55 * k, 3, 45), t = Audio.ctx.currentTime, f = 90 + Math.random() * 50, d = 0.7 + Math.random() * 0.6; Audio.osc(o, t, d, f, f * 0.7, 'sawtooth', 0.09, 0.15); Audio.osc(o, t + 0.05, d, f * 1.5, f * 1.1, 'square', 0.03, 0.2); Audio.nz(o, t, d, 500, 250, 2, 'bandpass', 0.25); },
};
