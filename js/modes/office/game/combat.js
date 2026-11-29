'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- combat loop: casting, damage, targeting, round flow ---------- */
const spotSrc = src => C && C.spot && src && (src === C.spot.f || (C.spot.pair && C.spot.pair.includes(src)));
function spotAdd(u) {
  if (C && C.spot && u) C.spot.set.add(u);
}
function spotDur(f) {
  return f.star === 3 || f.d.cost >= 4 ? 1.7 : f.star === 2 ? 1.3 : 1.0;
}
function telegraph(f) {
  const t = f.target && f.target.alive ? f.target : pickTarget(f),
    tel = [],
    first = f.sfx.find(e => e.t !== 'blink') || {},
    E = ENEMY(f),
    A = ALLY(f),
    c = gcol(f.d);
  const blink = f.sfx.some(e => e.t === 'blink');
  f.sfx.forEach(e => {
    if (blink && ['nuke', 'exec'].includes(e.t)) {
      const v = E.reduce((p, q) => (q.hp < p.hp ? q : p), E[0]);
      if (v) tel.push({ k: 'ret', u: v, c: '#ff3b30' });
      return;
    }
    if (['nuke', 'exec', 'drain'].includes(e.t) && t) tel.push({ k: 'ret', u: t, c: '#ff3b30' });
    if (e.t === 'aoe' && t) tel.push({ k: 'area', x: t.px, y: t.py, r: (e.r + 0.5) * CELL, c: '#ff3b30' });
    if (e.t === 'aoeSelf') tel.push({ k: 'area', x: f.px, y: f.py, r: (e.r + 0.5) * CELL, c: '#ff3b30' });
    if (e.t === 'all' || e.t === 'multi') E.forEach(u => tel.push({ k: 'ret', u, c: '#ff7a1a', sm: 1 }));
    if (e.t === 'heal') {
      const a = A.reduce((p, q) => (q.hp / q.maxHp < p.hp / p.maxHp ? q : p), A[0]);
      if (a) tel.push({ k: 'ally', u: a, c: '#46d17a' });
    }
    if (['healAll', 'shieldAll', 'teamAS', 'teamDmg'].includes(e.t))
      A.forEach(u =>
        tel.push({ k: 'ally', u, c: e.t.startsWith('heal') ? '#46d17a' : e.t === 'shieldAll' ? '#a8d4ff' : '#ffb020' }),
      );
  });
  tel.forEach(x => x.u && C.spot.set.add(x.u));
  return tel;
}
function beginCast(f) {
  C.spot = { f, set: new Set([f]), start: C.rt, end: null, dur: spotDur(f), hard: f.star === 3 || f.d.cost >= 4 };
  C.spot.tel = telegraph(f);
  f.mana = 0;
  const ct = Math.max(0.45, (f.skill.ct || 0.5) * (f.ctM || 1));
  f.casting = { t: 0, ct };
  VS = [0, 0.55, 0.8, 1][f.star];
  if (f.star === 3 || f.d.cost >= 4) cutIn(f);
  fx({ k: 'charge', f, c: gcol(f.d), d: ct });
  fx({ k: 'castname', f, s: f.skill.n, c: gcol(f.d), d: ct + 0.35 });
  if (f.star === 3) {
    fx({ k: 'ring', x: f.px, y: f.py, r: 56, c: '#ffd21f', d: ct });
  }
  VS = 1;
  if (AU.ctx) tone(260, ct, { to: 900, type: 'triangle', v: 0.07 });
}
function interrupt(f) {
  if (!f.casting) return;
  f.casting = null;
  if (C.spot && C.spot.f === f) C.spot = null;
  f.mana = Math.round(f.maxMana * 0.5);
  ftext(f.px, f.py - 58, L('Bị ngắt!', 'Interrupted!'), '#ff8a8a', true);
  sfx('dodge');
}
function cast(f) {
  const sk = f.skill,
    m = dmgNow(f);
  VS = [0, 0.55, 0.8, 1][f.star];
  sfx('cast');
  fx({ k: 'ring', x: f.px, y: f.py, r: 44, c: gcol(f.d), d: 0.5 });
  burst(f.px, f.py - 24, gcol(f.d), 12, 160, { g: 0, sz: 3, d: 0.4 });
  f.sfx
    .filter(e => e.t === 'blink')
    .forEach(() => {
      const es = ENEMY(f);
      if (!es.length) return;
      const v = es.reduce((p, q) => (q.hp < p.hp ? q : p));
      let best = null;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const x = v.x + dx,
            y = v.y + dy;
          if (x < 0 || x > 6 || y < 0 || y > 7 || C.occ[y * 7 + x]) continue;
          const k = dx * dx + dy * dy + (f.side === 0 ? (dy < 0 ? 0 : 0.5) : dy > 0 ? 0 : 0.5);
          if (!best || k < best.k) best = { x, y, k };
        }
      if (best) {
        C.occ[f.y * 7 + f.x] = null;
        burst(f.px, f.py - 10, '#bbb', 10, 70, { g: -20, sz: 5, d: 0.6 });
        fx({ k: 'dash', x1: f.px, y1: f.py, x2: cx(best.x), y2: cy(best.y), c: gcol(f.d), d: 0.4, ghost: f.d });
        f.x = best.x;
        f.y = best.y;
        f.px = cx(best.x);
        f.py = cy(best.y);
        f.mv = null;
        C.occ[f.y * 7 + f.x] = f;
        sfx('blink');
      }
      f.target = v;
    });
  const t0 = f.target && f.target.alive ? f.target : pickTarget(f);
  if (!t0 && sk.fx.some(e => ['nuke', 'aoe', 'drain', 'exec'].includes(e.t))) {
    VS = 1;
    return;
  }
  const delay = VIS[f.d.id] ? VIS[f.d.id](f, t0) || 0 : 0;
  later(delay, () => applySkill(f, f.sfx, m, t0));
  VS = 1;
  if (C.spot && C.spot.f === f) {
    C.spot.tel = null;
    if (t0) C.spot.set.add(t0);
    C.spot.end = Math.min(C.spot.start + C.spot.dur + 1.1, Math.max(C.spot.start + C.spot.dur, C.rt + delay + 0.55));
  }
}
function applySkill(f, fxl, m, t0) {
  const t = t0 && t0.alive ? t0 : f.target && f.target.alive ? f.target : pickTarget(f),
    c = gcol(f.d);
  for (const e of fxl) {
    if (e.t === 'shield') {
      giveShield(f, f, e.v);
      fx({ k: 'bubble', f, c: '#a8d4ff', d: 0.7 });
      sfx('shield');
    }
    if (e.t === 'taunt') {
      f.taunt = e.v;
      fx({ k: 'shout', x: f.px, y: f.py - 20, c: '#ff3b30', d: 0.6 });
      ftext(f.px, f.py - 60, L('Lại đây!', 'Over here!'), '#ff8a8a', true);
      sfx('taunt');
    }
    if (e.t === 'nuke' && t) {
      damage(f, t, e.v * m, '#ffd84d');
      stunT(t, e.s);
      fx({ k: 'ring', x: t.px, y: t.py - 20, r: 30, c, d: 0.35 });
      residue(t.px, t.py, 24, c, e.s);
      if (!VIS[f.d.id]) sfx('nuke');
      if (e.s) sfx('stun');
    }
    if ((e.t === 'aoe' || e.t === 'aoeSelf') && (t || e.t === 'aoeSelf')) {
      const c0 = e.t === 'aoe' ? t : f;
      ENEMY(f)
        .filter(x => cheb(x, c0) <= e.r)
        .forEach(x => {
          damage(f, x, e.v * m, '#ffd84d');
          stunT(x, e.s);
        });
      residue(c0.px, c0.py, Math.min(110, (e.r + 0.6) * CELL * 0.62), c, e.s);
      if (e.s) sfx('stun');
    }
    if (e.t === 'all') {
      ENEMY(f).forEach(x => {
        icon(x.px, x.py - 30, '🔨', 30, 0.7);
        damage(f, x, e.v * m, '#ffd84d');
        stunT(x, e.s);
        residue(x.px, x.py, 20, c, e.s);
      });
    }
    if (e.t === 'shieldAll') {
      sfx('shield');
      ALLY(f).forEach(a => {
        giveShield(f, a, e.v);
        fx({ k: 'bubble', f: a, c: '#a8d4ff', d: 0.7 });
      });
    }
    if (e.t === 'heal') {
      const a = ALLY(f).reduce((p, q) => (q.hp / q.maxHp < p.hp / p.maxHp ? q : p));
      heal(a, e.v, f);
      plusUp(a, '#46d17a', '+');
      sfx('heal');
    }
    if (e.t === 'healAll') {
      sfx('heal');
      ALLY(f).forEach(a => {
        heal(a, e.v, f);
        plusUp(a, '#46d17a', '+', 4);
      });
    }
    if (e.t === 'healSelf') {
      heal(f, e.v, f);
      plusUp(f, '#46d17a', '+');
    }
    if (e.t === 'rage') {
      f.buffs.push({ as: e.v, t: e.d });
      plusUp(f, '#ffb020', '▲');
      sfx('buff');
    }
    if (e.t === 'teamAS' || e.t === 'teamDmg') {
      sfx('buff');
      ALLY(f).forEach(a => {
        a.buffs.push(e.t === 'teamAS' ? { as: e.v, t: e.d } : { dmg: e.v, t: e.d });
        plusUp(a, e.t === 'teamAS' ? '#ffb020' : '#ff5a5f', '▲', 3);
      });
    }
    if (e.t === 'drain' && t) {
      const d = damage(f, t, e.v * m, '#ffd84d');
      heal(f, d, f);
      residue(t.px, t.py, 18, c);
    }
    if (e.t === 'exec' && t) {
      damage(f, t, (e.v + e.p * (t.maxHp - t.hp)) * m, '#ff5a5f');
      residue(t.px, t.py, 26, '#ff3b30');
    }
    if (e.t === 'selfDmg') {
      f.hp = Math.max(1, f.hp - f.maxHp * e.p);
      burst(f.px, f.py - 20, '#777', 10, 60, { g: -40, sz: 6, d: 0.8 });
      ftext(f.px, f.py - 40, 'Bug!', '#bbb');
    }
    if (e.t === 'multi') {
      const es = ENEMY(f).sort(() => Math.random() - 0.5);
      for (let i = 0; i < e.n && es.length; i++) {
        const tg = es[i % es.length],
          dl = i * 0.09;
        if (e.mode === 'bolt') {
          later(dl, () => {
            if (!tg.alive) return;
            fx({
              k: 'bolt',
              x1: tg.px + (Math.random() * 40 - 20),
              y1: -10,
              x2: tg.px,
              y2: tg.py - 20,
              c: '#b8a4ff',
              d: 0.35,
            });
            burst(tg.px, tg.py - 20, '#d6ccff', 10, 180, { sz: 3, d: 0.4 });
            damage(f, tg, e.v * m, '#ffd84d');
            residue(tg.px, tg.py, 16, '#b8a4ff');
            sfx('zap');
          });
        } else if (e.mode === 'sky') {
          fall(tg.px, tg.py - 20, e.g, 30, 0.45, dl);
          later(dl + 0.4, () => {
            if (!tg.alive) return;
            burst(tg.px, tg.py - 20, c, 8, 140, { sz: 3, d: 0.4 });
            damage(f, tg, e.v * m, '#ffd84d');
            residue(tg.px, tg.py, 16, c);
            sfx('slash');
          });
        } else
          C.proj.push({
            x: f.px,
            y: f.py - 24,
            t: tg,
            src: f,
            dmg: e.v * m,
            spd: 560,
            c,
            glyph: e.g || f.d.prop,
            gs: 24,
            delay: dl,
          });
      }
      if (!e.mode) sfx('nuke');
    }
    if (e.t === 'gold' && f.side === 0) {
      C.gold += e.v;
      G.gold += e.v;
      ftext(f.px, f.py - 46, L(`+${e.v} vàng`, `+${e.v} gold`), '#ffd21f', true);
      burst(f.px, f.py - 30, '#ffd21f', 8 + e.v * 4, 160, { up: 180, g: 500, sz: 5, d: 0.9, glyph: 'coin' });
      sfx('gold');
      renderUI();
    }
  }
}
function heal(f, v, src) {
  if (!f.alive || v <= 0) return 0;
  if (spotSrc(src)) spotAdd(f);
  const a = Math.min(f.maxHp - f.hp, v);
  f.hp += a;
  if (src) src.hd += a;
  if (a >= 20 && SET.dmg) ftext(f.px, f.py - 34, '+' + Math.round(a), '#46d17a');
  return a;
}
function giveShield(src, f, v) {
  if (!f.alive) return;
  if (spotSrc(src)) spotAdd(f);
  f.shield += v;
  src.hd += v;
}
function damage(src, t, raw, col) {
  if (!t || !t.alive) return 0;
  let d = Math.round((raw * 100) / (100 + Math.max(0, t.ar)));
  const eff = Math.min(d, t.hp + t.shield);
  src.dd += eff;
  t.dt += eff;
  const s = Math.min(t.shield, d);
  t.shield -= s;
  t.hp -= d - s;
  t.flash = 0.12;
  if (t.skill && !t.casting && t.alive) t.mana = Math.min(t.maxMana, t.mana + Math.min(12, 3 + (d / t.maxHp) * 40));
  const sp = spotSrc(src);
  if (sp) {
    spotAdd(t);
    t.flash = 0.25;
    if (SET.dmg) ftext(t.px, t.py - 36, '-' + d, col || '#ffd84d', false, true);
  } else if (SET.dmg) ftext(t.px, t.py - 30, d, col || '#fff');
  if (t.hp <= 0) {
    if (src && src.side === 0 && t.side === 1 && G.stats) G.stats.kills++;
    t.alive = false;
    t.hp = 0;
    C.occ[t.y * 7 + t.x] = null;
    fx({ k: 'ring', x: t.px, y: t.py, r: 32, c: '#ffffff', d: 0.4 });
    burst(t.px, t.py - 10, '#cfcfcf', 10, 90, { g: -30, sz: 6, d: 0.7 });
    ftext(t.px, t.py - 48, L('Nghỉ!', 'Quit!'), '#ffd84d');
    sfx('death');
  }
  return d;
}
function hitBasic(src, t) {
  if (!t.alive || !src.alive) return;
  if (Math.random() < t.dodge) {
    ftext(t.px, t.py - 30, L('Né!', 'Dodge!'), '#9fc3ec');
    sfx('dodge');
    return;
  }
  const cr = Math.random() < src.crit;
  hitVfx(src, t, cr);
  const d = damage(src, t, src.atk * dmgNow(src) * (cr ? 2 : 1), cr ? '#ff5a5f' : src.side ? '#ffd2d2' : '#ffffff');
  if (src.ls && d) heal(src, d * src.ls, src);
}
function pickTarget(f) {
  const foes = C.f.filter(e => e.alive && e.side !== f.side);
  if (!foes.length) return null;
  const tz = foes.filter(e => e.taunt > 0 && cheb(e, f) <= 3);
  const pool = tz.length ? tz : foes;
  return pool.reduce((a, b) => (d2(a, f) + Math.random() * 0.3 < d2(b, f) ? a : b));
}
function stunT(t, s) {
  if (s && t.alive) {
    t.stun = Math.max(t.stun, s);
    ftext(t.px, t.py - 46, L('Choáng', 'Stun'), '#ffd84d');
  }
}
function step(f, t, dt) {
  let best = null;
  const cur = d2(f, t);
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const x = f.x + dx,
        y = f.y + dy;
      if (x < 0 || x > 6 || y < 0 || y > 7 || C.occ[y * 7 + x]) continue;
      const k = (x - t.x) ** 2 + (y - t.y) ** 2 + Math.random() * 0.2;
      if (!best || k < best.k) best = { x, y, k, dg: dx && dy };
    }
  if (best && (best.k < cur || (f.stuck > 0.5 && best.k <= cur + 2.5))) {
    C.occ[f.y * 7 + f.x] = null;
    f.mv = { fx: f.px, fy: f.py, t: 0, d: best.dg ? 0.42 : 0.34 };
    f.x = best.x;
    f.y = best.y;
    C.occ[f.y * 7 + f.x] = f;
    f.stuck = 0;
  } else {
    f.stuck += dt;
    if (f.stuck > 1.2) {
      f.ret = 0;
      f.stuck = 0.6;
    }
  }
}
function update(rdt) {
  C.rt = (C.rt || 0) + rdt;
  if (C.spot) {
    const sp = C.spot;
    if (
      (!sp.f.alive && !sp.combo) ||
      (sp.end != null && C.rt >= sp.end) ||
      (sp.end == null && !sp.f.casting && C.rt - sp.start > 3)
    )
      C.spot = null;
  }
  const SP = C.spot,
    dt = SP ? rdt * 0.08 : rdt,
    fast = f => SP && (f === SP.f || (SP.pair && SP.pair.includes(f)));
  C.t += dt;
  C.ht += dt;
  if (!SP) comboTick(dt);
  const due = [];
  C.tm = C.tm.filter(x => {
    x.t -= rdt;
    if (x.t <= 0) {
      due.push(x);
      return false;
    }
    return true;
  });
  due.forEach(x => {
    VS = x.vs;
    x.fn();
  });
  VS = 1;
  if (!C.spot && C.queue && C.queue.length) {
    while (C.queue.length) {
      const g = C.queue.shift();
      if (g.alive && g.stun <= 0 && !g.casting && g.mana >= g.maxMana && !g.mv) {
        const t = g.target && g.target.alive ? g.target : pickTarget(g);
        if (t) {
          g.target = t;
          beginCast(g);
          break;
        }
      }
    }
  }
  if (C.ht >= 2) {
    C.ht -= 2;
    [0, 1].forEach(s => {
      if (C.heal[s])
        C.f
          .filter(f => f.alive && f.side === s)
          .forEach(f => {
            const a = heal(f, f.maxHp * C.heal[s]);
            if (a > 5)
              fx({ k: 'part', x: f.px, y: f.py - 10, vx: 0, vy: -50, g: 0, c: '#12a5a5', sz: 12, d: 0.6, glyph: '+' });
          });
    });
  }
  for (const f of C.f) {
    if (!f.alive) continue;
    const fdt = fast(f) ? rdt : dt;
    f.flash = Math.max(0, f.flash - rdt);
    f.lunge = Math.max(0, f.lunge - fdt * 5);
    f.buffs = f.buffs.filter(b => (b.t -= fdt) > 0);
    if (f.taunt > 0) f.taunt -= fdt;
    if (f.mv) {
      f.mv.t += fdt / f.mv.d;
      const k = Math.min(1, f.mv.t);
      f.px = f.mv.fx + (cx(f.x) - f.mv.fx) * k;
      f.py = f.mv.fy + (cy(f.y) - f.mv.fy) * k;
      if (k >= 1) f.mv = null;
      continue;
    }
    if (f.stun > 0) {
      if (f.casting) interrupt(f);
      f.stun -= fdt;
      continue;
    }
    if (f.casting) {
      f.casting.t += fdt;
      if (f.casting.t >= f.casting.ct) {
        f.casting = null;
        cast(f);
      }
      continue;
    }
    f.ret -= fdt;
    if (!f.target || !f.target.alive || f.ret <= 0) {
      f.target = pickTarget(f);
      f.ret = 0.9;
    }
    const t = f.target;
    if (!t) continue;
    if (cheb(f, t) <= f.rg) {
      if (f.skill && f.mana >= f.maxMana) {
        C.queue = C.queue || [];
        if (!C.spot && !C.queue.length) {
          beginCast(f);
          continue;
        }
        if (!C.queue.includes(f)) C.queue.push(f);
      }
      f.cd -= fdt;
      if (f.cd <= 0) {
        f.cd = 1 / asNow(f);
        if (f.skill) f.mana = Math.min(f.maxMana, f.mana + 10);
        if (f.rg > 1) {
          C.proj.push({
            x: f.px,
            y: f.py - 24,
            t,
            src: f,
            dmg: null,
            spd: 480,
            c: gcol(f.d),
            glyph: f.d.prop,
            gs: 15,
            delay: 0,
          });
          sfx('shoot');
        } else {
          f.lunge = 1;
          f.ldx = t.px - f.px;
          f.ldy = t.py - f.py;
          hitBasic(f, t);
        }
      }
    } else step(f, t, fdt);
  }
  C.proj = C.proj.filter(p => {
    const pdt = p.dmg != null || fast(p.src) ? rdt : dt;
    if (p.delay > 0) {
      p.delay -= pdt;
      return true;
    }
    if (!p.t.alive) return false;
    const dx = p.t.px - p.x,
      dy = p.t.py - 24 - p.y,
      dd = Math.hypot(dx, dy);
    if (dd < p.spd * pdt) {
      if (p.dmg == null) hitBasic(p.src, p.t);
      else {
        damage(p.src, p.t, p.dmg, '#ffd84d');
        burst(p.t.px, p.t.py - 24, p.c, 8, 140, { d: 0.35, g: 0 });
      }
      return false;
    }
    p.ox = p.x;
    p.oy = p.y;
    p.x += (dx / dd) * p.spd * pdt;
    p.y += (dy / dd) * p.spd * pdt;
    p.rot = (p.rot || 0) + pdt * 12;
    return true;
  });
  const a0 = C.f.some(f => f.alive && f.side === 0),
    a1 = C.f.some(f => f.alive && f.side === 1);
  if (!C.dl && C.t >= 45 && a0 && a1) deadline();
  if (!a0 || !a1 || C.t > 60) endCombat();
}
function deadline() {
  C.dl = 1;
  C.f.forEach(f => {
    if (!f.alive) return;
    f.hp = Math.max(1, Math.round(f.hp * 0.5));
    f.shield = Math.round(f.shield * 0.5);
    f.dmgM += 0.5;
    f.flash = 0.4;
    burst(f.px, f.py - 20, '#ff3b30', 8, 120, { d: 0.5, sz: 3 });
  });
  fx({ k: 'siren', d: 2.2 });
  fx({ k: 'flash', c: 'rgba(255,40,40,.45)', d: 0.5 });
  C.shake = Math.max(C.shake, 12);
  stamp(
    L('DEADLINE!', 'DEADLINE!'),
    L('Máu còn lại −50% · Sát thương +50%', 'Remaining HP −50% · Damage +50%'),
    '#d7262e',
  );
  setTimeout(() => $('#stamp').classList.remove('on'), 1800);
  sfx('siren');
  sfx('gong');
}
function stamp(txt, sub, col) {
  const s = $('#stamp');
  s.innerHTML = '';
  s.append(txt);
  if (sub) {
    const m = document.createElement('small');
    m.textContent = sub;
    s.append(m);
  }
  s.style.color = col;
  s.classList.remove('on');
  void s.offsetWidth;
  s.classList.add('on');
}
function endCombat() {
  if (C.over) return;
  C.over = true;
  AU.mode = 'prep';
  const pa = C.f.filter(f => f.alive && f.side === 0),
    ea = C.f.filter(f => f.alive && f.side === 1),
    win = !ea.length && pa.length > 0,
    pve = G.round <= 3 || G.opp < 0,
    base = 2 + Math.floor((G.round - 4) / 3);
  if (win) {
    G.streak = G.streak > 0 ? G.streak + 1 : 1;
    G.stats.maxStreak = Math.max(G.stats.maxStreak || 0, G.streak);
    G.lastWin = true;
    G.stats.roundWins++;
    sfx('win');
    if (pve) {
      const loot = [2, 3, 4][Math.min(2, G.round - 1)];
      G.gold += loot;
      stamp(L('Đạt KPI', 'KPI met'), L(`Hợp đồng xong: +${loot} vàng`, `Contract done: +${loot} gold`), '#1f4fd1');
      log(
        `Vòng ${G.round}: xử lý ${VIS0.waves[G.round - 1]}, +${loot} vàng`,
        `Round ${G.round}: handled ${EN.waves[G.round - 1]}, +${loot} gold`,
      );
    } else {
      const o = G.bots[G.opp],
        dm = base + pa.reduce((s, f) => s + f.star, 0);
      o.hp -= dm;
      stamp(L('Đạt KPI', 'KPI met'), L(`${bn(o)} −${dm} uy tín`, `${bn(o)} −${dm} reputation`), '#1f4fd1');
      log(`Vòng ${G.round}: thắng ${o.name} (−${dm})`, `Round ${G.round}: beat ${EN.bots[o.name] || o.name} (−${dm})`);
    }
  } else {
    G.streak = G.streak < 0 ? G.streak - 1 : -1;
    G.lastWin = false;
    sfx('lose');
    const dm = pve ? 1 + ea.length : Math.max(2, Math.round((base + ea.reduce((s, f) => s + f.star, 0)) * 0.75));
    G.hp -= dm;
    stamp(L('Trượt KPI', 'KPI missed'), L(`−${dm} uy tín`, `−${dm} reputation`), '#d7262e');
    log(
      `Vòng ${G.round}: thua ${pve ? VIS0.waves[G.round - 1] : G.bots[G.opp].name} (−${dm})`,
      `Round ${G.round}: lost to ${pve ? EN.waves[G.round - 1] : EN.bots[G.bots[G.opp].name] || G.bots[G.opp].name} (−${dm})`,
    );
  }
  if (!pve) simBots();
  OP.react(win); // Bearbrick người chơi cạnh bàn: nhảy mừng / lắc đầu
  renderUI();
  renderStats();
  setTimeout(nextRound, 2000 / speed);
}
function simBots() {
  const others = G.bots.filter((b, i) => b.alive && i !== G.opp).sort(() => Math.random() - 0.5);
  for (let i = 0; i + 1 < others.length; i += 2) {
    const a = others[i],
      b = others[i + 1];
    const aw = Math.random() * (a.pw + a.hard * 0.15) > Math.random() * (b.pw + b.hard * 0.15);
    const l = aw ? b : a;
    l.hp -=
      4 + Math.floor(G.round / 3) + Math.floor(Math.random() * 5) + (G.round > 10 ? Math.floor(Math.random() * 5) : 0);
  }
  G.bots.forEach(b => {
    b.pw = clamp(b.pw + (Math.random() - 0.5) * 0.1, 0.7, 1.4);
  });
}
function pickOpp() {
  if (G.round <= 3) G.opp = -1;
  else {
    let al = G.bots.map((b, i) => (b.alive ? i : -1)).filter(i => i >= 0);
    const f = al.filter(i => i !== G.lastOpp);
    if (f.length) al = f;
    G.opp = rnd(al);
    G.lastOpp = G.opp;
  }
  G.foe = genEnemy().map(o => ({ id: o.d.id, star: o.star, x: o.x, y: o.y, items: o.items || [] }));
}
function nextRound() {
  C = null;
  $('#stamp').classList.remove('on');
  G.bots.forEach(b => {
    if (b.alive && b.hp <= 0) {
      b.alive = false;
      b.hp = 0;
      log(`${b.name} đã phá sản`, `${EN.bots[b.name] || b.name} went bankrupt`);
    }
  });
  if (G.hp <= 0) {
    G.hp = 0;
    return gameOver(false);
  }
  if (!G.bots.some(b => b.alive)) return gameOver(true);
  const kd = tval(counts(boardDefs()), 'kd');
  const it = Math.min(5, Math.floor(G.gold / 10)),
    s = Math.abs(G.streak),
    sb = s >= 6 ? 3 : s >= 4 ? 2 : s >= 2 ? 1 : 0,
    w = G.lastWin ? 1 : 0;
  G.gold += 5 + it + sb + w + kd;
  G.round++;
  addXP(2);
  if (!G.locked) rollShop();
  tryCombine();
  pickOpp();
  toast(
    L(
      `Lương +5${it ? `, lãi +${it}` : ''}${sb ? `, chuỗi +${sb}` : ''}${w ? ', thắng +1' : ''}${kd ? `, Kinh Doanh +${kd}` : ''}`,
      `Salary +5${it ? `, interest +${it}` : ''}${sb ? `, streak +${sb}` : ''}${w ? ', win +1' : ''}${kd ? `, Business +${kd}` : ''}`,
    ),
  );
  renderUI();
  saveGame();
  if (ITEM_ROUNDS.includes(G.round)) setTimeout(() => offerItems(), 400);
}
/* hết ván: chữ VICTORY / LOSE bay lên như các chế độ khác của game Bearbrick (flow.js), rồi mới hiện bảng kết quả */
function gameOver(win) {
  const place = win ? 1 : curPlace(),
    title = win ? L('Tập đoàn số 1!', 'Number one corporation!') : L('Công ty phá sản', 'Your company went bankrupt');
  OP.react(win);
  if (typeof beginResultPresentation !== 'function') {
    sfx(win ? 'win' : 'lose');
    return finishGame(place, title);
  }
  G.over = true;
  beginResultPresentation(win ? 'victory' : 'lose', win ? 3000 : 2000, () => finishGame(place, title));
}
