'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- state ---------- */
let G,
  C = null,
  LAST = null,
  sel = null,
  drag = null,
  speed = 1,
  stM = 'dd',
  stS = 0;
function fresh() {
  const pool = {};
  U.forEach(u => (pool[u.id] = POOLN[u.cost]));
  return {
    round: 1,
    hp: 100,
    gold: 6,
    lvl: 2,
    xp: 0,
    streak: 0,
    bench: Array(10).fill(null),
    board: Array(56).fill(null),
    shop: [],
    locked: false,
    pool,
    uid: 1,
    opp: -1,
    lastOpp: -1,
    bots: BOTS.map(([name, fav], i) => ({
      name,
      fav,
      hp: 100,
      alive: true,
      hard: i === 0 || i === 4 ? 1 : 0,
      pw: 0.8 + Math.random() * 0.25,
    })),
    log: [],
    over: false,
    stats: newStats(),
    bag: [],
    pick: null,
    foe: [],
  };
}
const boardUnits = () => G.board.map((u, i) => u && { u, i }).filter(Boolean);
const boardDefs = () => boardUnits().map(x => UD[x.u.id]);
const boardCount = () => G.board.filter(Boolean).length;
function counts(defs) {
  const seen = new Set(),
    c = {};
  defs.forEach(d => {
    if (!d.g || seen.has(d.id)) return;
    seen.add(d.id);
    c[d.g] = (c[d.g] || 0) + 1;
    c[d.r] = (c[d.r] || 0) + 1;
  });
  return c;
}
function tierOf(k, n) {
  let t = -1;
  TR[k].th.forEach((x, i) => {
    if (n >= x) t = i;
  });
  return t;
}
function tval(c, k) {
  const t = tierOf(k, c[k] || 0);
  return t < 0 ? 0 : TR[k].v[t];
}
function rollCost(l) {
  let r = Math.random() * 100;
  const o = ODDS[l];
  for (let i = 0; i < 5; i++) {
    r -= o[i];
    if (r < 0) return i + 1;
  }
  return 1;
}
function drawFromPool() {
  const cost = rollCost(G.lvl);
  let list = U.filter(u => u.cost === cost && G.pool[u.id] > 0);
  if (!list.length) list = U.filter(u => G.pool[u.id] > 0);
  const own = new Set([...G.board, ...G.bench].filter(Boolean).map(u => u.id)),
    oc = counts([...own].map(id => UD[id]));
  const wt = u =>
    G.pool[u.id] *
    (1 +
      (own.has(u.id) ? 0.35 : 0) +
      (oc[u.g] ? 0.2 + 0.06 * Math.min(4, oc[u.g]) : 0) +
      (oc[u.r] ? 0.08 + 0.03 * Math.min(4, oc[u.r]) : 0));
  let tot = list.reduce((s, u) => s + wt(u), 0),
    r = Math.random() * tot;
  for (const u of list) {
    r -= wt(u);
    if (r < 0) return u.id;
  }
  return list[0].id;
}
function rollShop() {
  G.shop = [0, 1, 2, 3, 4].map(drawFromPool);
}
function sellValue(u) {
  const c = UD[u.id].cost,
    n = 3 ** (u.star - 1);
  return u.star > 1 && c > 1 ? c * n - 1 : c * n;
}
function log(vi, en) {
  G.log.unshift(en ? { vi, en } : vi);
  G.log = G.log.slice(0, 7);
}
let toastT;
function toast(m) {
  const t = $('#toast');
  t.textContent = m;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 1600);
}

function tryCombine(tmp) {
  let any = false;
  for (let pass = 0; pass < 4; pass++) {
    let done = false;
    for (const star of [1, 2]) {
      const locs = [];
      if (!C)
        G.board.forEach((u, i) => {
          if (u && u.star === star) locs.push({ a: 'board', i, u });
        });
      G.bench.forEach((u, i) => {
        if (u && u.star === star) locs.push({ a: 'bench', i, u });
      });
      if (tmp && tmp.u && tmp.u.star === star) locs.push({ a: 'tmp', u: tmp.u });
      const by = {};
      locs.forEach(l => (by[l.u.id] = by[l.u.id] || []).push(l));
      const locs1 = [];
      if (star === 2) {
        if (!C)
          G.board.forEach((u, i) => {
            if (u && u.star === 1) locs1.push({ a: 'board', i, u });
          });
        G.bench.forEach((u, i) => {
          if (u && u.star === 1) locs1.push({ a: 'bench', i, u });
        });
        if (tmp && tmp.u && tmp.u.star === 1) locs1.push({ a: 'tmp', u: tmp.u });
      }
      for (const id in by) {
        let three = null;
        if (star === 1 && by[id].length >= 3) three = by[id].slice(0, 3);
        if (star === 2 && by[id].length >= 2) {
          const one = locs1.find(l => l.u.id === id);
          if (by[id].length >= 3) three = by[id].slice(0, 3);
          else if (one) three = [...by[id].slice(0, 2), one];
        }
        if (three) {
          const ks = three.filter(l => l.u.star === star),
            keep = ks.find(l => l.a === 'board') || ks.find(l => l.a === 'bench') || ks[0];
          const its = [];
          three.forEach(l => its.push(...(l.u.items || [])));
          three.forEach(l => {
            if (l === keep) return;
            if (l.a === 'tmp') tmp.u = null;
            else G[l.a][l.i] = null;
          });
          if (keep.a === 'tmp') {
            const fi = benchSlotFor(keep.u.id);
            G.bench[fi] = keep.u;
            tmp.u = null;
          }
          keep.u.star = star + 1;
          keep.u.items = its.slice(0, 3);
          if (its.length > 3) G.bag.push(...its.slice(3));
          if (star + 1 === 3 && G.stats) G.stats.star3 = 1;
          any = true;
          done = true;
          sfx('combine');
          toast(L(`Thăng chức: ${UD[id].n} lên ${RANK[star + 1]}!`, `Promoted: ${UD[id].n} is now ${RANK[star + 1]}!`));
          log(
            `${UD[id].n} thăng ${RANK[star + 1]} (${star + 1}★)`,
            `${UD[id].n} promoted to ${RANK[star + 1]} (${star + 1}★)`,
          );
          break;
        }
      }
      if (done) break;
    }
    if (!done) break;
  }
  return any;
}
/* Ghế cho tướng vừa mua (có thể dời tướng khác trên ghế chờ). Trả về -1 khi ghế đầy.
   - Ghế chờ đã có tướng cùng id: đặt ngay cạnh nó, đẩy các tướng khác tên giữa nó và ghế trống
     gần nhất lùi một ô về phía ghế trống đó (hoà thì ưu tiên đặt bên phải).
   - Tướng đã có (chỉ trên sàn): lấp ghế trống từ trái sang.
   - Tướng mới hoàn toàn: lấp ghế trống từ phải sang. */
