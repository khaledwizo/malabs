// «أُنجِزَتِ المهمّة!» — لقطة فوز بعد كل مهمّة: أشرطة سينمائية، عنوان ذهبي كبير، المكافأة، ولحن فوز قصير
// (القسم 14 أ: لحن عربي تراثي مولّد بالـ WebAudio — عود مقطوف (كاربلس-سترونغ)، ناي بنفَس واهتزاز، دفّ ودربكة بإيقاع المقسوم، على مقام الحجاز؛
//  ونسخة أفخم لختام الفصول بقانون وزغروطة)
import { Audio } from '../core/audio.js';
import { fmtIQD } from '../game/economy.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let busy = 0;
export function missionPassed(g, title, got, note, big) {
  const el = document.getElementById('mPassed') || (() => { const d = document.createElement('div'); d.id = 'mPassed'; document.body.appendChild(d); return d; })();
  el.innerHTML = `<i class="lb t"></i><i class="lb b"></i><div class="mp"><h1>أُنجِزَتِ المهمّة!</h1><h3>${esc(title || '')}</h3>${got ? `<h2>+${fmtIQD(got)}</h2>` : ''}${note ? `<p>${esc(note)}</p>` : ''}</div>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); document.body.classList.add('passed');
  fanfare(big); clearTimeout(busy); busy = setTimeout(() => { el.classList.remove('on'); document.body.classList.remove('passed'); }, big ? 8200 : 6200);
  if (navigator.vibrate) try { navigator.vibrate([40, 60, 40]); } catch (e) { }
}
// أوتار العود: Karplus-Strong (ضوضاء قصيرة تمرّ بخطّ تأخير مع متوسّط وفقد) + رنين الصندوق — نخزّن كل نغمة مرّة وحدة
const KS = new Map();
function oudBuf(c, f, dur = 1.7) {
  const key = Math.round(f * 10) + ':' + dur; if (KS.has(key)) return KS.get(key);
  const sr = c.sampleRate, n = Math.floor(sr * dur), N = Math.max(2, Math.round(sr / f)), buf = c.createBuffer(1, n, sr), a = buf.getChannelData(0), d = new Float32Array(N);
  for (let i = 0; i < N; i++) d[i] = (Math.random() * 2 - 1) * (i < N * 0.5 ? 1 : 0.6); // ريشة: ضربة أقوى بنصف الوتر
  let p = 0, prev = 0; const loss = 0.4985 + Math.min(0.0012, f / 900000);
  for (let i = 0; i < n; i++) { const cur = d[p], nx = d[(p + 1) % N], v = (cur + nx) * loss; d[p] = v; p = (p + 1) % N; a[i] = cur * 0.9 + prev * 0.1; prev = cur; }
  KS.set(key, buf); return buf;
}
// ريتم «المقسوم»: دُم تك ـ تك دُم ـ تك ـ ، ودفّ بصنوجه الصغيرة
export function fanfare(big) {
  const c = Audio.ctx; if (!c) { Audio.play && Audio.play('questDone'); return; }
  const t0 = c.currentTime + 0.06, out = c.createGain(); out.gain.value = 0.62; out.connect(Audio.master || c.destination);
  const LEN = big ? 7.6 : 5.6; Audio.fanOn = true; setTimeout(() => { Audio.fanOn = false; }, LEN * 1000);
  if (Audio.mus) { Audio.mus.gain.cancelScheduledValues(t0); Audio.mus.gain.setTargetAtTime(0, t0, 0.1); setTimeout(() => Audio.applyMusic && Audio.applyMusic(), LEN * 1000 + 300); }
  // صدى قاعة دافئ مشترك
  const ir = c.createBuffer(2, Math.floor(c.sampleRate * 1.8), c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3) * 0.3; }
  const rev = c.createConvolver(); rev.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.38; rev.connect(wet); wet.connect(out);
  const B = 0.2; // نبضة (ثُمن) ≈ 150 bpm للربع
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const send = (node, dry = 1) => { const g = c.createGain(); g.gain.value = dry; node.connect(g); g.connect(out); node.connect(rev); };
  // عود: نغمة مقطوفة، مع «ريشة مزدوجة» خفيفة (نفس النغمة مرتين بفارق 15ms) ورنين صندوق
  const oud = (m, s, v = 0.5, dur = 1.6) => { const t = t0 + s * B; for (const [dt, vv] of [[0, 1], [0.014, 0.45]]) { const src = c.createBufferSource(); src.buffer = oudBuf(c, hz(m), dur); const bp = c.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 220; bp.gain.value = 6; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; const g = c.createGain(); g.gain.value = v * vv; src.connect(bp); bp.connect(lp); lp.connect(g); send(g); src.start(t + dt); } };
  const trem = (m, s, len, v = 0.32) => { for (let k = 0; k < len * 2; k++) oud(m, s + k * 0.5, v * (k % 2 ? 0.7 : 1), 0.5); }; // ريشة متكرّرة (تريمولو)
  // ناي: موجة جيبية + توافقيات خفيفة، نفخة هواء، اهتزاز يتأخّر ويكبر، وانزلاق خفيف للنغمة
  const ney = (m, s, d, v = 0.16, from) => { const t = t0 + s * B, T = d * B, f = hz(m); const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.setValueAtTime(from ? hz(from) : f, t); o.frequency.linearRampToValueAtTime(f, t + 0.12); o2.frequency.value = f * 2; const g2 = c.createGain(); g2.gain.value = 0.12;
    lfo.frequency.value = 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + T * 0.6); lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.14); g.gain.setValueAtTime(v, t + T * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + T + 0.35);
    o.connect(g); o2.connect(g2); g2.connect(g); send(g, 0.85);
    const n = c.createBufferSource(); n.buffer = Audio.noise; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3; const ng = c.createGain(); ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.08); ng.gain.exponentialRampToValueAtTime(0.0001, t + T + 0.3); n.connect(bp); bp.connect(ng); send(ng, 0.8);
    for (const x of [o, o2, lfo, n]) { x.start(t); x.stop(t + T + 0.5); } };
  // دربكة: «دُم» عميقة و«تك» حادّة، ودفّ بخشخشة
  const doum = (s, v = 0.7) => { const t = t0 + s * B, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.25); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45); o.connect(g); send(g, 1); o.start(t); o.stop(t + 0.5); };
  const tek = (s, v = 0.4) => { const t = t0 + s * B; Audio.nz(out, t, 0.07, 4200, 2600, 2.5, 'bandpass', v, 0.001); const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 680; g.gain.setValueAtTime(v * 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.08); };
  const daf = (s, v = 0.22) => { const t = t0 + s * B; Audio.nz(out, t, 0.32, 9000, 5000, 0.9, 'highpass', v, 0.002); Audio.nz(out, t, 0.12, 300, 120, 1, 'lowpass', v * 1.4, 0.002); };
  const bars = big ? 4.5 : 3.25;
  for (let b = 0; b < bars * 8; b += 8) { doum(b); tek(b + 1); tek(b + 3, 0.3); doum(b + 4, 0.55); tek(b + 6); if (b > 0) daf(b, 0.18); daf(b + 4, 0.12); }
  daf(0, 0.32); // افتتاح
  // اللحن — حجاز على ري: ري مي♭ فا# صول لا سي♭ دو ري
  const D = 62, Eb = 63, Fs = 66, G = 67, A = 69, Bb = 70, C = 72, D5 = 74;
  [[D, 0], [Eb, 1], [Fs, 2], [G, 3], [A, 4], [Bb, 5.5], [A, 6], [G, 7], [Fs, 8], [G, 9], [A, 10]].forEach(([m, s]) => oud(m, s, 0.5));
  trem(D, 12, 3, 0.3); oud(D - 12, 12, 0.45, 2.2);
  ney(A, 0, 4, 0.12); ney(Bb, 4, 2, 0.14, A); ney(A, 6, 4, 0.14); ney(D5, 12, 10, 0.17, C);
  if (big) {
    // نسخة الختام: جملة ثانية تصعد للجواب، قانون (عود عالي سريع)، وزغروطة
    [[A, 20], [Bb, 21], [C, 22], [D5, 23], [C, 24], [Bb, 25], [A, 26], [G, 27], [Fs, 28], [Eb, 29], [D, 30]].forEach(([m, s]) => { oud(m, s, 0.45); oud(m + 12, s + 0.5, 0.18, 0.6); });
    ney(D5, 20, 4, 0.16); ney(C, 24, 2, 0.15, D5); ney(A, 26, 4, 0.15); ney(D, 30, 6, 0.14, Eb);
    trem(D, 32, 2, 0.32); oud(D - 12, 32, 0.5, 2.4);
    const t = t0 + 13 * B, z = c.createOscillator(), zg = c.createGain(), zl = c.createOscillator(), zlg = c.createGain(); z.type = 'triangle'; z.frequency.value = 1180; zl.frequency.value = 9; zlg.gain.value = 140; zl.connect(zlg); zlg.connect(z.frequency);
    zg.gain.setValueAtTime(0.0001, t); zg.gain.exponentialRampToValueAtTime(0.05, t + 0.2); zg.gain.setValueAtTime(0.05, t + 2.2); zg.gain.exponentialRampToValueAtTime(0.0001, t + 2.6); z.connect(zg); send(zg, 0.7); z.start(t); zl.start(t); z.stop(t + 2.7); zl.stop(t + 2.7);
  }
}
