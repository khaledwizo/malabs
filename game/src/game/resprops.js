// أغراض جاهزة من مجلد الموارد (CC0) تنحط بالعالم إذا كانت موجودة بالـAPK — أنبوب الموارد (القسم 1)
// القسم 5: عشرات المجسّمات عالية التفاصيل من Poly Haven (CC0) للسيطرة والمحطة والمطعم والمقلع والقرية والبحيرة والكراج
// إذا المورد ما موجود (مثلاً بالمتصفح بدون مجلد res) ما يصير شي. الأغراض البعيدة تختفي حتى ما تثقل الرسم
import * as THREE from 'three';
import { Assets } from '../core/assets.js';
import { lakeY } from '../world/maps/highway.js';
import { SHOP_SPOTS } from '../world/maps/souq.js';
// [المورد، x، y، z، دوران، حجم]
const PLACE = [
  // قناني ماي على كاونتر «شاي الشريعة»
  ['waterbottle', 79.05, 1.05, 23.18, 0.3, 0.62], ['waterbottle', 79.28, 1.05, 23.22, 1.4, 0.62], ['waterbottle', 79.16, 1.05, 23.3, 2.2, 0.62],
];
const add = (id, x, z, ry = 0, s = 1, y = 0) => PLACE.push(['ph_' + id, x, y, z, ry, s]);
const H = Math.PI / 2;
// ===== السيطرة =====
for (const [x, z] of [[271, 12], [271, 30], [325, 12], [325, 30], [273, 12], [273, 30]]) add('concrete_road_barrier', x, z, 0);
add('flood_lights', 281.5, 9.0, 0.6); add('flood_lights', 313.5, 9.6, -0.5);
add('ammo_box', 286.1, 6.4, 0.4); add('ammo_box', 285.8, 5.5, 1.2); add('old_military_crate', 283.6, 4.6, 0.2); add('old_military_crate', 284.3, 4.9, 0.1, 1, 0.3);
add('portable_searchlight', 315.8, 4.0, Math.PI, 1.6, 5.2); add('barrel_02', 320.5, 9.8, 0.3); add('barrel_02', 321.3, 9.3, 1.9); add('barrel_01', 320.9, 8.6, 0.8);
// ===== محطة الوقود =====
add('metal_jerrycan', 341.7, -7.6, 0.2); add('metal_jerrycan', 351.7, -7.6, 1.4); add('metal_jerrycan_green', 361.8, 1.6, 0.6); add('metal_jerrycan', 371.7, 1.6, 2.8);
add('old_tyre', 339.4, -12.4, 0.2); add('old_tyre', 340.4, -12.5, 1.1); add('old_tyre', 338.6, -13.1, 0.5);
add('propane_tank', 343.1, -14.4); add('propane_tank', 343.6, -14.3, 1); add('exterior_aircon_unit', 345.75, -18, -H, 1, 0.8); add('exterior_aircon_unit', 372.25, -20, H, 1, 0.8);
add('cashregister_01', 366.4, -21, Math.PI, 0.7, 1.1); add('shelf_01', 349.5, -16.4, H); add('shelf_01', 355.5, -16.4, H); add('shelf_01', 351.2, -19.2, -H);
add('cardboard_box_01', 370.2, -23.2, 0.3); add('cardboard_box_01', 370.8, -22.6, 1.2); add('cardboard_box_01', 370.4, -23.0, 0.6, 1, 0.34);
add('wetfloorsign_01', 359.3, -14.6, 0.4); add('metal_trash_can', 344.6, 9.4, 0); add('plastic_crate_01', 341, -14.2, 0.3); add('plastic_crate_01', 341.2, -13.5, 1.4); add('fire_hydrant', 380.6, 9.6, Math.PI);
add('portable_generator', 377.2, -24.4, 0.4); add('barrel_03', 383, -13, 0.5); add('barrel_03', 383.4, -14, 2);
// ===== مطعم الطريق =====
for (const [x, z] of [[392, 40], [398, 40], [392, 46], [398, 46]]) { add('woodentable_03', x, z, 0); for (const [dx, dz, r] of [[-1.0, 0, H], [1.0, 0, -H], [0, -0.75, 0], [0, 0.75, Math.PI]]) add('plastic_monobloc_chair_01', x + dx, z + dz, r + (dx ? 0.1 : -0.1)); }
add('plastic_thermos', 392.2, 40.1, 0.3, 1, 0.83); add('plastic_thermos', 398.3, 46.1, 1.2, 1, 0.83); add('lantern_01', 391.7, 46, 0, 1, 0.83); add('lantern_01', 397.8, 40, 0, 1, 0.83);
for (const [x, z] of [[411, 47], [417, 47], [423, 47], [411, 52], [417, 52], [423, 52.5]]) add('outdoor_table_chair_set_01', x, z, 0);
add('barrel_stove', 393.8, 51.4, 0.4); add('pot_enamel_01', 427.4, 55.6, 0.2, 1.2, 1.06); add('pot_enamel_01', 429.2, 55.2, 1.6, 1.2, 1.06); add('coffeecart_01', 403.6, 37.4, -0.2);
add('potted_plant_01', 406.9, 42.4); add('potted_plant_01', 430.4, 42.4); add('metal_trash_can', 433.4, 56.6, H); add('plastic_crate_02', 425, 57.2, 0.2); add('plastic_crate_02', 425.4, 57.2, 0.5, 1, 0.25);
// ===== المقلع =====
add('boulder_01', 446, -30, 0.4, 1.3); add('boulder_01', 447, -62, 1.8, 1.6); add('boulder_01', 535, -48, 2.4, 1.2); add('boulder_01', 458, -79, 0.9, 1.8);
add('namaqualand_boulder_02', 468, -60, 0.4, 1, -6.4); add('namaqualand_boulder_03', 506, -57, 1.2, 1, -6.4); add('namaqualand_boulder_04', 452.5, -48, 0.3, 0.9, -1.6); add('namaqualand_boulder_05', 527.5, -60, 2.2, 1.2, -1.6);
add('namaqualand_boulder_03', 548, -70, 0.3, 1.4); add('namaqualand_boulder_04', 438, -76, 2.1, 1.3); add('namaqualand_boulder_02', 470, -66, 1.4, 1, -3.2);
for (const [x, z, y] of [[543.2, -27.2, 0], [543.7, -27.5, 0.18], [543.1, -28.1, 0], [533.2, -31.6, 0]]) add('cement_bag', x, z, x * 7 % 3, 1, y);
add('hand_truck', 533.4, -27.2, 0.6); add('metal_tool_chest', 541.4, -30.6, 0); add('ladder_sectioned_01', 533.95, -28.4, -H); add('portable_welding_cart', 545, -29.6, 0.8);
add('old_tyre', 494, -46, 0.4, 1, -6.4); add('barrel_01', 487, -60.2, 0, 1, -6.4); add('barrel_01', 487.7, -60.6, 1, 1, -6.4); add('barrel_02', 493.5, -52, 0.4, 1, -6.4);
// ===== قرية أم النخيل =====
add('old_bed_frame', 566, -68.5, 0.1, 1, 3.4); add('old_bed_frame', 568, -68.5, 0.1, 1, 3.4); add('old_bed_frame', 586, -40, H, 1, 3.2); add('old_bed_frame', 636, -40, 0, 1, 3.6);
add('folding_wooden_stool', 572.6, -59.4, 0.3); add('folding_wooden_stool', 613.3, -30.8, 1); add('folding_wooden_stool', 630.6, -59.4, 2);
add('plastic_jerrycan', 575, -61.5, 0.2); add('plastic_jerrycan', 611, -32.9, 1.1); add('plastic_jerrycan', 631.8, -61.2, 0.6);
for (const [x, z] of [[597.2, -41.2], [602.8, -41.2], [563.4, -61.3], [566.6, -61.3], [615.6, -33.4], [618.4, -33.4]]) add('planter_pot_clay', x, z, x % 3, 1.6);
add('woodentable_03', 634.5, -60.4, 0); add('plastic_broom', 606.6, -41.4, 0.5); add('dead_tree_trunk', 552, -70, 0.3); add('dead_tree_trunk', 648, -32, 1.9); add('dead_tree_trunk', 660, -62.6, 0.1);
add('barrel_03', 621.6, -24.4, 0.2); add('barrel_03', 622.3, -23.7, 1.4); // جنب المولّدة
// ===== بحيرة السمّاكة =====
add('lifebuoy', 642.35, 42, H, 1, 0.32); add('lifebuoy', 637.65, 54, -H, 1, 0.32); add('lifebuoy', 725.4, 34.1, Math.PI, 1, 0); add('lifebuoy', 650, 62.2, 0, 1, 0.32);
add('life_jacket', 646.2, 31.6, 0, 1, 0); add('life_jacket', 647.2, 31.6, 0.2, 1, 0); add('life_jacket', 649.6, 31.7, -0.2, 1, 0);
add('lateral_sea_marker', 662, 100, 0, 0.5, -0.9); add('lateral_sea_marker', 752, 72, 0, 0.5, -0.9); add('lateral_sea_marker', 694, 138, 0, 0.5, -0.9);
add('ocean_buoy', 724, 128, 0.4, 0.8, -0.9); add('ocean_buoy', 622, 118, 1.6, 0.8, -0.9);
add('coast_rocks_01', 789, 60, 0.5, 0.11, -1.2); add('coast_rocks_01', 606, 132, 2.1, 0.1, -1.4); add('coast_land_rocks_02', 604, 46, 1.4, 0.8, -0.6); add('coast_land_rocks_02', 788, 120, 0.3, 0.9, -0.5);
for (const [x, z, s] of [[611.4, 29.2, 0], [612.1, 29.6, 0], [611.7, 29.4, 0.25], [623.8, 29.3, 0], [629.5, 29.0, 0], [605.2, 28.9, 0], [606.0, 29.4, 0]]) add('plastic_crate_02', x, z, x * 3 % 2, 1, s);
add('fishermans_hat', 627.1, 27.4, 0.5, 1, 1.0); add('folding_wooden_stool', 636.2, 64.2, 0.4, 1, 0.32); add('folding_wooden_stool', 643.8, 64.4, 1.6, 1, 0.32);
for (const x of [680, 740, 770]) add('metal_trash_can', x, 32.4, Math.PI, 0.7, 0.06); add('barrel_03', 633, 30.5, 0.4);
// ===== كراج النقل الخارجي =====
add('painted_wooden_bench', 702, -24, 0); add('painted_wooden_bench', 756, -24, 0); add('metal_trash_can', 711, 7.2, Math.PI, 0.7); add('metal_trash_can', 745, 7.2, Math.PI, 0.7); add('cardboard_box_01', 705, -24.8, 0.4); add('cardboard_box_01', 705.5, -24.4, 1.2);
// على الرمل نخلّي القاعدة على ارتفاع الشاطئ
for (const p of PLACE) if (p[1] > 600 && p[1] < 792 && p[3] > 33.3 && p[3] < 150 && p[2] === 0) p[2] = lakeY(p[1], p[3]);

