// بيانات القسم 6 (المدينة الحيّة والشرطة): أصوات بالفصحى المشكولة، أحداث الشارع، رتب السمعة
export const CITY_PER = {
  police: { name: 'الشرطي', v: 'b', p: -6, r: 6 },
  beggar: { name: 'شيخ فقير', v: 'b', p: -16, r: -12 },
  victim: { name: 'امرأة', v: 'r', p: 0, r: 4 },
  child: { name: 'طفل تائه', v: 'r', p: 28, r: 6 },
  mother: { name: 'الأم', v: 'r', p: -4, r: 0 },
  driver: { name: 'سائق', v: 'b', p: 4, r: 4 },
  angry: { name: 'سائق غاضب', v: 'b', p: -2, r: 10 },
  fightA: { name: 'رجل غاضب', v: 'b', p: -8, r: 8 },
  fightB: { name: 'رجل آخر', v: 'b', p: 3, r: 8 },
  medic: { name: 'المسعف', v: 'b', p: 0, r: 2 },
  ped: { name: 'أحد المارّة', v: 'b', p: 6, r: 6 },
};
export const CITY_LINES = {
  policeShout: ['قِفْ! أنتَ مطلوبٌ للشرطة!', 'سلِّمْ نفسَكَ، لا مفرَّ لك!', 'توقَّفْ فوراً!'],
  policeBust: ['أنتَ رهنُ الاعتقال، تعالَ معنا.'],
  beggarAsk: ['لِلّهِ يا محسنين، ساعِدوا الفقيرَ يا أهلَ الخير.', 'يا أخي، أعطِني ممّا رزقَكَ الله.'],
  beggarThanks: ['جزاكَ اللهُ خيراً، وكثَّرَ خيرَك.', 'باركَ اللهُ فيكَ ورزقَك.'],
  victimHelp: ['حرامي! أمسِكوه! سرقَ حقيبتي!'],
  victimThanks: ['شكراً لكَ يا ابني، حفظَكَ الله.'],
  childLost: ['أين أمّي؟ أضعتُ أمّي!'],
  motherThanks: ['ابني! الحمدُ لله، شكراً لكَ من كلِّ قلبي.'],
  driverHelp: ['يا أخي، تعطَّلَتْ سيّارتي، هل تساعدُني؟'],
  driverThanks: ['شكراً لك، أنقذتَني اليوم.'],
  angry: ['ماذا تفعل؟ انتبِهْ للطريق!', 'هل أنتَ أعمى؟ خرَّبتَ سيّارتي!'],
  fightA: ['لا تتكلَّمْ معي هكذا!'],
  fightB: ['أنتَ الذي بدأتَ!'],
  fightCalm: ['معكَ حقّ، سامِحْني يا أخي.'],
  accident: ['أسرِعوا! اطلبوا الإسعاف!'],
  medic: ['نحنُ هنا، سننقلُه إلى المستشفى.'],
  pedHit: ['آخ! انتبِهْ يا رجل!'],
};
export const LINE_WHO = { policeShout: 'police', policeBust: 'police', beggarAsk: 'beggar', beggarThanks: 'beggar', victimHelp: 'victim', victimThanks: 'victim', childLost: 'child', motherThanks: 'mother', driverHelp: 'driver', driverThanks: 'driver', angry: 'angry', fightA: 'fightA', fightB: 'fightB', fightCalm: 'fightA', accident: 'ped', medic: 'medic', pedHit: 'ped' };
// رتب السمعة
export const REP_RANKS = [[-100, 'مجرم خطِر', '#ff5a4a'], [-50, 'سيّئ السمعة', '#ff8a5a'], [-15, 'مشبوه', '#ffb84a'], [15, 'مواطن عادي', '#e8e0c8'], [40, 'محترم', '#9fe08a'], [70, 'ابن الحارة الشهم', '#6fd0ff'], [101, 'بطل المدينة', '#ffd76a']];
export function repRank(r) { for (let i = REP_RANKS.length - 1; i >= 0; i--) if (r >= REP_RANKS[i][0]) return REP_RANKS[i]; return REP_RANKS[0]; }
// مواقع المتسوّلين (جالسون على الأرض)
export const BEGGARS = [[12.5, 25.8, Math.PI], [68.5, -4.2, Math.PI / 2], [150.6, 10.6, 0], [603.2, -40.4, Math.PI]];
