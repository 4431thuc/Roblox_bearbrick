'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- power ---------- */
function fPow(f) {
  if (!f.alive) return 0;
  const ehp = ((f.hp + f.shield) * (100 + Math.max(0, f.ar))) / 100 / (1 - Math.min(0.6, f.dodge));
  const dps = f.atk * dmgNow(f) * f.as * Math.max(0.2, f.asM) * (1 + f.crit) * (1 + f.ls * 0.5);
  return ehp / 6 + dps * 8 + (f.skill ? f.star * 40 : 0);
}
const teamPow = fs => Math.round(fs.reduce((s, f) => s + fPow(f), 0));
function planPow(list, side) {
  const fs = list.map(o => mkF(o.d, o.star, side, o.x, o.y, o.items));
  applyTraits(fs);
  return teamPow(fs);
}
function renderPower() {
  let a, b;
  if (C) {
    a = teamPow(C.f.filter(f => f.side === 0));
    b = teamPow(C.f.filter(f => f.side === 1));
  } else {
    a = planPow(
      boardUnits().map(({ u, i }) => ({ d: UD[u.id], star: u.star, x: i % 7, y: Math.floor(i / 7), items: u.items })),
      0,
    );
    b = planPow(
      (G.foe || []).map(o => ({ d: UD[o.id], star: o.star, x: o.x, y: o.y, items: o.items })),
      1,
    );
  }
  $('#pwA').textContent = a.toLocaleString(LOC());
  $('#pwB').textContent = b.toLocaleString(LOC());
  $('#pwBar').style.width = (a + b ? (a / (a + b)) * 100 : 50) + '%';
  $('#pwBn').textContent = G.round <= 3 ? L('Khách hàng', 'Clients') : L('Đối thủ', 'Opponent');
}
