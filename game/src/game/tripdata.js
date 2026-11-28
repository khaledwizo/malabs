// بيانات القسم 5 (نصوص بالفصحى مشكولة للصوت): أصوات أهل الطريق والبحيرة، السمك، قائمة المطعم، السباقات
export const TRIP_PER = {
  guard: { name: 'حارس السيطرة', v: 'b', p: -10, r: 4 },
  fishm: { name: 'بائع السمك', v: 'b', p: -4, r: 6 },
  cook: { name: 'أبو سمير الطبّاخ', v: 'b', p: -12, r: -4 },
  driver: { name: 'سائق الكراج', v: 'b', p: 2, r: 10 },
  gas: { name: 'عامل المحطة', v: 'b', p: 6, r: 8 },
  boat: { name: 'مؤجّر الزوارق', v: 'b', p: -2, r: 2 },
  life: { name: 'المنقذ', v: 'b', p: 8, r: 6 },
  shop: { name: 'صاحب المتجر', v: 'b', p: 0, r: 0 },
};
export const TRIP_LINES = {
  guardOk: ['السلامُ عليكم، تفضَّلْ، الطريقُ سالك.', 'حيّاكَ اللهُ، انتبِهْ لنفسِكَ على الطريق.', 'تفضَّلْ بأمانِ الله، رافقَتْكَ السلامة.'],
  guardFast: ['قِفْ! خفِّفِ السرعةَ عندَ السيطرة!', 'يا أخي، هذه سيطرة! لا تُسرِعْ هكذا!'],
  guardFine: ['هذه مخالفة، ادفَعْ غرامتَكَ ولا تُكرِّرْها.'],
  fishCall: ['سمكٌ طازج! بُنّيٌّ وشَبّوطٌ من البحيرة!', 'تعالَوا يا جماعة، صيدُ اليومِ طازج!'],
  fishBuy: ['باركَ اللهُ لك، صيدٌ طيِّب!', 'سمكٌ ممتاز، هذا ثمنُه كاملاً.'],
  fishNone: ['ليس معكَ سمكٌ يا صاحبي، اذهَبْ إلى الجسرِ واصطَدْ.'],
  cookHi: ['أهلاً وسهلاً، السمكُ المسقوفُ على النار، تفضَّلْ واجلِسْ!'],
  cookServe: ['بالعافيةِ عليك!', 'صحّةً وعافية، تفضَّلْ.'],
  driverCall: ['بغداد! بغداد! بقيَ مقعدٌ واحدٌ وننطلق!', 'الطريقُ السريع، البحيرة، القرية، تفضَّلوا!'],
  driverGo: ['اركَبْ، توكَّلْنا على الله.'],
  gasHi: ['أملأُ لكَ الخزّان؟'],
  gasDone: ['تفضَّلْ، الخزّانُ ممتلئ، رافقَتْكَ السلامة.'],
  boatHi: ['الزوارقُ جاهزة، اختَرْ ما يناسبُك، وانتبِهْ في البحيرة.'],
  raceGo: ['السباقُ يبدأُ عندَ الإشارة، استعِدّ!'],
  raceWin: ['ما شاءَ الله! سائقٌ بارع!'],
  raceLose: ['حاوِلْ مرّةً أخرى، الطريقُ لا يرحم.'],
  lifeCall: ['انتبِهوا! لا تبتعِدوا كثيراً في الماء!'],
  shopHi: ['تفضَّلْ، ماءٌ باردٌ وكعكٌ طازج.'],
};
// من يقول أي مجموعة
export const LINE_PER = { guardOk: 'guard', guardFast: 'guard', guardFine: 'guard', fishCall: 'fishm', fishBuy: 'fishm', fishNone: 'fishm', cookHi: 'cook', cookServe: 'cook', driverCall: 'driver', driverGo: 'driver', gasHi: 'gas', gasDone: 'gas', boatHi: 'boat', raceGo: 'gas', raceWin: 'gas', raceLose: 'gas', lifeCall: 'life', shopHi: 'shop' };
// السمك: الوزن (كغم) والسعر لكل كغم والندرة
export const FISH = [
  { id: 'zuri', name: 'زوري', w: [0.1, 0.3], kg: 6000, p: 30, zone: 0.32 },
  { id: 'carp', name: 'كارب', w: [0.6, 2.5], kg: 5000, p: 24, zone: 0.26 },
  { id: 'binni', name: 'بُنّي', w: [0.8, 3], kg: 9000, p: 18, zone: 0.22 },
  { id: 'qattan', name: 'قطّان', w: [1, 4], kg: 10000, p: 12, zone: 0.2 },
  { id: 'shabbout', name: 'شبّوط', w: [1.5, 6], kg: 12000, p: 9, zone: 0.16 },
  { id: 'gold', name: 'شبّوط ذهبي نادر', w: [3, 8], kg: 20000, p: 2, zone: 0.11 },
  { id: 'junk', name: 'حذاء قديم', w: [0.4, 0.8], kg: 0, p: 5, zone: 0.3 },
];
export const MENU = [
  { id: 'masgouf', icon: '🐟', name: 'سمك مسقوف', price: 15000, eat: 'eat', h: 2 },
  { id: 'kebab', icon: '🍢', name: 'كباب عراقي مع خبز التنّور', price: 8000, eat: 'eat', h: 1.5 },
  { id: 'tikka', icon: '🍖', name: 'تكّة لحم', price: 9000, eat: 'eat', h: 1.5 },
  { id: 'dolma', icon: '🥬', name: 'دولمة', price: 7000, eat: 'eat', h: 1.3 },
  { id: 'tea', icon: '🫖', name: 'استكان شاي', price: 500, eat: 'tea', h: 1 },
];
export const KIOSK = [
  { id: 'juice', icon: '🍹', name: 'عصير برتقال', price: 1000, eat: 'tea' },
  { id: 'ice', icon: '🍦', name: 'مثلّجات', price: 1500, eat: 'bread' },
  { id: 'water', icon: '💧', name: 'ماء بارد', price: 500, eat: 'tea' },
];
// السباقات: النقاط [x, z, o] — o مسافة جانبية عن خط الطريق (null = إحداثيات حرّة)، y يُحسب من الأرض
export const RACES = {
  highway: { name: 'سباق الطريق السريع', sub: 'من المحطة شرقاً، الالتفاف عند الكراج، ثم العودة', kind: 'car', start: [389, 25, -Math.PI / 2], medals: [22, 28, 38], prize: [250000, 100000, 50000] },
  quarry: { name: 'سباق المقلع', sub: 'انزل المدرّجات حتى قاع المقلع', kind: 'car', start: [525, -3, 0], medals: [14, 19, 28], prize: [200000, 80000, 40000] },
  lake: { name: 'سباق الزوارق حول الجزيرة', sub: 'من رصيف الزوارق حول الجزيرة والعودة', kind: 'boat', start: [640, 73, Math.PI], medals: [20, 26, 36], prize: [200000, 80000, 40000] },
};
