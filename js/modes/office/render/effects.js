'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- effects ---------- */
let VS = 1;
function fx(o) {
  o.t = -(o.dl || 0);
  if (o.k === 'dim') return o;
  if (o.k === 'stamp') o.sz *= 0.7 + 0.3 * VS;
  if (o.k === 'fall' || o.k === 'icon') o.sz *= 0.7 + 0.3 * VS;
  C.fx.push(o);
  return o;
}
function later(d, fn) {
  C.tm.push({ t: d, fn, vs: VS });
}
function shake(v) {
  C.shake = Math.max(C.shake, v * VS);
}
function ftext(x, y, s, c, big, huge) {
  fx({ k: 'txt', x: x + (Math.random() * 16 - 8), y, s: String(s), c, d: huge ? 1.2 : big ? 1.3 : 0.85, big, huge });
}
/* Vết tích còn đọng trên sàn sau khi chiêu trúng: vết cháy nứt, khói, tàn lửa (k:'scar').
   r: bán kính (px bàn cờ), c: màu chiêu, stun: có choáng (thêm vòng xoáy vàng).
   Vết mới gần vết cũ thì "làm mới" vết cũ thay vì chồng thêm; tối đa 14 vết cùng lúc. */
function residue(x, y, r, c, stun) {
  if (!C) return;
  const scars = C.fx.filter(e => e.k === 'scar'),
    near = scars.find(e => Math.abs(e.x - x) < 26 && Math.abs(e.y - y) < 26);
  if (near) {
    if (near.t > 0) near.t = Math.min(near.t, near.d * 0.12);
    near.r = Math.max(near.r, r);
    near.stun = near.stun || !!stun;
    return;
  }
  if (scars.length >= 14) return;
  fx({ k: 'scar', x, y, r, c, stun: !!stun, d: 3.4 + Math.random() * 0.8, seed: Math.random() * 1000 });
}
function burst(x, y, c, n, spd, o = {}) {
  n = Math.max(2, Math.round(n * (0.45 + 0.55 * VS)));
  for (let i = 0; i < n; i++) {
    const a = o.a != null ? o.a + (Math.random() - 0.5) * (o.spread || 1) : Math.random() * Math.PI * 2,
      s = spd * (0.4 + Math.random() * 0.6);
    fx({
      k: 'part',
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - (o.up || 0),
      g: o.g ?? 260,
      c: Array.isArray(c) ? rnd(c) : c,
      sz: o.sz || 3,
      d: o.d || 0.5,
      glyph: o.glyph ? (Array.isArray(o.glyph) ? rnd(o.glyph) : o.glyph) : null,
      emo: o.emo,
      dl: o.dl,
    });
  }
}
function plusUp(f, c, glyph, n) {
  for (let i = 0; i < (n || 5); i++)
    fx({
      k: 'part',
      x: f.px + (Math.random() * 36 - 18),
      y: f.py - 10 + Math.random() * 10,
      vx: 0,
      vy: -40 - Math.random() * 40,
      g: 0,
      c,
      sz: 12,
      d: 0.8,
      glyph,
      dl: i * 0.04,
    });
}
function icon(x, y, s, sz, d, dl) {
  fx({ k: 'icon', x, y, s, sz: sz || 30, d: d || 0.8, dl });
}
function stampT(x, y, s, c, sz, dl) {
  fx({
    k: 'stamp',
    x: clamp(x, 70, BW - 70),
    y: clamp(y, 26, BH - 20),
    s,
    c,
    sz: sz || 17,
    d: 1.1,
    rot: -0.12 + Math.random() * 0.08,
    dl,
  });
}
function arc(f, t, glyph, d, o = {}) {
  fx({
    k: 'arc',
    x1: f.px,
    y1: f.py - 26,
    x2: t.px,
    y2: t.py - 24,
    h: o.h ?? 60,
    glyph,
    sz: o.sz || 28,
    d,
    spin: o.spin ?? 8,
    dl: o.dl,
  });
}
function fall(x, y, glyph, sz, d, dl) {
  fx({ k: 'fall', x, y, glyph, sz, d: d || 0.7, from: BH * 0.5, dl });
}
const ENEMY = f => C.f.filter(e => e.alive && e.side !== f.side),
  ALLY = f => C.f.filter(e => e.alive && e.side === f.side);
function hitVfx(src, t, cr) {
  const c = gcol(src.d),
    x = t.px,
    y = t.py - 20;
  if (src.rg > 1) {
    burst(x, y, c, 7, 120, { d: 0.3, g: 0, sz: 3 });
    fx({ k: 'ring', x, y, r: 16, c, d: 0.2 });
    sfx('hit');
  } else if (src.d.r === 'bk' || src.d.r === 'sep') {
    fx({ k: 'punch', x, y, c, d: 0.26, big: src.d.r === 'sep' });
    sfx('punch');
  } else if (src.d.r === 'dl') {
    fx({ k: 'xslash', x, y, c, d: 0.26 });
    sfx('slash');
  } else {
    fx({ k: 'slash', x, y, a: Math.atan2(t.py - src.py, t.px - src.px), c, d: 0.26 });
    sfx('slash');
  }
  if (cr) {
    fx({ k: 'xslash', x, y, c: '#ff3b30', d: 0.32, big: 1 });
    ftext(x, y - 18, L('Chí mạng!', 'Crit!'), '#ff5a5f');
    sfx('crit');
  }
}
function cutIn(f) {
  C.cut = {
    skin: f.side === 0 ? skinOf(f.d) : '',
    d: f.d,
    star: f.star,
    s: f.skill.n,
    c: gcol(f.d),
    side: f.side,
    t: 0,
    d2: f.d.cost >= 4 ? 1.4 : 1.1,
  };
}
