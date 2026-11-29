'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- build runtime tables from UNIT_DEFS ----------
   Tạo RAW (định dạng gốc của game), LOOK và EN.units từ dữ liệu khai báo. */
(function validateUnits() {
  const seen = new Set();
  UNIT_DEFS.forEach(u => {
    const w = m => console.warn('[units] ' + u.id + ': ' + m);
    if (seen.has(u.id)) w('trùng id');
    seen.add(u.id);
    if (!TR[u.trait] || TR[u.trait].k !== 'g') w('ngành (trait) không hợp lệ: ' + u.trait);
    if (!TR[u.role] || TR[u.role].k !== 'r') w('vai trò (role) không hợp lệ: ' + u.role);
    if (!RB[u.role]) w('thiếu chỉ số gốc RB cho role ' + u.role);
    if (!(u.cost >= 1 && u.cost <= 5)) w('cost phải 1..5');
    if (!u.skill || !Array.isArray(u.skill.fx) || !u.skill.fx.length) w('thiếu skill.fx');
  });
})();
const RAW = UNIT_DEFS.map(u => [
  u.id,
  u.name.vi,
  u.cost,
  u.trait,
  u.role,
  u.prop,
  { n: u.skill.name.vi, m: u.skill.m, ct: u.skill.ct, sm: u.skill.sm, d: u.skill.desc.vi, fx: u.skill.fx },
  u.o,
]);
const CREEP_LOOK = { kh: {}, dt: { acc: ['shades'] }, tt: { hat: 'guard', acc: ['glasses'] } };
const UNIT_EN = Object.fromEntries(
  UNIT_DEFS.map(u => [
    u.id,
    [u.name.en || u.name.vi, u.skill.name.en || u.skill.name.vi, u.skill.desc.en || u.skill.desc.vi],
  ]),
);
Object.assign(UNIT_EN, { kh: ['Grumpy Client'], dt: ['Flaky Partner'], tt: ['Inspection Team'] });
const U = RAW.map(([id, n, cost, g, r, prop, skill, o]) => ({ id, n, cost, g, r, prop, skill, o: o || {} }));
U.forEach(u => {
  u.skill.m = Math.round((u.skill.m * 1.65) / 5) * 5;
});
const UD = {};
U.forEach(u => (UD[u.id] = u));
[
  { id: 'kh', n: 'Khách Khó Tính', r: 'cc', prop: '😤', hp: 380, atk: 32, as: 0.6, rg: 1, ar: 5 },
  { id: 'dt', n: 'Đối Tác Bùng Kèo', r: 'rm', prop: '🙄', hp: 320, atk: 34, as: 0.7, rg: 3, ar: 0 },
  { id: 'tt', n: 'Đoàn Thanh Tra', r: 'bk', prop: '🕵️', hp: 1250, atk: 62, as: 0.6, rg: 1, ar: 30 },
].forEach(c => {
  UD[c.id] = Object.assign({ cost: 1, g: null, creep: 1, o: {} }, c);
});
