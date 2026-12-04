// يجمع كل جمل أهل السوق والمقدّمة مع إعدادات صوت كل شخصية → lines.json للمولّد (tools/gen_voices.py)
// الاستعمال: node tools/voice_lines.mjs <out/lines.json>
import fs from 'fs';
import { PERSONAS, GROUPS, ttsText } from '../src/game/talkdata.js';
import { CAST, SCRIPT } from '../src/game/introdata.js';
import { QUESTS, FISHER_MEET, FIGHTERS, FISHER } from '../src/game/questdata.js';
import { voiceId, VOICE_NAMES } from '../src/core/voicekey.js';
import { MAJLIS_MEN, MAJLIS, SHEIKH_A, LECTURES, IMAM, IMAM_CALLS, DIGGER, PILGRIM, SHRINE_TALK } from '../src/game/mudhifdata.js';
import { STREET_TALK, STREET_PER, STREET_GREET } from '../src/game/streettalk.js';
import { TRIP_PER, TRIP_LINES, LINE_PER } from '../src/game/tripdata.js';
import { CITY_PER, CITY_LINES, LINE_WHO } from '../src/game/citydata.js';
import { JOB_PER, JOB_LINES, JOB_WHO } from '../src/game/jobdata.js';
import { INT_NPC, OWNER_LINES } from '../src/game/interiordata.js';
import { DPER, DSTORY, INV_LINES, MERC_LINES, DC_FOLK, DC_FOLK_PER, isEN, RAID_LINES, NORTH_BARKS, NORTH_FOLK, BRAWLS } from '../src/game/darkdata.js';

