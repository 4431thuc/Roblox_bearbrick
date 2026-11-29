'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- unit registry ----------
   Mỗi file js/data/units/<ngành>.js gọi defineUnits(trait, [...]).
   Thứ tự nạp file = thứ tự tướng trong U (ảnh hưởng thứ tự hiển thị, pool). */
const UNIT_DEFS = [];
function defineUnits(trait, list) {
  list.forEach(u => UNIT_DEFS.push({ ...u, trait }));
}
