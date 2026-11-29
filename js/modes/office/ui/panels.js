'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- UI ---------- */
// Bearbrick: nút Lọc CV nằm trong lưới thẻ (#cards); giữ tham chiếu vì innerHTML của #cards vẽ lại mỗi lần
const ROLLBTN = $('#rollBtn');
const badge = k => `<span class="tag">${shp(k)}${TR[k].n}</span>`;
function preview(id) {
  const d = UD[id],
    defs = boardDefs(),
    on = defs.some(x => x.id === id),
    cur = counts(defs),
    nx = on ? cur : counts([...defs, d]);
  return {
    on,
    rows: [d.g, d.r].map(k => {
      const a = cur[k] || 0,
        b = nx[k] || 0,
        t0 = tierOf(k, a),
        t1 = tierOf(k, b),
        T = TR[k],
        nxt = T.th.find(x => x > b);
      let msg = '',
        up = false;
      if (t1 > t0) {
        msg = (t0 < 0 ? L('Kích hoạt: ', 'Activates: ') : L('Lên mốc: ', 'Tier up: ')) + T.f(T.v[t1]);
        up = true;
      } else if (nxt)
        msg =
          L(
            `Cần ${nxt} để ${t1 < 0 ? 'kích hoạt' : 'lên mốc'}: `,
            `Need ${nxt} to ${t1 < 0 ? 'activate' : 'tier up'}: `,
          ) + T.f(T.v[T.th.indexOf(nxt)]);
      else msg = L('Đã đạt mốc cao nhất', 'Max tier reached');
      return { k, a, b, msg, up };
    }),
  };
}
function ownedInfo(id) {
  const b = [],
    s = [];
  G.board.forEach(u => {
    if (u && u.id === id) b.push(u.star);
  });
  G.bench.forEach(u => {
    if (u && u.id === id) s.push(u.star);
  });
  const c1 = [...b, ...s].filter(x => x === 1).length,
    c2 = [...b, ...s].filter(x => x === 2).length;
  return { b, s, next: c2 >= 2 ? 3 : c1 >= 2 ? (c2 >= 1 ? 3 : 2) : 0 };
}
const starTxt = a =>
  a
    .sort((x, y) => y - x)
    .map(x => '★'.repeat(x))
    .join(' ');
