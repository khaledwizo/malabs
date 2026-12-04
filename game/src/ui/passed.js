// «أُنجِزَتِ المهمّة!» — لقطة فوز بعد كل مهمّة: أشرطة سينمائية، عنوان ذهبي كبير، المكافأة، ولحن فوز قصير
// (لحن أصلي مولّد بالـ WebAudio: باص فانكي + نحاسيات + طبل — بروح ألعاب الشوارع الكلاسيكية، بلا ملفّات)
import { Audio } from '../core/audio.js';
import { fmtIQD } from '../game/economy.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let busy = 0;
export function missionPassed(g, title, got, note) {
  const el = document.getElementById('mPassed') || (() => { const d = document.createElement('div'); d.id = 'mPassed'; document.body.appendChild(d); return d; })();
  el.innerHTML = `<i class="lb t"></i><i class="lb b"></i><div class="mp"><h1>أُنجِزَتِ المهمّة!</h1><h3>${esc(title || '')}</h3>${got ? `<h2>+${fmtIQD(got)}</h2>` : ''}${note ? `<p>${esc(note)}</p>` : ''}</div>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); document.body.classList.add('passed');
  fanfare(); clearTimeout(busy); busy = setTimeout(() => { el.classList.remove('on'); document.body.classList.remove('passed'); }, 4600);
  if (navigator.vibrate) try { navigator.vibrate([40, 60, 40]); } catch (e) { }
}
// لحن قصير (~4 ث): نحاسيات بنغمات صاعدة، باص يقفز أوكتافات، كيك وتصفيق وهاي-هات
export function fanfare() {
  const c = Audio.ctx; if (!c) { Audio.play && Audio.play('questDone'); return; }
  const t0 = c.currentTime + 0.05, out = c.createGain(); out.gain.value = 0.55; out.connect(Audio.master || c.destination);
  if (Audio.mus) { Audio.mus.gain.cancelScheduledValues(t0); Audio.mus.gain.setTargetAtTime(0, t0, 0.1); setTimeout(() => Audio.applyMusic && Audio.applyMusic(), 4300); }
  const B = 0.15; // نبضة = 1/8 بزمن 100 bpm تقريباً
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const brass = (n, s, d, v = 0.22) => { const t = t0 + s * B; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(3600, t + 0.06); lp.frequency.exponentialRampToValueAtTime(1100, t + d * B); const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.03); g.gain.setTargetAtTime(v * 0.6, t + 0.08, 0.1); g.gain.setTargetAtTime(0.0001, t + d * B, 0.06); lp.connect(g); g.connect(out);
    for (const dt of [-7, 0, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = dt; o.connect(lp); o.start(t); o.stop(t + d * B + 0.4); } };
  const chord = (ns, s, d, v) => ns.forEach(n => brass(n, s, d, v / ns.length * 1.6));
  const bass = (n, s, d) => { const t = t0 + s * B, o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); o.type = 'square'; o.frequency.value = hz(n); lp.type = 'lowpass'; lp.frequency.value = 520; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32, t + 0.01); g.gain.setTargetAtTime(0.0001, t + d * B * 0.8, 0.05); o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + d * B + 0.3); };
  const noise = (s, d, f, v, type = 'highpass') => { const t = t0 + s * B, n = c.createBufferSource(), len = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, len, c.sampleRate), a = buf.getChannelData(0); for (let i = 0; i < len; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2); n.buffer = buf; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; const g = c.createGain(); g.gain.value = v; n.connect(fl); fl.connect(g); g.connect(out); n.start(t); };
  const kick = s => { const t = t0 + s * B, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.32); };
  // الإيقاع
  for (let s = 0; s < 26; s++) { if (s % 4 === 0) kick(s); if (s % 4 === 2) noise(s, 0.18, 1400, 0.35, 'bandpass'); noise(s, 0.05, 7000, 0.12); }
  // الباص (Dm → F → G → A)
  [[38, 0], [50, 1], [38, 2], [50, 3], [41, 4], [53, 5], [43, 6], [55, 7], [45, 8], [57, 9], [45, 10], [57, 11]].forEach(([n, s]) => bass(n, s, 1));
  bass(50, 12, 2); bass(38, 14, 6);
  // النحاسيات: ضربات ثم صعود ثم ختام طويل
  chord([62, 65, 69], 0, 1.2, 0.3); chord([62, 65, 69], 1.5, 0.6, 0.24); chord([65, 69, 72], 4, 1.2, 0.3); chord([67, 71, 74], 6, 1.2, 0.3);
  brass(69, 8, 0.5); brass(72, 9, 0.5); brass(74, 10, 0.5); brass(76, 11, 0.6);
  chord([74, 77, 81], 12, 1, 0.34); chord([62, 69, 74, 78], 14, 9, 0.38);
  noise(14, 1.6, 5000, 0.14); // صنج الختام
}