function benchSlotFor(id) {
  const empty = [],
    same = [];
  G.bench.forEach((u, i) => (u ? u.id === id && same.push(i) : empty.push(i)));
  if (!empty.length) return -1;
  if (!same.length) {
    const owned = G.board.some(u => u && u.id === id);
    return owned ? empty[0] : empty[empty.length - 1];
  }
  let s = -1,
    e = -1,
    best = Infinity;
  for (const ei of empty)
    for (const si of same) {
      const d = Math.abs(si - ei) + (ei < si ? 0.1 : 0);
      if (d < best) [best, s, e] = [d, si, ei];
    }
  const dir = e > s ? 1 : -1,
    slot = s + dir;
  // dời các tướng ở (slot .. e) một ô về phía ghế trống e
  for (let j = e; j !== slot; j -= dir) {
    G.bench[j] = G.bench[j - dir];
    if (sel && sel.a === 'bench' && sel.i === j - dir) sel = { a: 'bench', i: j };
  }
  G.bench[slot] = null;
  return slot;
}
function buy(i) {
  if (G.over) return;
  const id = G.shop[i];
  if (!id) return;
  const d = UD[id];
  if (G.gold < d.cost) {
    sfx('click');
    return toast(L('Không đủ ngân sách', 'Not enough budget'));
  }
  if (G.pool[id] <= 0) return toast(L('Hết hồ sơ ứng viên này', 'No more candidates of this kind'));
  const u = { uid: G.uid++, id, star: 1 },
    fi = benchSlotFor(id);
  if (fi < 0) {
    const pool = [...G.bench, ...(C ? [] : G.board)].filter(x => x && x.id === id),
      have = Math.max(pool.filter(x => x.star === 1).length, pool.filter(x => x.star === 2).length);
    if (have < 2) return toast(L('Ghế chờ đã đầy', 'The bench is full'));
    const tmp = { u };
    G.gold -= d.cost;
    G.pool[id]--;
    G.shop[i] = null;
    sfx('buy');
    tryCombine(tmp);
  } else {
    G.bench[fi] = u;
    G.gold -= d.cost;
    G.pool[id]--;
    G.shop[i] = null;
    sfx('buy');
    tryCombine();
  }
  hideTip();
  renderUI();
}
function sell(loc) {
  const u = G[loc.a][loc.i];
  if (!u) return;
  if (loc.a === 'board' && C) return;
  const v = sellValue(u);
  G.gold += v;
  G.pool[u.id] += 3 ** (u.star - 1);
  G[loc.a][loc.i] = null;
  if (u.items && u.items.length) G.bag.push(...u.items);
  sfx('sell');
  toast(L(`Cho ${UD[u.id].n} nghỉ việc: +${v} vàng`, `Let ${UD[u.id].n} go: +${v} gold`));
  sel = null;
  renderUI();
}
function roll() {
  if (G.over || G.gold < 2) return;
  G.gold -= 2;
  sfx('roll');
  rollShop();
  hideTip();
  renderUI();
}
function addXP(n) {
  if (G.lvl >= 9) return;
  G.xp += n;
  while (G.lvl < 9 && G.xp >= XPN[G.lvl]) {
    G.xp -= XPN[G.lvl];
    G.lvl++;
    sfx('level');
    toast(L(`Mở rộng văn phòng: ${G.lvl} ghế trên sàn`, `Office expanded: ${G.lvl} seats on the floor`));
  }
  if (G.lvl >= 9) G.xp = 0;
}
function buyXP() {
  if (G.over || G.gold < 4 || G.lvl >= 9) return;
  G.gold -= 4;
  sfx('click');
  addXP(4);
  renderUI();
}

function newGame() {
  G = fresh();
  C = null;
  LAST = null;
  sel = null;
  selItem = null;
  AU.mode = 'prep';
  rollShop();
  pickOpp();
  G.bench[0] = { uid: G.uid++, id: 'thoho', star: 1 };
  G.pool.thoho--;
  log('Công ty mới thành lập. Tuyển người và bấm Vào ca!', 'New company founded. Hire staff and press Clock in!');
  renderUI();
  renderStats();
}
