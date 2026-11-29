'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- lobby, shop, achievements ---------- */
const inLobby = () => OFFICE_ROOT.classList.contains('inlobby');
let LTAB = 'home',
  STAB = 'theme',
  SGRP = 'xd',
  LINE = null;
const medalHTML = (n, cls = '') => `<span class="price ${cls}"><i class="medal sm"></i>${n}</span>`;
function themeThumb(k) {
  if (THUMB[k]) return THUMB[k];
  const c = document.createElement('canvas');
  c.width = 200;
  c.height = 150;
  const tmp = document.createElement('canvas');
  paintBG(tmp, k, 1);
  c.getContext('2d').drawImage(tmp, 0, BH * 0.3, BW, BW * 0.75, 0, 0, 200, 150);
  return (THUMB[k] = c.toDataURL());
}
const THUMB = {};
function renderLobby() {
  $('#medv').textContent = P.medals;
  const claim = ACH.filter(achReady).length;
  $('#achN').textContent = claim ? claim : '';
  ['home', 'shop', 'ach'].forEach(t => {
    $('#lt-' + t).hidden = t !== LTAB;
  });
  [...$('#ltabs').children].forEach(b => b.classList.toggle('on', b.dataset.t === LTAB));
  if (LTAB === 'home') {
    const can = G && !G.over && (G.round > 1 || G.board.some(Boolean));
    $('#heroP').textContent = can
      ? L(
          `Ván đang dở: vòng ${G.round}, uy tín ${G.hp}. Tiếp tục hay mở công ty mới?`,
          `Game in progress: round ${G.round}, reputation ${G.hp}. Continue or start a new company?`,
        )
      : L(
          'Tuyển nhân sự, ghép chức vụ, đánh bại 7 doanh nghiệp để nhận huy chương.',
          'Hire staff, merge them into promotions and beat 7 companies to earn medals.',
        );
    $('#playRow').innerHTML = can
      ? `<button class="btn red big" id="contBtn">${L('Tiếp tục vòng', 'Continue round')} ${G.round}</button><button class="btn" id="newBtn">${L('Ván mới', 'New game')}</button>`
      : `<button class="btn red big" id="newBtn">${L('Vào trận', 'Play')}</button>`;
    $('#newBtn').onclick = () => {
      if (can) {
        finishSilently();
      }
      enterGame(true);
    };
    if ($('#contBtn')) $('#contBtn').onclick = () => enterGame(false);
    const g = Math.max(1, P.c.games),
      claim = ACH.filter(achReady).length,
      pct = (a, b) => Math.round((a / Math.max(1, b)) * 100),
      nf = v => Math.round(v * 10) / 10;
    const IC = {
      medal: '<circle cx="12" cy="15" r="6"/><path d="M8 3l2.5 6M16 3l-2.5 6"/>',
      play: '<rect x="3" y="7" width="18" height="11" rx="4"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="16" cy="12" r=".8"/><circle cx="18" cy="14" r=".8"/>',
      trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/>',
      podium: '<path d="M3 20V13h6v7M9 20V8h6v12M15 20v-9h6v9"/>',
      target:
        '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
      flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
      bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
      shirt: '<path d="M8 3l4 3 4-3 5 4-3 4-2-1v11H8V10l-2 1-3-4z"/>',
    };
    const tile = (k, ic, lab, val, foot, bar) =>
      `<div class="dt" style="--k:${k}"><span class="di"><svg viewBox="0 0 24 24">${IC[ic]}</svg></span><span class="dl">${lab}</span><span class="dv">${val}</span><div class="df"><span>${foot}</span>${bar != null ? `<i class="db"><i style="width:${Math.min(100, bar)}%"></i></i>` : ''}</div></div>`;
    $('#lstats').innerHTML = [
      tile(
        '#e0a400',
        'medal',
        L('Huy chương', 'Medals'),
        P.medals,
        claim
          ? L(`${claim} thành tích chờ nhận`, `${claim} achievements to claim`)
          : L('Không có thưởng chờ nhận', 'No rewards waiting'),
        null,
      ),
      tile(
        '#1f4fd1',
        'play',
        L('Ván đã chơi', 'Games played'),
        P.c.games,
        L(
          `Top 4: ${P.c.top4} lần (${pct(P.c.top4, P.c.games)}%)`,
          `Top 4: ${P.c.top4} times (${pct(P.c.top4, P.c.games)}%)`,
        ),
        pct(P.c.top4, P.c.games),
      ),
      tile(
        '#d7262e',
        'trophy',
        L('Về nhất', 'First places'),
        P.c.top1,
        L(`Tỉ lệ vô địch ${pct(P.c.top1, P.c.games)}%`, `Win rate ${pct(P.c.top1, P.c.games)}%`),
        pct(P.c.top1, P.c.games),
      ),
      tile(
        '#9b3fd1',
        'podium',
        L('Hạng cao nhất', 'Best placement'),
        P.best ? '#' + P.best + '<small>/8</small>' : '–',
        P.best ? L('Càng nhỏ càng tốt', 'Lower is better') : L('Chưa có ván nào', 'No games yet'),
        P.best ? ((9 - P.best) / 8) * 100 : 0,
      ),
      tile(
        '#e8452c',
        'target',
        L('Tổng hạ gục', 'Total defeats'),
        P.c.kills,
        L(`TB ${nf(P.c.kills / g)} mỗi ván`, `Avg ${nf(P.c.kills / g)} per game`),
        null,
      ),
      tile(
        '#2e9e6a',
        'flag',
        L('Vòng thắng', 'Rounds won'),
        P.c.roundWins,
        L(`TB ${nf(P.c.roundWins / g)} mỗi ván`, `Avg ${nf(P.c.roundWins / g)} per game`),
        null,
      ),
      tile(
        '#7b5cf0',
        'bolt',
        L('Chuỗi thắng TB', 'Avg win streak'),
        nf(P.c.streakSum / g),
        L(`Kỷ lục: ${P.c.bestStreak} vòng liên tiếp`, `Best: ${P.c.bestStreak} rounds in a row`),
        Math.min(100, (P.c.bestStreak / 10) * 100),
      ),
      tile(
        '#12a5a5',
        'shirt',
        L('Bộ sưu tập', 'Collection'),
        `${P.own.skins.length}<small>/${U.length * 3}</small>`,
        L(
          `Skin · Sân ${P.own.themes.length}/${Object.keys(THEMES).length}`,
          `Skins · Themes ${P.own.themes.length}/${Object.keys(THEMES).length}`,
        ),
        pct(P.own.skins.length, U.length * 3),
      ),
    ].join('');
    const pk = Object.entries(P.pick || {})
        .filter(([id]) => UD[id] && !UD[id].creep)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8),
      mx = pk.length ? pk[0][1] : 1;
    $('#picks').innerHTML = pk.length
      ? `<div class="picks">${pk
          .map(([id, n], i) => {
            const d = UD[id];
            return `<div class="pk" style="--c:${TR[d.g].c}"><span class="pn">${i + 1}</span><img src="${portrait(d)}" alt=""><b>${d.n}</b><small>${shp(d.g)} ${TR[d.g].n} · ${shp(d.r)} ${TR[d.r].n}</small><i class="db"><i style="width:${(n / mx) * 100}%"></i></i><small>${L(`${n} lượt ra sân`, `fielded ${n}×`)}</small></div>`;
          })
          .join('')}</div>`
      : `<p class="empty-note">${L('Chơi vài trận để xem tướng bạn hay đưa lên sân nhất.', 'Play a few battles to see the units you field most.')}</p>`;
  }
  if (LTAB === 'shop') renderShopL();
  if (LTAB === 'ach') {
    const rows = ACH.map(t => {
      const i = achTier(t),
        all = i >= t.g.length,
        goal = t.g[Math.min(i, t.g.length - 1)],
        v = Math.min(goal, achVal(t)),
        ready = !all && v >= goal;
      return { t, i, all, goal, v, ready, p: all ? 2 : ready ? -1 : 1 - v / goal };
    }).sort((a, b) => a.p - b.p);
    $('#achList').innerHTML = rows
      .map(({ t, i, all, goal, v, ready }) => {
        const nm =
            L(t.n[0], t.n[1]) + ` <em class="tier">${L('Bậc', 'Tier')} ${ROMAN[Math.min(i, t.g.length - 1)]}</em>`,
          ds = L(t.d[0], t.d[1]).replace('{g}', goal),
          rw = achRew(t, i);
        return `<div class="ach${ready ? ' done' : ''}${all ? ' cl' : ''}"><i class="medal big"></i><div><b>${nm}</b><span>${all ? L('Đã hoàn thành mọi bậc', 'All tiers complete') : ds}</span><i class="apb"><i style="width:${all ? 100 : (v / goal) * 100}%"></i></i><small>${all ? `${achVal(t)}` : `${v}/${goal}`}${!all && i + 1 < t.g.length ? ` · ${L('bậc sau', 'next')}: ${t.g[i + 1]}` : ''}</small></div>${all ? `<span class="got">${L('Hoàn thành', 'Complete')}</span>` : ready ? `<button class="btn red sm" data-claim="${t.id}">${L('Nhận', 'Claim')} +${rw}</button>` : medalHTML('+' + rw, 'dim')}</div>`;
      })
      .join('');
  }
}
function renderShopL() {
  [...$('#stabs').children].forEach(b => b.classList.toggle('on', b.dataset.s === STAB));
  const box = $('#shopBody');
  if (STAB === 'theme') {
    box.innerHTML =
      `<p class="snote">${L('Sở hữu giao diện sân: tướng thuộc ngành tương ứng +5% máu và công (cộng dồn, kể cả khi không dùng giao diện đó).', 'Owning a board theme: units of the matching trade get +5% HP and ATK (permanent, even when the theme is not in use).')}</p><div class="tgrid">` +
      Object.entries(THEMES)
        .map(([k, t]) => {
          const own = P.own.themes.includes(k),
            eq = P.equip.theme === k;
          return `<div class="tcard${eq ? ' eq' : ''}"><img src="${themeThumb(k)}" alt=""><div class="tb"><div><b>${t.n}</b>${t.g ? `<span class="tbon">+5% ${TR[t.g].n}</span>` : ''}</div>${eq ? `<span class="got">${L('Đang dùng', 'In use')}</span>` : own ? `<button class="btn sm" data-theme="${k}">${L('Dùng', 'Use')}</button>` : `<button class="btn sm gold" data-buytheme="${k}" ${P.medals < t.p ? 'disabled' : ''}>${L('Mua', 'Buy')} ${medalHTML(t.p)}</button>`}</div></div>`;
        })
        .join('') +
      '</div>';
  } else {
    const grp = Object.keys(TR).filter(k => TR[k].k === 'g');
    box.innerHTML =
      `<p class="snote">${L('Tướng đang mặc skin: +10% máu và công trong trận.', 'Units wearing a skin: +10% HP and ATK in battle.')}</p><div class="gchips">${grp.map(g => `<button class="gchip${g === SGRP ? ' on' : ''}" data-grp="${g}" style="--c:${TR[g].c}">${shp(g)}${TR[g].n}</button>`).join('')}</div><div class="ugrid">` +
      U.filter(u => u.g === SGRP)
        .map(
          d =>
            `<div class="urow"><div class="uh"><b>${d.n}</b><span>${TR[d.r].n} · ${d.cost} ${L('vàng', 'gold')}</span></div><div class="skins">${[
              '',
              ...Object.keys(SKINT),
            ]
              .map(k => {
                const own = !k || P.own.skins.includes(d.id + '|' + k),
                  eq = (P.equip.skins[d.id] || '') === k,
                  pr = k ? skinPrice(k, d) : 0;
                return `<div class="sk${eq ? ' eq' : ''}" data-sk="${d.id}|${k}" style="--c:${TR[d.g].c}"><img src="${portrait(d, k)}" alt=""><span>${k ? SKINT[k].n : L('Mặc định', 'Default')}</span>${eq ? `<em class="got">${L('Đang mặc', 'Wearing')}</em>` : own ? `<button class="btn sm" data-equip="${d.id}|${k}">${L('Mặc', 'Wear')}</button>` : `<button class="btn sm gold" data-buyskin="${d.id}|${k}" ${P.medals < pr ? 'disabled' : ''}>${medalHTML(pr)}</button>`}</div>`;
              })
              .join('')}</div></div>`,
        )
        .join('') +
      '</div>';
  }
}
$('#lobby').addEventListener('click', e => {
  const t = e.target.closest('[data-t]');
  if (t) {
    LTAB = t.dataset.t;
    sfx('click');
    renderLobby();
    return;
  }
  const s = e.target.closest('[data-s]');
  if (s && s.closest('#stabs')) {
    STAB = s.dataset.s;
    sfx('click');
    renderShopL();
    return;
  }
  const g = e.target.closest('[data-grp]');
  if (g) {
    SGRP = g.dataset.grp;
    sfx('click');
    renderShopL();
    return;
  }
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.theme) {
    P.equip.theme = b.dataset.theme;
    drawBG();
    saveP();
    sfx('click');
    renderLobby();
  }
  if (b.dataset.buytheme) {
    const k = b.dataset.buytheme,
      p = THEMES[k].p;
    if (P.medals < p) return;
    P.medals -= p;
    P.own.themes.push(k);
    P.equip.theme = k;
    drawBG();
    saveP();
    sfx('cash');
    toast(L(`Đã mua giao diện ${THEMES[k].n}`, `Bought theme ${THEMES[k].n}`));
    renderLobby();
  }
  if (b.dataset.equip) {
    const [id, k] = b.dataset.equip.split('|');
    if (k) P.equip.skins[id] = k;
    else delete P.equip.skins[id];
    saveP();
    sfx('click');
    LINE = null;
    renderLobby();
  }
  if (b.dataset.buyskin) {
    const [id, k] = b.dataset.buyskin.split('|'),
      pr = skinPrice(k, UD[id]);
    if (P.medals < pr) return;
    P.medals -= pr;
    P.own.skins.push(id + '|' + k);
    P.equip.skins[id] = k;
    saveP();
    sfx('cash');
    toast(L(`Đã mua skin ${UD[id].n} · ${SKINT[k].n}`, `Bought skin ${UD[id].n} · ${SKINT[k].n}`));
    LINE = null;
    renderLobby();
  }
  if (b.dataset.claim) {
    const a = ACH.find(x => x.id === b.dataset.claim);
    if (!a || !achReady(a)) return;
    const i = achTier(a),
      rw = achRew(a, i);
    P.claimed[a.id] = i + 1;
    P.medals += rw;
    saveP();
    sfx('win');
    toast(
      L(
        `Thành tích "${a.n[0]}" bậc ${ROMAN[i]}: +${rw} huy chương`,
        `Achievement "${a.n[1]}" tier ${ROMAN[i]}: +${rw} medals`,
      ),
    );
    renderLobby();
  }
});
function toLobby() {
  OFFICE_ROOT.classList.add('inlobby');
  OFFICE_ROOT.classList.remove('openL', 'openR');
  AU.mode = 'prep';
  saveGame();
  LINE = null;
  renderLobby();
}
function enterGame(fresh) {
  if (fresh || !G || G.over) newGame();
  OFFICE_ROOT.classList.remove('inlobby');
  sfx('start');
  renderUI();
  renderStats();
  if (G.pick) offerItems(true);
  setTimeout(fit, 0);
}
function finishSilently() {
  if (G && !G.over) {
    G.over = true;
    saveGame();
  }
}
function curPlace() {
  if (G.hp <= 0) return 1 + G.bots.filter(b => b.alive).length;
  return 1 + G.bots.filter(b => b.alive && b.hp > G.hp).length;
}
function finishGame(place, title) {
  G.over = true;
  const s = G.stats || newStats(),
    pb = PLACE[place] || 0,
    med = s.kills + s.roundWins * 3 + pb;
  P.medals += med;
  P.c.games++;
  if (place === 1) P.c.top1++;
  if (place <= 4) P.c.top4++;
  P.c.kills += s.kills;
  P.c.roundWins += s.roundWins;
  P.c.combos += s.combos;
  P.c.streakSum = (P.c.streakSum || 0) + (s.maxStreak || 0);
  P.c.bestStreak = Math.max(P.c.bestStreak || 0, s.maxStreak || 0);
  P.c.equips += s.equips;
  if (s.star3) P.c.star3++;
  if (s.goldTrait) P.c.goldTrait++;
  P.best = P.best ? Math.min(P.best, place) : place;
  saveP();
  // Bearbrick: thưởng gem vào ví chung của game chính theo hạng (#1 +5, #2–4 +2, #5–8 +1)
  const gems = officeGemReward(place);
  if (typeof state !== 'undefined') {
    state.totalStarsAllTime += gems;
    saveManager.saveNow(true);
    updateMenuStatsUI();
  }
  saveGame();
  openModal(`<h2>${title}</h2><p>${L(`Hạng <b>#${place}/8</b> sau ${G.round} vòng.`, `Placed <b>#${place}/8</b> after ${G.round} rounds.`)}</p>
  <div class="reward"><div><span>${L('Hạ gục', 'Defeats')}</span><b>${s.kills}</b><em>+${s.kills}</em></div><div><span>${L('Vòng thắng', 'Rounds won')}</span><b>${s.roundWins}</b><em>+${s.roundWins * 3}</em></div><div><span>${L('Thưởng hạng', 'Placement bonus')} #${place}</span><b>&nbsp;</b><em>+${pb}</em></div><div class="tot"><span>${L('Tổng huy chương nhận', 'Total medals earned')}</span><b>${medalHTML(med)}</b></div><div class="gem"><span>${L('Gem cho game Bearbrick', 'Gems for Bearbrick')}</span><b>💎</b><em>+${gems}</em></div></div>
  <p class="note">${L(`Chiêu kết hợp: ${s.combos} · Vật phẩm đã trang bị: ${s.equips}. Vào Thành tích ở sảnh để nhận thưởng thêm.`, `Combo skills: ${s.combos} · Items equipped: ${s.equips}. Visit Achievements in the lobby for extra rewards.`)}</p>
  <div class="row"><button class="btn red" id="goLobby">${L('Về sảnh', 'Lobby')}</button><button class="btn" id="again">${L('Ván mới', 'New game')}</button></div>`);
  $('#goLobby').onclick = () => {
    closeModal();
    toLobby();
  };
  $('#again').onclick = () => {
    closeModal();
    enterGame(true);
  };
  renderUI();
}
