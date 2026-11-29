'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- economy & scaling rules, bots ---------- */
const ODDS = {
  1: [100, 0, 0, 0, 0],
  2: [100, 0, 0, 0, 0],
  3: [75, 25, 0, 0, 0],
  4: [55, 30, 15, 0, 0],
  5: [45, 33, 20, 2, 0],
  6: [30, 40, 25, 5, 0],
  7: [19, 30, 35, 15, 1],
  8: [16, 20, 35, 25, 4],
  9: [9, 15, 30, 30, 16],
};
const XPN = { 1: 2, 2: 2, 3: 6, 4: 10, 5: 20, 6: 36, 7: 48, 8: 72 };
const POOLN = [0, 18, 15, 12, 10, 8];
const SM = [0, 1, 1.8, 3.24];
const SKV = [0, 0.4, 0.65, 1],
  SKS = [0, 0.5, 0.75, 1],
  SKN = [0, 0.5, 0.75, 1],
  SKD = [0, 0.6, 0.8, 1],
  SKG = [0, 0.34, 0.67, 1],
  PCT = ['rage', 'teamAS', 'teamDmg'];
function scaleFx(e, st) {
  const o = { ...e };
  if (e.v != null) {
    if (e.t === 'taunt') o.v = +(e.v * SKS[st]).toFixed(1);
    else if (e.t === 'gold') o.v = Math.max(1, Math.round(e.v * SKG[st]));
    else o.v = PCT.includes(e.t) ? +(e.v * SKV[st]).toFixed(2) : Math.round(e.v * SKV[st]);
  }
  if (e.s) o.s = +(e.s * SKS[st]).toFixed(1);
  if (e.n) o.n = Math.max(1, Math.round(e.n * SKN[st]));
  if (e.d) o.d = +(e.d * SKD[st]).toFixed(1);
  if (e.r) o.r = st === 1 ? Math.max(1, e.r - 1) : e.r;
  if (e.t === 'exec') o.p = +(e.p * SKV[st]).toFixed(2);
  return o;
}
const vn = v => (LANG === 'en' ? String(v) : String(v).replace('.', ','));
function skillVal(sk, st, k, i) {
  const e = scaleFx(sk.fx[i], st);
  let v = k === 'g' || k === 't' ? e.v : e[k];
  if (k === 'v' && PCT.includes(e.t)) v = Math.round(v * 100);
  if (k === 'p') v = Math.round(v * 100);
  return v;
}
function skillText(sk, st) {
  return sk.d.replace(/\{([vsndrptg])(\d?)\}/g, (_, k, i) => `<b>${vn(skillVal(sk, st, k, +i || 0))}</b>`);
}
function skillScale(sk, cur) {
  const i = sk.fx.findIndex(e => e.v != null && e.t !== 'taunt');
  if (i < 0) return '';
  const k = sk.fx[i].t === 'gold' ? 'g' : 'v',
    pc = PCT.includes(sk.fx[i].t) ? '%' : '';
  return [1, 2, 3]
    .map(st => `<span class="${st === cur ? 'cur' : ''}">${'★'.repeat(st)} ${vn(skillVal(sk, st, k, i))}${pc}</span>`)
    .join('');
}
const BOTS = [
  ['Tập Đoàn Bê Tông Vững', ['xd', 'vp']],
  ['Bệnh Viện Tư Vạn An', ['yt', 'gd']],
  ['Chuỗi Phở Ông Tư', ['at', 'kd']],
  ['Startup Deadline Corp', ['it', 'kd']],
  ['Trường Liên Cấp Ánh Dương', ['gd', 'vp']],
  ['Cty TNHH Một Mình Tao', ['kd', 'at']],
  ['Phần Mềm Bug Free', ['it', 'xd']],
];
const WAVES = ['Khách hàng khó tính', 'Đối tác bùng kèo', 'Đoàn thanh tra'];
