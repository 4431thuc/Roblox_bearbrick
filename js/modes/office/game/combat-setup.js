'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- combat ---------- */
const cx = x => x * CELL + CELL / 2,
  cy = y => y * CELL + CELL / 2 + 8;
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const ORDER = [3, 2, 4, 1, 5, 0, 6];
function genEnemy() {
  const r = G.round;
  if (r <= 3) {
    const w = [
      ['kh', 'kh'],
      ['kh', 'dt', 'kh'],
      ['kh', 'tt', 'kh', 'dt'],
    ][r - 1];
    return w.map((id, i) => ({ d: UD[id], star: 1, x: ORDER[i], y: UD[id].r === 'rm' ? 1 : 3 }));
  }
  const b = G.bots[G.opp],
    ease = (P.c.games < 3 ? 1 : 0) + (G.streak <= -2 ? 1 : 0) + (G.hp < 40 ? 1 : 0),
    lvl = Math.max(3, Math.min(9, 2 + Math.floor((r - 1) / 3) + b.hard - ease)),
    used = new Set(),
    out = [];
  for (let i = 0; i < lvl; i++) {
    const cost = rollCost(lvl);
    let cand = U.filter(u => u.cost === cost && !used.has(u.id));
    const fav = cand.filter(u => b.fav.includes(u.g));
    let p =
      fav.length && Math.random() < 0.65 ? rnd(fav) : cand.length ? rnd(cand) : rnd(U.filter(u => !used.has(u.id)));
    used.add(p.id);
    const p2 = clamp(0.08 * (r - 5) - ease * 0.1, 0, 0.75) * (p.cost <= 3 ? 1 : 0.6),
      p3 = r >= 12 && p.cost <= 2 ? clamp(0.05 * (r - 11), 0, 0.45) : r >= 16 && p.cost === 3 ? 0.12 : 0;
    const q = Math.random(),
      its = [],
      IK = Object.keys(ITEMS);
    if (r >= 5 && Math.random() < 0.2 + 0.02 * (r - 5)) its.push(rnd(IK));
    if (r >= 10 && Math.random() < 0.2) its.push(rnd(IK));
    out.push({ d: p, star: q < p3 ? 3 : q < p2 + p3 ? 2 : 1, items: its });
  }
  const front = out.filter(o => o.d.r === 'bk' || o.d.r === 'cc'),
    back = out.filter(o => !(o.d.r === 'bk' || o.d.r === 'cc'));
  front.forEach((o, i) => {
    o.y = i < 7 ? 3 : 2;
    o.x = ORDER[i % 7];
  });
  back.forEach((o, i) => {
    o.y = i < 7 ? 0 : 1;
    o.x = ORDER[i % 7];
  });
  return out;
}
function bonusOf(d, side) {
  if (side === 1 || d.creep || !d.g) return { sk: 0, th: 0 };
  return {
    sk: skinOf(d) ? 0.1 : 0,
    th: Object.keys(THEMES).some(k => THEMES[k].g === d.g && P.own.themes.includes(k)) ? 0.05 : 0,
  };
}
function mkF(d, star, side, x, y, items) {
  const s = stats(d, star),
    sk = !d.creep && d.skill ? d.skill : null;
  const f = {
    d,
    star,
    side,
    x,
    y,
    px: cx(x),
    py: cy(y),
    hp: s.hp,
    maxHp: s.hp,
    atk: s.atk,
    as: s.as,
    rg: s.rg,
    ar: s.ar,
    dodge: 0,
    crit: 0,
    ls: 0,
    dmgM: 1,
    asM: 1,
    shield: 0,
    skill: sk,
    sfx: sk ? sk.fx.map(e => scaleFx(e, star)) : null,
    casting: null,
    mana: sk ? Math.round(sk.m * (sk.sm || 0)) : 0,
    maxMana: sk ? sk.m : 0,
    cd: 0.25 + Math.random() * 0.4,
    mv: null,
    stun: 0,
    taunt: 0,
    buffs: [],
    target: null,
    alive: true,
    flash: 0,
    lunge: 0,
    stuck: 0,
    ret: 0,
    dd: 0,
    dt: 0,
    hd: 0,
    items: items || [],
  };
  {
    const b = bonusOf(d, side),
      m = 1 + b.sk + b.th;
    if (m > 1) {
      f.hp = f.maxHp = Math.round(f.hp * m);
      f.atk = Math.round(f.atk * m);
    }
  }
  f.items.forEach(id => ITEMS[id] && ITEMS[id].f(f));
  return f;
}
function applyTraits(fs) {
  const c = counts(fs.map(f => f.d));
  let heal = 0;
  for (const k in c) {
    const t = tierOf(k, c[k]);
    if (t < 0) continue;
    const v = TR[k].v[t];
    fs.forEach(f => {
      if (k === 'xd' && f.d.g === 'xd') f.ar += v;
      if (k === 'at') f.ls += v / 100;
      if (k === 'it' && f.d.g === 'it') f.asM += v / 100;
      if (k === 'gd') f.dmgM += v / 100;
      if (k === 'vp' && f.d.g === 'vp') f.dodge += v / 100;
      if (k === 'bk' && f.d.r === 'bk') {
        f.maxHp = Math.round(f.maxHp * (1 + v / 100));
        f.hp = f.maxHp;
      }
      if (k === 'cc' && f.d.r === 'cc') f.dmgM += v / 100;
      if (k === 'rm' && f.d.r === 'rm') f.asM += v / 100;
      if (k === 'dl' && f.d.r === 'dl') f.crit += v / 100;
      if (k === 'hc') f.shield += v;
      if (k === 'sep') {
        f.maxHp = Math.round(f.maxHp * (1 + v / 100));
        f.hp = f.maxHp;
        f.dmgM += v / 100;
      }
    });
    if (k === 'yt') heal = v / 100;
  }
  return heal;
}
function startCombat() {
  if (C || G.over) return;
  sel = null;
  hideTip();
  const free = [];
  for (let y = 4; y < 8; y++) for (const x of ORDER) if (!G.board[y * 7 + x]) free.push(y * 7 + x);
  while (boardCount() < G.lvl) {
    const bi = G.bench.findIndex(Boolean);
    if (bi < 0 || !free.length) break;
    G.board[free.shift()] = G.bench[bi];
    G.bench[bi] = null;
  }
  C = {
    f: [],
    occ: Array(56).fill(null),
    proj: [],
    fx: [],
    t: 0,
    heal: [0, 0],
    ht: 0,
    over: false,
    gold: 0,
    shake: 0,
    cut: null,
    tm: [],
    cb: [4 + Math.random() * 4, 4 + Math.random() * 4],
    cbN: [0, 0],
  };
  if (!G.foe || !G.foe.length)
    G.foe = genEnemy().map(o => ({ id: o.d.id, star: o.star, x: o.x, y: o.y, items: o.items || [] }));
  boardUnits().forEach(({ u }) => {
    P.pick[u.id] = (P.pick[u.id] || 0) + 1;
  });
  saveP();
  const mine = boardUnits().map(({ u, i }) => mkF(UD[u.id], u.star, 0, i % 7, Math.floor(i / 7), u.items));
  const foe = G.foe.map(o => mkF(UD[o.id], o.star, 1, o.x, o.y, o.items));
  C.heal[0] = applyTraits(mine);
  C.heal[1] = applyTraits(foe);
  C.f = [...mine, ...foe];
  LAST = C.f;
  C.ct = [counts(mine.map(f => f.d)), counts(foe.map(f => f.d))];
  if (Object.keys(C.ct[0]).some(k => medalI(k, tierOf(k, C.ct[0][k])) === 2)) G.stats.goldTrait = 1;
  C.f.forEach(f => (C.occ[f.y * 7 + f.x] = f));
  C.f
    .filter(f => f.d.r === 'dl')
    .forEach(f => {
      const rows = f.side === 0 ? [0, 1, 2] : [7, 6, 5];
      for (const y of rows) {
        const xs = [...Array(7).keys()].sort((a, b) => Math.abs(a - f.x) - Math.abs(b - f.x));
        const x = xs.find(x => !C.occ[y * 7 + x]);
        if (x !== undefined) {
          C.occ[f.y * 7 + f.x] = null;
          C.fx.push({ k: 'dash', x1: f.px, y1: f.py, x2: cx(x), y2: cy(y), c: gcol(f.d), t: 0, d: 0.4 });
          f.x = x;
          f.y = y;
          f.px = cx(x);
          f.py = cy(y);
          C.occ[y * 7 + x] = f;
          break;
        }
      }
    });
  C.f
    .filter(f => f.shield > 0)
    .forEach(f => C.fx.push({ k: 'ring', x: f.px, y: f.py - 20, r: 30, c: '#a8d4ff', t: 0, d: 0.5 }));
  AU.mode = 'combat';
  sfx('start');
  renderUI();
  renderStats();
}
const asNow = f => f.as * Math.max(0.25, f.asM + f.buffs.reduce((s, b) => s + (b.as || 0), 0));
const dmgNow = f => Math.max(0.2, f.dmgM + f.buffs.reduce((s, b) => s + (b.dmg || 0), 0));
