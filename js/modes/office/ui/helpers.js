'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- small UI helpers: trait colours, shapes, medal badges ---------- */
const gcol = d => (d.g ? TR[d.g].c : '#9aa0ad');
const shp = k =>
  `<i class="sh ${TR[k].k === 'g' ? 'sq' : 'tri'}" style="--c:${TR[k].c}" aria-hidden="true">${TR[k].e}</i>`;
const MEDAL = ['#cd7f32', '#d8dee6', '#ffd21f'],
  MEDALN = ['Đồng', 'Bạc', 'Vàng'];
const medalI = (k, t) => (t < 0 ? -1 : t === TR[k].th.length - 1 ? 2 : t === 0 ? 0 : 1);
function badgeSVG(k, t) {
  const T = TR[k],
    mi = medalI(k, t),
    m = mi < 0 ? 'none' : MEDAL[mi],
    g = T.k === 'g',
    p = g ? 'M6 6h28v28H6z' : 'M20 4L37 35H3z';
  return `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><path d="${p}" fill="none" stroke="${m}" stroke-width="7" stroke-linejoin="round"/><path d="${p}" fill="${mi < 0 ? '#9a9488' : T.c}" stroke="#1b1a17" stroke-width="2" stroke-linejoin="round"/><path d="${g ? 'M9 9h22v6H9z' : 'M20 10L26 21H14z'}" fill="rgba(255,255,255,.25)"/><text x="20" y="${g ? 21 : 26}" text-anchor="middle" dominant-baseline="central" font-size="${g ? 19 : 15}" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif">${T.e}</text></svg>`;
}
