// القسم 8 — أصوات الوظائف بالفصحى المشكولة (تتولّد بالـCI مثل باقي الجمل)
export const JOB_PER = {
  rider: { name: 'الراكب', v: 'b', p: 2, r: 4 },
  riderW: { name: 'الراكبة', v: 'r', p: 2, r: 2 },
  boss: { name: 'صاحب المطعم', v: 'b', p: -4, r: 0 },
  client: { name: 'الزبون', v: 'b', p: 6, r: 6 },
  radio: { name: 'لاسلكي الشرطة', v: 'b', p: -10, r: 12 },
  fisher: { name: 'أبو حيدر', v: 'b', p: -12, r: -6 },
};
export const JOB_LINES = {
  taxiHail: ['تكسي! تكسي! قِفْ من فضلك.', 'أخي، هل أنتَ فارغ؟'],
  taxiIn: ['السلامُ عليكم، خُذْني إلى هناك من فضلك.', 'أسرِعْ قليلاً، عندي موعد.', 'على مَهلِكَ يا أخي، لستُ مستعجلاً.'],
  taxiFast: ['ما شاءَ الله! وصلنا بسرعة، هذا حقُّكَ وزيادة.'],
  taxiSlow: ['تأخَّرتَ كثيراً، لكن خُذْ أجرتَك.'],
  taxiCrash: ['هل تريدُ قتلي؟ أنزِلْني هنا فوراً!'],
  taxiBye: ['شكراً لك، في أمانِ الله.', 'سلِمَتْ يداك، مع السلامة.'],
  deliverGive: ['طلبيّاتٌ ساخنة، أوصِلْها قبلَ أن تبرد!'],
  deliverThanks: ['وصلَ الأكلُ ساخناً، شكراً لك.', 'أخيراً! كدتُ أموتُ من الجوع، تفضَّلْ.'],
  radioCall: ['إلى كلِّ الدوريّات: سيّارةٌ مشبوهةٌ هاربة، أوقِفوها!', 'مطلوبٌ في هذه المنطقة، تحرَّكْ فوراً!'],
  radioDone: ['أحسنت، تمَّ القبضُ على المشتبه.'],
  fishSell: ['سمكٌ طازجٌ من البحيرة؟ أشتريهِ بسعرٍ أعلى من سوقِ السمك.'],
};
export const JOB_WHO = { taxiHail: 'rider', taxiIn: 'rider', taxiFast: 'rider', taxiSlow: 'rider', taxiCrash: 'rider', taxiBye: 'rider', deliverGive: 'boss', deliverThanks: 'client', radioCall: 'radio', radioDone: 'radio', fishSell: 'fisher' };