function tipHTML(id) {
  const d = UD[id],
    s = stats(d, 1),
    p = preview(id),
    o = ownedInfo(id),
    own =
      o.b.length || o.s.length
        ? `${L('Đang có', 'You own')}: ${o.b.length ? L('sân ', 'board ') + starTxt(o.b) : ''}${o.b.length && o.s.length ? ' · ' : ''}${o.s.length ? L('ghế ', 'bench ') + starTxt(o.s) : ''}${o.next ? L(` → mua thêm lên ${o.next}★!`, ` → buy one more for ${o.next}★!`) : ''}`
        : '';
  return `<span class="tn">${d.n}</span> · <b>${d.cost} ${L('vàng', 'gold')}</b>
  ${p.on ? `<p class="note">${L('Đã có người này trên sàn, tộc hệ không đổi khi tuyển thêm.', 'Already on the board: traits stay the same if you hire another.')}</p>` : `<p class="note">${L('Nếu đưa lên sàn:', 'If placed on the board:')}</p>`}
  ${p.rows.map(r => `<div class="pv">${shp(r.k)}<b>${TR[r.k].n}</b><span>${r.a} → <u>${r.b}</u></span><em class="${r.up ? 'up' : ''}">${r.msg}</em></div>`).join('')}
  ${own ? `<p class="note own">${own}</p>` : ''}<p class="note">${L('Máu', 'HP')} ${s.hp} · ${L('Công', 'ATK')} ${s.atk} · ${L('Tầm', 'Range')} ${s.rg}</p><p class="note"><b>${d.skill.n}</b> (${d.skill.m} ${L('năng lượng', 'energy')}): ${skillText(d.skill, 1)}</p>`;
}
function showTip(btn) {
  const i = +btn.dataset.i,
    id = G.shop[i];
  if (!id) return;
  hoverD = UD[id];
  const tip = $('#tip');
  tip.innerHTML = tipHTML(id);
  tip.hidden = false;
  $('#prof').classList.add('tipping');
}
function hideTip() {
  $('#tip').hidden = true;
  hoverD = null;
  $('#prof').classList.remove('tipping');
}
function renderStats() {
  const box = $('#stList');
  if (!LAST) {
    box.innerHTML = `<p class="empty-note">${L('Chưa có trận nào. Bấm Vào ca! để xem ai gánh team.', 'No battle yet. Press Clock in! to see who carries the team.')}</p>`;
    return;
  }
  const list = LAST.filter(f => f.side === stS).sort((a, b) => b[stM] - a[stM]),
    mx = Math.max(1, ...list.map(f => f[stM])),
    tot = list.reduce((s, f) => s + f[stM], 0);
  const lab = {
    dd: L('Tổng sát thương gây ra', 'Total damage dealt'),
    dt: L('Tổng sát thương gánh chịu (kể cả khiên)', 'Total damage taken (incl. shields)'),
    hd: L('Tổng máu hồi và khiên tạo ra', 'Total healing and shields given'),
  }[stM];
  box.innerHTML =
    `<p class="stot">${lab}: <b>${Math.round(tot).toLocaleString(LOC())}</b></p>` +
    list
      .map(
        f =>
          `<div class="srow${f.alive ? '' : ' dead'}"><img src="${portrait(f.d)}" alt=""><span>${f.d.n} <small>${'★'.repeat(f.star)}</small></span><b>${Math.round(f[stM]).toLocaleString(LOC())}</b><i class="sb"><i style="width:${(f[stM] / mx) * 100}%;background:${gcol(f.d)}"></i></i></div>`,
      )
      .join('');
}
function renderAdvice() {
  const el = $('#advice');
  if (!el || !G) return;
  const rows = [];
  const bu = boardUnits(),
    own = [...G.board, ...G.bench].filter(Boolean),
    ids = [...new Set(own.map(u => u.id))],
    oc = counts(ids.map(id => UD[id])),
    bc = counts(boardDefs()),
    maxC = G.lvl >= 8 ? 5 : G.lvl >= 6 ? 4 : G.lvl >= 4 ? 3 : 2,
    shop = new Set(G.shop.filter(Boolean));
  const nm = d => (shop.has(d.id) ? `<span class="hot">${d.n}</span>` : d.n);
  const tr = Object.keys(oc)
    .filter(k => TR[k].k === 'g')
    .sort((a, b) => oc[b] - oc[a] || (bc[b] || 0) - (bc[a] || 0));
  if (tr.length) {
    const t = tr[0],
      on = bc[t] || 0,
      nx = TR[t].th.find(x => x > on),
      miss = U.filter(u => u.g === t && !ids.includes(u.id) && u.cost <= maxC)
        .sort((a, b) => shop.has(b.id) - shop.has(a.id) || a.cost - b.cost)
        .slice(0, 3);
    rows.push(
      `<div class="ar"><i>🎯</i><span>${L('Theo ngành', 'Go for')} ${shp(t)}<b>${TR[t].n}</b> (${on}${nx ? `/${nx}` : ''} ${L('trên sân', 'on board')})${miss.length ? ` · ${L('tìm thêm', 'look for')}: ${miss.map(nm).join(', ')}` : ''}</span></div>`,
    );
    const r2 = Object.keys(oc)
      .filter(k => TR[k].k === 'r' && k !== 'sep')
      .sort((a, b) => oc[b] - oc[a])[0];
    if (r2 && oc[r2] >= 2) {
      const on2 = bc[r2] || 0,
        nx2 = TR[r2].th.find(x => x > on2);
      if (nx2 && oc[r2] >= nx2 && on2 < nx2)
        rows.push(
          `<div class="ar"><i>🔗</i><span>${L('Hệ', 'Role')} ${shp(r2)}<b>${TR[r2].n}</b>: ${L(`đang có ${oc[r2]}, đưa đủ ${nx2} lên sân để kích mốc`, `you own ${oc[r2]} — field ${nx2} to hit the tier`)}</span></div>`,
        );
    }
  } else
    rows.push(
      `<div class="ar"><i>🎯</i><span>${L('Mua 2–3 tướng rẻ <b>cùng ngành</b> để mở buff sớm; roll hơi ưu tiên ra ngành bạn đang có.', 'Buy 2–3 cheap units of the <b>same trade</b> for an early bonus; rolls slightly favour trades you own.')}</span></div>`,
    );
  const st = {};
  own.forEach(u => {
    (st[u.id] = st[u.id] || [0, 0, 0, 0])[u.star]++;
  });
  const near = Object.keys(st)
    .map(id => {
      const c = st[id];
      return c[2] >= 2 ? { id, to: 3 } : c[2] === 1 && c[1] >= 2 ? { id, to: 3 } : c[1] === 2 ? { id, to: 2 } : null;
    })
    .filter(Boolean)
    .slice(0, 3);
  if (near.length)
    rows.push(
      `<div class="ar"><i>⭐</i><span>${L('Mua thêm 1 là thăng chức', 'One more copy promotes')}: ${near.map(o => `${nm(UD[o.id])} → ${o.to}★`).join(', ')}</span></div>`,
    );
  if (bu.length) {
    const fs = bu.map(({ u, i }) => mkF(UD[u.id], u.star, 0, i % 7, Math.floor(i / 7), u.items));
    applyTraits(fs);
    let D = 0,
      A = 0;
    fs.forEach(f => {
      D += ((f.hp + f.shield) * (100 + Math.max(0, f.ar))) / 100 / (1 - Math.min(0.6, f.dodge)) / 6;
      A += f.atk * dmgNow(f) * f.as * Math.max(0.2, f.asM) * (1 + f.crit) * 8;
    });
    const dp = Math.round((D / (D + A || 1)) * 100),
      front = fs.filter(f => f.rg <= 1).length;
    let msg =
      dp < 40
        ? `<span class="warn">${L('Thiếu thủ', 'Too fragile')}</span> — ${L('thêm <b>Bảo Kê</b> hoặc ngành Xây Dựng ở hàng đầu', 'add <b>Bodyguards</b> or Construction up front')}`
        : dp > 66
          ? `<span class="warn">${L('Thiếu công', 'Low damage')}</span> — ${L('thêm <b>Cày Cuốc / Remote / Đâm Lén</b>', 'add <b>Grinders / Remote / Backstabbers</b>')}`
          : `<span class="ok">${L('Công thủ cân bằng', 'Balanced')}</span>`;
    if (fs.length >= 3 && front < Math.ceil(fs.length / 3))
      msg += ` · ${L('ít tướng cận chiến chắn phía trước', 'few melee units in front')}`;
    rows.push(
      `<div class="ad"><span>${L('Thủ', 'Def')} ${dp}%</span><i class="adb"><i style="width:${dp}%"></i></i><span>${100 - dp}% ${L('Công', 'Atk')}</span></div><div class="ar"><i>⚖️</i><span>${msg}</span></div>`,
    );
  }
  if (!C && G.foe && G.foe.length && bu.length) {
    const a = planPow(
        bu.map(({ u, i }) => ({ d: UD[u.id], star: u.star, x: i % 7, y: Math.floor(i / 7), items: u.items })),
        0,
      ),
      b = planPow(
        G.foe.map(o => ({ d: UD[o.id], star: o.star, x: o.x, y: o.y, items: o.items })),
        1,
      ),
      r = Math.round((b / Math.max(1, a) - 1) * 100);
    const fc = counts(G.foe.map(o => UD[o.id]).filter(d => d.g)),
      ft = Object.keys(fc)
        .filter(k => TR[k].k === 'g')
        .sort((x, y) => fc[y] - fc[x])[0];
    const ctr = {
      yt: L('họ hồi máu — dồn sát thương nhanh', 'they heal — burst them down'),
      at: L('họ hút máu — cần nhiều máu, giáp', 'they lifesteal — bring HP and armor'),
      xd: L('họ rất trâu — dùng Remote/IT đánh nhanh', 'very tanky — use fast Remote/IT'),
      it: L('họ đánh nhanh — thêm giáp, Bảo Kê', 'fast attackers — add armor, Bodyguards'),
      vp: L('họ né nhiều — dùng nhiều đòn nhanh', 'high dodge — use many fast hits'),
      gd: L('họ tăng sát thương cả đội — có khiên Hậu Cần sẽ đỡ hơn', 'team damage buff — Logistics shields help'),
      kd: L('họ giàu vàng — đánh mạnh sớm khi họ còn yếu', 'gold-rich — hit hard early'),
    };
    rows.push(
      `<div class="ar"><i>${r > 12 ? '⚠️' : r < -12 ? '✅' : '🤝'}</i><span>${r > 12 ? `<span class="warn">${L(`Đối thủ mạnh hơn ${r}%`, `Opponent ${r}% stronger`)}</span> — ${L('lên quy mô, roll tìm 2★ hoặc gắn vật phẩm', 'level up, roll for 2★ or equip items')}` : r < -12 ? `<span class="ok">${L(`Bạn mạnh hơn ${-r}%`, `You are ${-r}% stronger`)}</span> — ${L('giữ vàng ≥10 để ăn lãi', 'keep ≥10 gold for interest')}` : L('Hai bên ngang ngửa', 'Evenly matched')}${ft && fc[ft] >= 2 && ctr[ft] ? ` · ${shp(ft)}${ctr[ft]}` : ''}</span></div>`,
    );
  }
  if (!C && boardCount() < G.lvl && G.bench.some(Boolean))
    rows.push(
      `<div class="ar"><i>🪑</i><span class="warn">${L(`Còn trống ${G.lvl - boardCount()} chỗ trên sân — kéo tướng từ ghế chờ lên!`, `${G.lvl - boardCount()} empty board slot(s) — move units up from the bench!`)}</span></div>`,
    );
  el.innerHTML = `<div class="ah">💡 ${L('Gợi ý đội hình', 'Team advice')}</div>` + rows.join('');
}