const out = [], seen = new Set();
const pct = v => (v >= 0 ? '+' : '') + v + '%';
const add = (per, text, loud, tag) => {
  const id = voiceId(per, text, loud); if (seen.has(id)) return; seen.add(id);
  out.push({ id, tag, voice: VOICE_NAMES[per.v], pitch: pct(per.p), rate: pct(per.r + (loud ? 6 : 0)), volume: loud ? '+25%' : '+0%', text: isEN(text) ? text : ttsText(text), shown: text });
};
PERSONAS.forEach((P, i) => {
  if (!P) return;
  for (const k of ['greet', 'call', 'react', 'calm']) for (const t of P[k] || []) add(P, t, false, `npc${i}:${k}`);
  for (const s of P.story || []) for (const t of s) add(P, t, false, `npc${i}:story`);
});
for (const G of GROUPS) for (const c of G.convos) for (const [r, t] of c) add(PERSONAS[G.ids[r]], t, false, `grp:${G.ids.join('-')}`);
for (const b of SCRIPT) if (b.who) add(CAST[b.who], b.text, !!b.loud, 'intro');
// حوارات المهام: صاحب المهمة، شخص الخطوة، مجاهدي الفلوجة، وجمل اللاعب بأصوات الشخصيات الأربع
const ME = ['khaled', 'mohammed', 'ibrahim', 'saif'].map(k => CAST[k]);
const who = (w, q, st) => {
  if (w === 't') return st && st.tgt ? st.tgt.per : st && st.confront ? st.confront.per : null;
  if (w === 'g') w = q.giver;
  if (w === 'n') w = st ? (st.to === 'g' ? q.giver : st.to === 'fighters' ? 'f2' : st.to) : q.giver;
  if (typeof w === 'string' && w[0] === 'f') return FIGHTERS[+w[1]];
  return typeof w === 'number' ? PERSONAS[w] : null;
};
const say = (w, t, q, st, tag) => { if (!t || t[0] === '(') return; if (w === 'me') { for (const P of ME) add(P, t, false, tag + ':me'); return; } const P = who(w, q, st); if (P) add(P, t, false, tag); };
const BAKER_I = 37;
const expanded = []; for (const q of QUESTS) { if (!q.vars) { expanded.push(q); continue; } for (const v of q.vars) expanded.push({ ...q, giver: v.giver, intro: v.intro, outro: [['g', 'هذا ثمنُه وهذهِ مكافأتُك، حفظَكَ الله.']], steps: [{ to: BAKER_I, say: v.say }, { to: 'g', say: v.back }] }); }
for (const q of expanded) {
  const tag = 'quest:' + q.id;
  for (const [w, t] of q.intro || []) say(w, t, q, null, tag);
  for (const [w, t] of q.outro || []) say(w, t, q, null, tag);
  for (const st of q.steps) {
    for (const [w, t] of [...(st.say || []), ...(st.after || []), ...((st.confront && st.confront.lines) || [])]) say(w, t, q, st, tag);
    // حچي المطلوبين قبل الاغتيال
    for (const T of (st.hit && st.hit.targets) || []) for (const [w, t] of T.lines || []) say(w, t, q, { ...st, tgt: T }, tag);
    for (const Q of st.quiz || []) { say('g', Q.ok, q, st, tag); say('g', Q.no, q, st, tag); for (const o of Q.opts) say('me', o, q, st, tag); }
    if (st.choose) for (const o of st.choose.opts) say('me', 'هذا ' + o.label + '.', q, st, tag);
    if (st.choose) say('n', 'اختيارٌ موفَّق! تفضَّل.', q, st, tag);
  }
}
// مضيف الشيخ: المجلس والمحاضرات ونداءات الإمام
for (const T of MAJLIS) for (const [k, t] of T.lines) add(MAJLIS_MEN[k], t, false, 'majlis');
for (const L of LECTURES) for (const t of L.lines) add(SHEIKH_A, t, false, 'lecture');
for (const t of Object.values(IMAM_CALLS)) add(IMAM, t, false, 'imam');
add(SHEIKH_A, SHRINE_TALK.greetDigger, false, 'shrine'); add(DIGGER, SHRINE_TALK.digger, false, 'shrine'); add(SHEIKH_A, SHRINE_TALK.greetPeople, false, 'shrine'); add(PILGRIM, SHRINE_TALK.people, false, 'shrine');
for (const T of STREET_TALK) for (const t of T.lines) add(T.per, t, false, 'street');
for (const P of STREET_PER) for (const t of STREET_GREET) add(P, t, false, 'street:greet');
// القسم 5: أهل الطريق والبحيرة
for (const [g, L] of Object.entries(TRIP_LINES)) for (const t of L) add(TRIP_PER[LINE_PER[g]], t, false, 'trip:' + g);
// القسم 6: الشرطة والمتسوّلون وأحداث الشارع
for (const [g, L] of Object.entries(CITY_LINES)) for (const t of L) add(CITY_PER[LINE_WHO[g]], t, false, 'city:' + g);
for (const [g, L] of Object.entries(JOB_LINES)) for (const t of L) add(JOB_PER[JOB_WHO[g]], t, false, 'job:' + g);
for (const [k, L] of Object.entries(INT_NPC)) for (const d of L) { add(d.per, d.greet, false, 'int:' + k); for (const t of d.talk) add(d.per, t.a, false, 'int:' + k); }
for (const t of Object.values(OWNER_LINES)) add({ name: 'العامل', v: 'b', p: 0, r: 2 }, t, false, 'int:owner');
// القسم 11: المدينة المطفأة — مهامّ القصة والجانبية (شخصيات '@اسم')، والغربان، وأهل الحيّ
{ const dp = (w, m) => { if (w === 'g') w = m.giver; return w && w[0] === '@' ? DPER[w.slice(1)] : null; };
  const dsay = (w, t, m) => { if (!t || t[0] === '(') return; if (w === 'me') { for (const P of ME) add(P, t, false, 'dark:' + m.id + ':me'); return; } const P = dp(w, m); if (P) add(P, t, false, 'dark:' + m.id); };
  const walk = (steps, m) => { for (const st of steps) { for (const [w, t] of st.say || []) dsay(w, t, m); for (const [w, t] of (st.home && st.home.scold) || []) dsay('@' + w, t, m); if (st.sayIf) for (const L of Object.values(st.sayIf)) for (const [w, t] of L) dsay(w, t, m); if (st.choice) for (const o of st.choice.opts) { walk(o.steps, m); for (const [w, t] of o.after || []) dsay(w, t, m); } } };
  for (const m of DSTORY) { for (const [w, t] of [...(m.intro || []), ...(m.outro || [])]) dsay(w, t, m); walk(m.steps, m); }
  for (const [k, L] of Object.entries(INV_LINES)) for (const t of L) for (const p of ['inv', 'inv2', 'officer']) add(DPER[p], t, false, 'dark:inv:' + k);
  for (const [k, L] of Object.entries(MERC_LINES)) for (const t of L) for (const p of ['merc', 'merc2']) add(DPER[p], t, false, 'dark:merc:' + k);
  for (const t of DC_FOLK) add(DC_FOLK_PER, t, false, 'dark:folk');
  for (const L of Object.values(RAID_LINES)) for (const t of L) add(DC_FOLK_PER, t, false, 'dark:raid');
  add(DPER.inv, 'Search the fields! He is out there!', false, 'dark:heli');
  for (const t of [...NORTH_BARKS.call, ...NORTH_BARKS.snipe]) add(DPER.sniper, t, false, 'dark:sniper');
  for (const L of Object.values(NORTH_FOLK)) for (const t of L) add(DPER.nfolk, t, false, 'dark:nfolk');
  for (const B of BRAWLS) for (const [w, t] of B.lines) { if (w === 'me') { for (const P of ME) add(P, t, false, 'brawl:me'); } else add(DPER[w.slice(1)], t, false, 'brawl:' + B.id); } }
for (const [w, t] of FISHER_MEET) say(w === 'n' ? FISHER : w, t, { giver: FISHER }, null, 'quest:fisherMeet');
fs.mkdirSync(new URL('.', 'file://' + process.argv[2].replace(/^(?!\/)/, process.cwd() + '/')).pathname, { recursive: true });
fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
console.log('lines', out.length, 'chars', out.reduce((s, l) => s + l.text.length, 0));
