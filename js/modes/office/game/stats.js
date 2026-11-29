'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- unit stats by cost/star ---------- */
function stats(d, star) {
  if (d.creep) return { hp: Math.round(d.hp * 1.4 * 0.8), atk: d.atk, as: d.as, rg: d.rg, ar: d.ar };
  const b = RB[d.r],
    m = SM[star];
  return {
    hp: Math.round(b.hp * 1.5 * 0.8 * (1 + 0.2 * (d.cost - 1)) * m),
    atk: Math.round(b.atk * (1 + 0.22 * (d.cost - 1)) * m),
    as: b.as,
    rg: d.o.rg || b.rg,
    ar: b.ar,
  };
}