function renderUI() {
  renderAdvice();
  $('#phase').textContent =
    `${C ? L('Đang trong ca', 'In battle') : L('Chuẩn bị', 'Planning')} · ${L('Vòng', 'Round')} ${G.round}`;
  $('#hpv').textContent = Math.max(0, G.hp);
  $('#hpfill').style.width = Math.max(0, G.hp) + '%';
  $('#goldv').textContent = G.gold;
  {
    const it = Math.min(5, Math.floor(G.gold / 10)),
      s = Math.abs(G.streak),
      sb = s >= 6 ? 3 : s >= 4 ? 2 : s >= 2 ? 1 : 0,
      kd = tval(counts(boardDefs()), 'kd'),
      tot = 5 + it + sb + kd;
    $('#incv').textContent = `+${tot}/${L('lượt', 'round')}`;
    $('#bank').title = L(
      `Lượt sau: lương +5${it ? `, lãi +${it}` : ''}${sb ? `, chuỗi +${sb}` : ''}${kd ? `, Kinh Doanh +${kd}` : ''} (+1 nếu thắng)`,
      `Next round: salary +5${it ? `, interest +${it}` : ''}${sb ? `, streak +${sb}` : ''}${kd ? `, Business +${kd}` : ''} (+1 if you win)`,
    );
    $('#pips').innerHTML = [1, 2, 3, 4, 5]
      .map(i =>
        i <= it
          ? '<i class="on"></i>'
          : i === it + 1
            ? `<i class="part" style="--p:${(G.gold % 10) * 10}%"></i>`
            : '<i></i>',
      )
      .join('');
    $('#intv').textContent =
      it >= 5
        ? L('Lãi tối đa +5', 'Max interest +5')
        : L(
            `Lãi +${it} · còn ${10 - (G.gold % 10)} tới +${it + 1}`,
            `Interest +${it} · ${10 - (G.gold % 10)} more for +${it + 1}`,
          );
    if (PGOLD != null && PGOLD !== G.gold) {
      const dv = G.gold - PGOLD,
        el = document.createElement('span');
      el.className = 'gdelta ' + (dv > 0 ? 'plus' : 'minus');
      el.textContent = (dv > 0 ? '+' : '') + dv;
      $('#bank').append(el);
      setTimeout(() => el.remove(), 900);
    }
    PGOLD = G.gold;
  }
  $('#strk').textContent =
    G.streak > 0 ? `${G.streak} ${L('thắng', 'W')}` : G.streak < 0 ? `${-G.streak} ${L('thua', 'L')}` : '0';
  $('#lvlv').textContent = `${L('Quy mô', 'Level')} ${G.lvl}`;
  $('#seatv').textContent = `${boardCount()}/${G.lvl} ${L('ghế', 'seats')}`;
  const need = XPN[G.lvl];
  $('#xpfill').style.width = need ? (G.xp / need) * 100 + '%' : '100%';
  $('#xpv').textContent = need ? `${G.xp}/${need} ${L('KN', 'XP')}` : L('Tối đa', 'Max');
  ROLLBTN.disabled = G.gold < 2 || G.over;
  $('#xpBtn').disabled = G.gold < 4 || G.lvl >= 9 || G.over;
  $('#lockBtn').classList.toggle('on', G.locked);
  $('#lockBtn').textContent = G.locked ? L('Đang giữ CV', 'Locked') : L('Giữ CV', 'Lock shop');
  const go = $('#goBtn');
  go.disabled = G.over;
  go.classList.toggle('spd', !!C);
  go.textContent = C ? `${L('Tốc độ', 'Speed')} ×${speed}` : L('Vào ca!', 'Clock in!');
  if (!C) $('#banner').classList.remove('dl');
  if (!C)
    $('#banner').textContent =
      `${L('Vòng', 'Round')} ${G.round} · ${G.round <= 3 ? WAVES[G.round - 1] : L('Đối thủ: ', 'Opponent: ') + bn(G.bots[G.opp])}`;
  $('#cards').innerHTML = G.shop
    .map((id, i) => {
      if (!id) return `<div class="cv empty">${L('Đã tuyển', 'Hired')}</div>`;
      const d = UD[id],
        o = ownedInfo(id),
        p = preview(id);
      const chips = `${o.b.length ? `<span class="own">${L('Sân', 'Board')} ${starTxt(o.b)}</span>` : ''}${o.s.length ? `<span class="own bench">${L('Ghế', 'Bench')} ${starTxt(o.s)}</span>` : ''}`;
      const tl = p.rows
        .map(
          r =>
            `<span class="${r.up ? 'up' : ''}">${shp(r.k)}<span class="tnm">${TR[r.k].n}</span><b>${r.b > r.a ? `${r.a}>${r.b}` : r.a}</b></span>`,
        )
        .join('');
      return `<button class="cv${o.next ? ' hot' : ''}${o.next === 3 ? ' hot3' : ''}${o.b.length || o.s.length ? ' have' : ''}${G.gold < d.cost ? ' poor' : ''}" data-i="${i}" style="--tc:${TC[d.cost]};--gc:${TR[d.g].c}" aria-label="${L('Tuyển', 'Hire')} ${d.n}, ${d.cost} ${L('vàng', 'gold')}"><img src="${portrait(d)}" alt=""><span class="cs">${d.cost}</span><span class="owns">${chips}</span>${o.next ? `<span class="nx">${L('Mua lên', 'Buy →')} ${o.next}★</span>` : ''}<span class="nm">${d.n}</span><span class="mt">${tl}</span></button>`;
    })
    .join('');
  $('#cards').append(ROLLBTN); // ô cuối lưới: nút tròn Lọc CV
  const c = counts(boardDefs()),
    keys = Object.keys(c).sort(
      (a, b) => tierOf(b, c[b]) - tierOf(a, c[a]) || c[b] - c[a] || (TR[a].k < TR[b].k ? -1 : 1),
    );
  $('#trList').innerHTML = keys.length
    ? keys
        .map(k => {
          const T = TR[k],
            n = c[k],
            t = tierOf(k, n),
            mi = medalI(k, t),
            mx = T.th[T.th.length - 1];
          const cells = Array.from({ length: mx }, (_, i) => {
            const v = i + 1,
              ti = T.th.indexOf(v);
            return `<i class="${v <= n ? 'f' : ''}${ti >= 0 ? ' mk' : ''}${ti >= 0 && n >= v ? ' got' : ''}"${ti >= 0 ? ` data-n="${v}" style="--mc:${MEDAL[medalI(k, ti)]}"` : ''}></i>`;
          }).join('');
          return `<div class="tr ${t >= 0 ? 'on' : 'off'}${hoverT === k ? ' hv' : ''}" data-k="${k}" style="--c:${T.c};--m:${mi < 0 ? 'transparent' : MEDAL[mi]}"><span class="bd">${badgeSVG(k, t)}</span><div class="hd2"><b>${T.n}</b>${mi >= 0 ? `<span class="rk">${MEDALN[mi]}</span>` : ''}<span class="cnt">${n}<small>/${T.th.find(x => x > n) || mx}</small></span></div><div class="prog" style="grid-template-columns:repeat(${mx},minmax(0,1fr))">${cells}</div><p>${t >= 0 ? T.f(T.v[t]) : L(`Cần ${T.th[0]}: `, `Need ${T.th[0]}: `) + T.f(T.v[0])}${t >= 0 && T.th[t + 1] ? ` · ${L('Mốc', 'Tier')} ${T.th[t + 1]}: ${T.f(T.v[t + 1])}` : ''}</p></div>`;
        })
        .join('')
    : `<p class="empty-note">${L('Kéo nhân sự từ ghế chờ lên sàn để kích hoạt tộc (ô vuông) và hệ (tam giác).', 'Drag staff from the bench onto the board to activate origins (squares) and classes (triangles).')}</p>`;
  const rows = [
    { name: L('Công ty của bạn', 'Your company'), hp: G.hp, alive: G.hp > 0, me: 1 },
    ...G.bots.map((b, i) => ({ ...b, name: bn(b), vs: i === G.opp })),
  ].sort((a, b) => b.hp - a.hp);
  $('#lb').innerHTML = rows
    .map(
      (r, i) =>
        `<div class="lb${r.me ? ' me' : ''}${r.vs ? ' vs' : ''}${r.alive ? '' : ' dead'}"><span class="rkn">${i + 1}</span><span class="nmb"></span><span class="hp">${Math.max(0, r.hp)}</span><i class="bar"><i style="width:${Math.max(0, r.hp)}%"></i></i></div>`,
    )
    .join('');
  [...$('#lb').querySelectorAll('.nmb')].forEach(
    (el, i) => (el.textContent = rows[i].name + (rows[i].vs ? L(' · đối thủ', ' · opponent') : '')),
  );
  $('#log').innerHTML = '';
  G.log.slice(0, 3).forEach(m => {
    const li = document.createElement('li');
    li.textContent = typeof m === 'string' ? m : L(m.vi, m.en);
    $('#log').append(li);
  });
  renderBag();
  renderPower();
  renderInfo();
  fit();
}
function renderInfo() {
  const box = $('#info');
  let u,
    d,
    live = null;
  let foe = false;
  if (sel && sel.f) {
    live = sel.f;
    d = live.d;
    u = { star: live.star, items: live.items };
    foe = live.side === 1;
  } else if (sel && sel.foe) {
    d = UD[sel.foe.id];
    u = { star: sel.foe.star, items: sel.foe.items };
    foe = true;
  } else if (sel) {
    u = G[sel.a] && G[sel.a][sel.i];
    d = u && UD[u.id];
  }
  if (!d) {
    box.hidden = true;
    $('#prof').classList.add('empty');
    return;
  }
  $('#prof').classList.remove('empty');
  const s = { ...stats(d, u.star) },
    sk = d.skill,
    bo = bonusOf(d, foe ? 1 : 0),
    bm = 1 + bo.sk + bo.th;
  if (bm > 1 && !live) {
    s.hp = Math.round(s.hp * bm);
    s.atk = Math.round(s.atk * bm);
  }
  const its = (u.items || []).filter(id => ITEMS[id]);
  box.hidden = false;
  box.innerHTML = `<div class="hd"><img src="${portrait(d)}" alt=""><div><h3>${d.n}</h3><div class="rank">${d.creep ? L('Quái vòng đầu', 'Early-round client') : `${RANK[u.star]} ${'★'.repeat(u.star)} · ${d.cost} ${L('vàng', 'gold')}`}</div><div class="tags">${d.g ? badge(d.g) : ''}${badge(d.r)}</div></div></div>
  <div class="sgrid"><div>${L('Máu', 'HP')}<b>${live ? Math.round(live.hp) + '/' : ''}${live ? live.maxHp : s.hp}</b></div><div>${L('Công', 'ATK')}<b>${live ? live.atk : s.atk}</b></div><div>${L('Tốc', 'AS')}<b>${s.as.toFixed(2)}</b></div><div>${L('Tầm', 'Range')}<b>${s.rg}</b></div><div>${L('Giáp', 'Armor')}<b>${live ? live.ar : s.ar}</b></div><div>${L('N.lượng', 'Energy')}<b>${sk ? sk.m : '–'}</b></div></div>
  ${bm > 1 ? `<p class="bon">${[bo.sk ? L('Skin +10% máu & công', 'Skin +10% HP & ATK') : '', bo.th ? L(`Giao diện sân +5% (${TR[d.g].n})`, `Board theme +5% (${TR[d.g].n})`) : ''].filter(Boolean).join(' · ')}</p>` : ''}
  ${its.length ? `<div class="iline">${its.map(id => `<span>${ITEMS[id].i} ${ITEMS[id].n}</span>`).join('')}</div>` : ''}
  ${foe ? `<p class="bon" style="color:var(--red)">${L('Đối thủ vòng này', "This round's opponent")}</p>` : ''}
  ${sk && !d.creep ? `<div class="skill"><b>${sk.n}</b><span class="skm">${L(`${sk.m} năng lượng · vận chiêu ${vn(sk.ct)} giây`, `${sk.m} energy · ${vn(sk.ct)}s cast`)}</span><p>${skillText(sk, u.star)}</p><div class="sks">${skillScale(sk, u.star)}</div></div>` : ''}
  <div class="row">${!live && !foe && !(sel.a === 'board' && C) ? `<button class="btn red" id="sellB">${L('Cho nghỉ', 'Sell')} +${sellValue(u)}</button>` : ''}<button class="btn" id="closeB">${L('Đóng', 'Close')}</button></div>`;
  const sb = $('#sellB');
  if (sb) sb.onclick = () => sell(sel);
  $('#closeB').onclick = () => {
    sel = null;
    renderInfo();
  };
}
