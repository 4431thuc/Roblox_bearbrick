'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- combos ---------- */
function comboTick(dt) {
  for (const s of [0, 1]) {
    C.cb[s] -= dt;
    if (C.cb[s] > 0) continue;
    C.cb[s] = 8 + Math.random() * 7;
    if (C.cbN[s] >= 3) continue;
    const al = C.f.filter(f => f.alive && f.side === s && !f.casting && f.stun <= 0);
    const by = {};
    al.forEach(f =>
      [f.d.g, f.d.r].forEach(k => {
        if (k) (by[k] = by[k] || []).push(f);
      }),
    );
    const ks = Object.keys(by).filter(k => by[k].length >= 2 && new Set(by[k].map(f => f.d.id)).size >= 2);
    if (!ks.length || Math.random() < 0.3) continue;
    if (C.spot) continue;
    const k = rnd(ks),
      pool = by[k].sort(() => Math.random() - 0.5),
      a = pool[0],
      b = pool.find(f => f.d.id !== a.d.id);
    doCombo(s, k, a, b);
  }
}
function doCombo(s, k, a, b) {
  C.spot = {
    f: a,
    pair: [a, b],
    set: new Set([a, b]),
    start: C.rt,
    end: C.rt + 1.9,
    dur: 1.9,
    hard: 1,
    combo: 1,
    tel: null,
  };
  C.cbN[s]++;
  if (s === 0) G.stats.combos++;
  const T = TR[k],
    lv = (a.star + b.star) / 2,
    PW = (90 + 70 * lv) * (1 + G.round * 0.04);
  VS = 1;
  fx({ k: 'combo', key: k, side: s, a, b, d: 2.6 }); // màn trình diễn 3D (render3d/combo3d.js)
  fx({ k: 'beam', x1: a.px, y1: a.py - 24, x2: b.px, y2: b.py - 24, c: T.c, d: 0.9 });
  fx({ k: 'charge', f: a, c: T.c, d: 0.7 });
  fx({ k: 'charge', f: b, c: T.c, d: 0.7 });
  C.cut = {
    combo: 1,
    a: a.d,
    b: b.d,
    sa: s === 0 ? skinOf(a.d) : '',
    sb: s === 0 ? skinOf(b.d) : '',
    s: COMBO[k].n,
    k,
    c: T.c,
    side: s,
    t: 0,
    d2: 1.7,
  };
  stampT(BW / 2, s ? BH * 0.28 : BH * 0.72, COMBO[k].n.toUpperCase() + '!', T.c, 22, 0.3);
  sfx('combo');
  later(0.75, () => applyCombo(s, k, a, b, PW));
}
function applyCombo(s, k, a, b, PW) {
  const E = C.f.filter(f => f.alive && f.side !== s),
    A = C.f.filter(f => f.alive && f.side === s),
    src = a.alive ? a : b,
    c = TR[k].c;
  if (!E.length) return;
  const hitAll = (m, col) =>
    E.forEach(o => {
      damage(src, o, PW * m, col || '#ffd84d');
      burst(o.px, o.py - 20, c, 8, 140, { d: 0.4, sz: 3 });
    });
  switch (k) {
    case 'xd': {
      const c0 = E.reduce(
        (bst, e) => {
          const n = E.filter(o => cheb(o, e) <= 1).length;
          return n > bst.n ? { e, n } : bst;
        },
        { e: E[0], n: 0 },
      ).e;
      fall(c0.px, c0.py - 10, '🛢️', 70, 0.5);
      later(0.45, () => {
        fx({
          k: 'splat',
          x: c0.px,
          y: c0.py,
          r: CELL * 1.8,
          c: 'rgba(140,140,140,.85)',
          d: 1.3,
          seed: Math.random() * 99,
        });
        shake(12);
        sfx('boom');
        E.filter(o => o.alive && cheb(o, c0) <= 1).forEach(o => damage(src, o, PW * 2.2, '#ffd84d'));
      });
      A.forEach(o => {
        giveShield(src, o, PW * 1.2);
        fx({ k: 'ibeam', f: o, d: 1.2 });
      });
      break;
    }
    case 'yt':
      fx({ k: 'siren', d: 1 });
      A.forEach(o => {
        heal(o, o.maxHp * 0.25, src);
        o.stun = 0;
        fx({ k: 'cross', x: o.px, y: o.py - 30, c: '#46d17a', sz: 28, d: 0.9 });
      });
      sfx('heal');
      break;
    case 'at':
      icon(BW / 2, s ? BH * 0.75 : BH * 0.25, '🍲', 80, 1.1);
      E.forEach(o => {
        burst(o.px, o.py - 10, '#ff7a1a', 14, 200, { up: 180, sz: 5, d: 0.7 });
      });
      hitAll(1.1, '#ff9a3d');
      A.forEach(o => heal(o, PW * 0.8, src));
      sfx('fire');
      shake(8);
      break;
    case 'kd':
      for (let i = 0; i < 16; i++)
        fall(Math.random() * BW, (s ? BH * 0.55 : 0) + Math.random() * BH * 0.45, '💵', 22, 0.7, Math.random() * 0.4);
      later(0.5, () => {
        hitAll(1, '#ffd21f');
        sfx('cash');
      });
      if (s === 0) {
        G.gold += 2;
        ftext(a.px, a.py - 50, L('+2 vàng', '+2 gold'), '#ffd21f', true);
        renderUI();
      }
      break;
    case 'it':
      fx({ k: 'glitch', d: 1 });
      E.forEach((o, i) =>
        later(i * 0.06, () => {
          if (!o.alive) return;
          fx({ k: 'bolt', x1: o.px, y1: -10, x2: o.px, y2: o.py - 20, c: '#38e0ff', d: 0.35 });
          damage(src, o, PW * 0.8, '#ffd84d');
          stunT(o, 1.5);
        }),
      );
      sfx('zap');
      sfx('glitch');
      break;
    case 'gd':
      icon(BW / 2, s ? BH * 0.75 : BH * 0.25, '📢', 64, 1);
      E.forEach(o => {
        o.buffs.push({ as: -0.35, t: 4 });
        ftext(o.px, o.py - 50, L('−35% tốc', '−35% speed'), '#ffb3b3');
      });
      hitAll(0.9);
      sfx('whistle');
      break;
    case 'vp':
      E.forEach(o => {
        o.buffs.push({ dmg: -0.4, t: 4 });
        burst(o.px, o.py - 40, '#fff', 2, 40, {
          glyph: LANG === 'en' ? ['psst', 'hot gossip', 'heard?'] : ['xì xào', 'tin hot', 'nghe chưa'],
          g: -40,
          sz: 9,
          d: 1.2,
        });
      });
      hitAll(0.9, '#d9b3ff');
      icon(BW / 2, s ? BH * 0.75 : BH * 0.25, '🗣️', 64, 1);
      sfx('swarm');
      break;
    case 'bk':
      A.forEach(o => {
        giveShield(src, o, PW * 2.5);
        fx({ k: 'bubble', f: o, c: '#a8d4ff', d: 0.9 });
        fx({ k: 'ibeam', f: o, d: 1.3 });
      });
      sfx('shield');
      sfx('build');
      break;
    case 'cc':
      A.forEach(o => {
        o.buffs.push({ as: 0.6, t: 4 });
        fx({ k: 'swirl', f: o, c: '#ff5a5f', d: 4 });
        plusUp(o, '#ff5a5f', '▲', 3);
      });
      sfx('buff');
      break;
    case 'rm':
      for (let i = 0; i < 8; i++) {
        const f = rnd(A),
          t = rnd(E);
        if (f && t)
          C.proj.push({
            x: f.px,
            y: f.py - 24,
            t,
            src,
            dmg: PW * 0.8,
            spd: 520,
            c,
            glyph: '📎',
            gs: 24,
            delay: i * 0.08,
          });
      }
      sfx('nuke');
      break;
    case 'dl': {
      const v = E.reduce((p, q) => (q.hp < p.hp ? q : p));
      [a, b].forEach((x, i) =>
        later(i * 0.15, () => {
          if (!x.alive || !v.alive) return;
          fx({ k: 'dash', x1: x.px, y1: x.py, x2: v.px, y2: v.py, c, d: 0.35, ghost: x.d });
          fx({ k: 'xslash', x: v.px, y: v.py - 20, c: '#ff3b30', d: 0.4, big: 2 });
          damage(x, v, PW * 2.5, '#ff5a5f');
          sfx('exec');
        }),
      );
      shake(8);
      break;
    }
    case 'hc':
      A.forEach(o => {
        heal(o, PW * 1.2, src);
        giveShield(src, o, PW * 1.2);
        fx({ k: 'pillar', x: o.px, y: o.py + 10, w: 46, c: 'rgba(224,54,143,.5)', d: 0.9 });
      });
      sfx('heal');
      break;
    case 'sep':
      fx({ k: 'flash', c: 'rgba(255,214,77,.35)', d: 0.4 });
      A.forEach(o => {
        o.buffs.push({ dmg: 0.4, t: 5 }, { as: 0.4, t: 5 });
        plusUp(o, '#ffd21f', '▲', 3);
      });
      sfx('gong');
      break;
  }
}