// ===== القسم 14 (ب): «تلّ الحسم» — أغراض عسكرية حقيقية (Poly Haven، CC0) بالخندق والمدفعية والذخيرة والاتصالات والمهبط والقلعة =====
for (const x of [-30, 160, 310, 420]) { add('ammo_box', x, -1685.4, x * 0.01); add('metal_jerrycan_green', x + 1.2, -1685.6, 0.8); }
add('binoculars', 150.4, -1680.5, 0.3, 1, 1.25); add('binoculars', -120.3, -1680.6, 2.6, 1, 1.25);
add('concrete_road_barrier_02', 222, -1675.5, 0); add('concrete_road_barrier_02', 246, -1675.5, 0); add('flood_lights', 244, -1677.5, -0.5);
add('portable_searchlight', -141, -1733.5, 0.8, 1.4); add('propane_tank', -142.5, -1749, 0.2); add('wooden_crate_01', -143, -1738, 0.4);
for (const x of [284, 300, 316]) { add('ammo_box', x, -1751.5, 0.2); add('ammo_box', x + 0.2, -1751.6, 1.3, 1, 0.31); }
add('wooden_crate_01', 270, -1741, 0.4); add('wooden_crate_01', 271.1, -1741.2, 1.1); add('binoculars', 330, -1744, 0.3, 1, 0.9);
for (const [x, z, r] of [[395, -1779, 0.1], [397.2, -1779.2, 1.5], [452, -1779, 0.6], [454.2, -1779.4, 2.2]]) add('wooden_military_crate', x, z, r);
add('old_military_crate', 424, -1781, 0.2); add('ammo_box', 426.2, -1781.4, 1.1); add('metal_jerrycan_green', 384, -1770, 0.4); add('metal_jerrycan_green', 385, -1770.4, 1.7); add('small_lpg_tank', 466, -1770, 0.3);
add('vintage_radio_transceiver', 91.5, -1787.4, 0, 1, 0.85); add('vintage_radio_transceiver', 102.5, -1787.4, 0.1, 1, 0.85); add('metal_stool_01', 91.5, -1785.6, 0.4); add('metal_stool_01', 102.5, -1785.6, 2.2);
add('worn_metal_rack', 104.9, -1780.5, -H); add('medical_box', 89.2, -1779, 0.4); add('portable_generator', 131.5, -1775, 0.5); add('old_military_compressor', 84, -1760, 1.2);
add('small_lpg_tank', 406, -1852, 0.3); add('metal_jerrycan', 409, -1851, 0.6); add('metal_jerrycan', 409.6, -1851.6, 2.1); add('old_tyre', 498, -1890, 0.3); add('old_tyre', 496.8, -1889.4, 1.2);
add('portable_searchlight', 500, -1849, -2.4, 1.4); add('flood_lights', 404, -1880, 0.6); add('ammo_box', 490, -1860, 0.2);
add('vintage_radio_transceiver', 118, -1891.9, 0, 1, 0.8); add('binoculars', 121.5, -1891.8, 0.6, 1, 0.8); add('steel_frame_shelves_01', 128.4, -1886, -H); add('medical_box', 112.5, -1884, 0.4); add('metal_office_desk', 124, -1884.5, Math.PI);
for (const [x, z, r] of [[96, -1860, 0.1], [97.3, -1860.2, 1.4], [96.6, -1860.1, 0.6]]) add('wooden_military_crate', x, z, r);
add('wooden_military_crate', 96.6, -1860.1, 0.2, 1, 0.42); add('ammo_box', 180, -1862, 0.4); add('ammo_box', 181, -1862.6, 1.6);
add('concrete_road_barrier_02', 134, -1844.5, 0); add('concrete_road_barrier_02', 150, -1844.5, 0); add('flood_lights', 131, -1851, 0.5); add('old_military_compressor', 196, -1880, 1.2); add('portable_generator', 200, -1888, 0.4);
add('barrel_02', 204, -1870, 0.3); add('barrel_01', 205, -1871, 1.1); add('barrel_02', 204.4, -1872, 2.1);
add('wooden_crate_01', -168, -1866, 0.3); add('metal_jerrycan_green', -172, -1866.5, 1.1);
add('cardboard_box_01', -245, -1294.6, 0.3); add('plastic_crate_01', -231, -1294.2, 0.5); add('plastic_crate_01', -230.4, -1294.4, 1.4, 1, 0.3); add('hand_truck', -235, -1295, 0.7);
const live = [];
// القسم 7: أغراض حقيقية بدكاكين السلاح والسكاكين والعتاد
function shopProps() {
  const seen = new Set();
  for (const S of SHOP_SPOTS) {
    const k = S.kind + ':' + S.xFace.toFixed(1) + ':' + S.mid.toFixed(1); if (seen.has(k)) continue; seen.add(k);
    const cx = S.xFace + S.side * 0.45, ry = Math.PI / 2;
    if (S.kind === 'rifles' || S.kind === 'heavy') { add('bolt_action_rifle_7_62', cx, S.mid + 0.35, ry, 1, 1.06); add('wooden_military_crate', S.cx, S.z0 + 0.55, 0.2, 0.8, 0.25); if (S.kind === 'heavy') { add('stick_grenade', cx, S.mid - 0.45, 0.4, 1, 1.06); add('stick_grenade', cx + 0.08, S.mid - 0.6, 1.1, 1, 1.06); } }
    else if (S.kind === 'pistols') { add('service_pistol', cx, S.mid + 0.2, ry + 0.3, 1, 1.31); add('service_pistol', cx, S.mid - 0.5, ry - 0.5, 1, 1.31); }
    else if (S.kind === 'ammo') { add('wooden_military_crate', S.cx, S.z1 - 0.55, 1.4, 0.8, 0.25); add('metal_toolbox', S.cx + S.side * 0.3, S.z0 + 0.45, 0.6, 1, 0.25); }
    else if (S.kind === 'blades') { add('machete', cx, S.mid - 0.4, ry, 1, 1.06); add('hatchet', cx, S.mid + 0.35, ry + 0.4, 1, 1.06); add('crowbar_01', S.cx, S.z1 - 0.4, 0.3, 1, 0.26); }
    else if (S.kind === 'armor') add('metal_toolbox', S.cx, S.z0 + 0.4, 0.2, 1, 0.25);
  }
}
export async function placeResProps(scene, Q) {
  await Assets.ready(); shopProps();
  const ids = [...new Set(PLACE.map(p => p[0]))].filter(id => Assets.has(id)); if (!ids.length) return 0;
  await Promise.all(ids.map(id => Assets.model(id).catch(() => null))); // تحميل متوازي ثم توزيع النسخ
  let n = 0;
  for (const [id, x, y, z, ry, s] of PLACE) {
    if (!Assets.has(id)) continue;
    try {
      const o = await Assets.model(id); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s);
      // نخلّي القاعدة على السطح بالضبط (العوّامات تطفو: قاعدتها تحت الماي)
      o.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(o); if (!/sea_marker|ocean_buoy|coast_rocks_01/.test(id)) o.position.y += y - box.min.y; else o.position.y += y - (box.min.y + (box.max.y - box.min.y) * 0.22);
      const big = id === 'ph_coast_rocks_01' || id === 'ph_lateral_sea_marker' || /boulder|flood/.test(id);
      o.traverse(m => { if (m.isMesh) { m.castShadow = Q.shadow > 0 && (big || box.max.y - box.min.y > 0.5); m.receiveShadow = Q.shadow > 0; } });
      scene.add(o); live.push({ o, x, z, r: big ? 260 : 110 }); n++;
    } catch (e) { console.warn('resprop', id, e.message); }
  }
  return n;
}
// إخفاء البعيد (يُستدعى كل نصف ثانية تقريباً)
export function cullResProps(cam, mul = 1) { for (const L of live) { const v = Math.hypot(L.x - cam.x, L.z - cam.z) < L.r * mul; if (L.o.visible !== v) L.o.visible = v; } }
