// أيقونات المحلات والأماكن على الخريطة + قائمة الـGPS (القسم 1)
// المصدر: لافتات العالم (B.signs) — كل لافتة اسمها بالقائمة تصير نقطة على الخريطة بمكانها
export const POI_KINDS = {
  gun: { icon: '⚔️', col: '#b53a2e', label: 'سلاح' }, ammo: { icon: '🎯', col: '#a5602a', label: 'ذخيرة' }, armor: { icon: '🛡️', col: '#55606e', label: 'دروع' },
  blade: { icon: '🗡️', col: '#6e5a3a', label: 'خناجر' }, spice: { icon: '🧂', col: '#a8742a', label: 'عطارة' }, med: { icon: '💊', col: '#2e8b57', label: 'صيدلية' },
  tea: { icon: '☕', col: '#7a3a1a', label: 'مقهى' }, food: { icon: '🥣', col: '#c0662a', label: 'أكل' }, bread: { icon: '🍞', col: '#b8862e', label: 'مخبز' },
  phone: { icon: '📱', col: '#2a5d8a', label: 'هواتف' }, gas: { icon: '🔥', col: '#b02a2a', label: 'غاز' }, plant: { icon: '🌿', col: '#2f7d32', label: 'مشتل' },
  garage: { icon: '🔧', col: '#b8601a', label: 'كراج' }, cars: { icon: '🚗', col: '#1a4a8a', label: 'معرض سيارات' }, park: { icon: '🅿️', col: '#1a4ac0', label: 'موقف' }, hotel: { icon: '🏨', col: '#4a3a7a', label: 'فندق' }, food2: { icon: '🍽️', col: '#a0402a', label: 'مطعم' },
  mudhif: { icon: '🕌', col: '#1d5a34', label: 'مضيف' }, fuel: { icon: '⛽', col: '#b01818', label: 'وقود' }, check: { icon: '🛂', col: '#3a4a2a', label: 'سيطرة' }, quarry: { icon: '⛏️', col: '#7a5a2a', label: 'مقلع' },
  village: { icon: '🏘️', col: '#5a7a3a', label: 'قرية' }, lake: { icon: '🏖️', col: '#1a6a9a', label: 'شاطئ' }, fish: { icon: '🐟', col: '#1a6a9a', label: 'سمك' }, boat: { icon: '⛵', col: '#0d3a5a', label: 'زوارق' }, bus: { icon: '🚌', col: '#1a4ac0', label: 'نقل' },
  air: { icon: '✈️', col: '#1d3a5a', label: 'مطار' },
  prop: { icon: '🏷️', col: '#a01c1c', label: 'للبيع' }, propOwn: { icon: '🏠', col: '#1f8a3c', label: 'ملكك' },
  clothes: { icon: '👕', col: '#6a3a8a', label: 'أزياء' }, barber: { icon: '💈', col: '#1a5a7a', label: 'حلاق' }, gym: { icon: '🏋️', col: '#3a3a3a', label: 'نادي' }, rescue: { icon: '🛟', col: '#c01818', label: 'منقذ' }, shrine: { icon: '🟢', col: '#1e7a4a', label: 'مرقد' }, land: { icon: '🏛️', col: '#6a5a44', label: 'معلم' },
};
const CAT = [[/^أزياء/, 'clothes'], [/^حلاق/, 'barber'], [/^نادي/, 'gym'], [/^بنادق|^رشاشات|^مسدسات/, 'gun'], [/^ذخيرة/, 'ammo'], [/^دروع/, 'armor'], [/^خناجر/, 'blade'], [/^عطارة/, 'spice'], [/^صيدلية/, 'med'],
  [/^مقهى|^شاي/, 'tea'], [/^لبلبي/, 'food'], [/^خبز/, 'bread'], [/^تصليح/, 'phone'], [/^وكيل غاز/, 'gas'], [/^مشتل/, 'plant'],
  [/^كراج النقل|^موقف (النقل|محطة|قرية|بحيرة)/, 'bus'], [/^كراج/, 'garage'], [/^معرض سيارات/, 'cars'], [/^موقف سيارات/, 'park'], [/^فندق/, 'hotel'], [/^مطعم|^حلويات/, 'food2'], [/^أدوات/, 'gas'], [/^مضيف الشيخ فاتح الرفاعي$/, 'mudhif'], [/^باب المرقد/, 'shrine'], [/^مسلّة|^القشلة/, 'land'], [/^محطة وقود/, 'fuel'], [/^سيطرة/, 'check'], [/^مقلع/, 'quarry'], [/^قرية/, 'village'], [/^بحيرة/, 'lake'], [/^سوق السمك/, 'fish'], [/^تأجير الزوارق/, 'boat'], [/^منقذ/, 'rescue'], [/^متجر المحطة|^مرطّبات/, 'food2'], [/^إطارات|^غسيل/, 'garage'], [/^جامع القرية/, 'land'], [/^كوخ الصيّاد/, 'fish'], [/^صيدلية الكورنيش/, 'med'], [/^مطار الشمال$|^المطار الصغير/, 'air']];
const NAME = { 'باب المرقد': 'مرقد الشيخ فاتح الرفاعي' };
export function buildPois(signs, doors) {
  const out = [];
  // المرقد: منتصف بابيه
  const sd = (doors || []).filter(d => d.name === 'باب المرقد'); if (sd.length) out.push({ name: 'مرقد الشيخ فاتح الرفاعي', kind: 'shrine', x: sd.reduce((a, d) => a + d.x, 0) / sd.length, z: sd.reduce((a, d) => a + d.z, 0) / sd.length });
  for (const s of signs || []) {
    if (!s || typeof s.text !== 'string' || (s.opt && s.opt.nopoi)) continue; const t = s.text.trim(), c = CAT.find(([r]) => r.test(t)); if (!c) continue;
    const name = NAME[t] || t; if (out.some(p => p.name === name && Math.hypot(p.x - s.x, p.z - s.z) < 25)) continue;
    out.push({ name, kind: c[1], x: s.x, z: s.z });
  }
  return out;
}
