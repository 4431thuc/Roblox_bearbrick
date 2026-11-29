'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- input: board drag & drop, shop cards, buttons, hotkeys ---------- */
function hit(lx, ly) {
  if (ly >= BENCHY - 4 && ly <= CH) return { a: 'bench', i: clamp(Math.floor(lx / SLOT), 0, 9) };
  if (ly >= 0 && ly < BH && lx >= 0 && lx < BW)
    return { a: 'board', i: Math.floor(ly / CELL) * 7 + Math.floor(lx / CELL) };
  return null;
}
/* Toạ độ chuột → toạ độ bàn cờ (px, gốc tại góc trên-trái sàn). Ở chế độ 3D: raycast xuống mặt sàn;
   pickUnits=true thì ưu tiên trúng thân tướng (để chọn / thả vật phẩm). */
function loc(e, pickUnits) {
  return R3D.ready ? R3D.loc(e, pickUnits) : [-999, -999];
}
cv.addEventListener('pointerdown', e => {
  if (G.over) return;
  const [lx, ly] = loc(e, true),
    h = hit(lx, ly);
  if (!h) return;
  if (selItem != null) {
    equipAt(selItem, h);
    return;
  }
  if (C && h.a === 'board') {
    const f = C.f.filter(f => f.alive).find(f => Math.hypot(f.px - lx, f.py - ly) < CELL * 0.45);
    sel = f ? { f } : null;
    renderInfo();
    return;
  }
  if (!C && h.a === 'board' && h.i < 28) {
    const o = (G.foe || []).find(o => o.y * 7 + o.x === h.i);
    sel = o ? { foe: o } : null;
    if (o) sfx('click');
    renderInfo();
    return;
  }
  const u = G[h.a][h.i];
  if (!u) {
    sel = null;
    renderInfo();
    return;
  }
  drag = { from: h, u, lx, ly, sx: e.clientX, sy: e.clientY, moved: false };
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  const [lx, ly] = loc(e);
  drag.lx = lx;
  drag.ly = ly;
  if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) {
    drag.moved = true;
    sel = null;
    renderInfo();
    cv.style.cursor = 'grabbing';
    OFFICE_ROOT.classList.add('dragging');
    sfx('pick');
    hideTip();
  }
  if (drag.moved) {
    const r = $('#shop').getBoundingClientRect(),
      over = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
    $('#shop').classList.add('sell');
    $('#sellhint').textContent = over
      ? L(`Thả: cho nghỉ việc +${sellValue(drag.u)} vàng`, `Drop: sell for +${sellValue(drag.u)} gold`)
      : L('Thả vào đây để cho nghỉ việc', 'Drop here to sell');
  }
});
function endDrag(e) {
  if (!drag) return;
  const dr = drag;
  drag = null;
  cv.style.cursor = '';
  OFFICE_ROOT.classList.remove('dragging');
  $('#shop').classList.remove('sell');
  if (!dr.moved) {
    sel = dr.from;
    sfx('click');
    renderInfo();
    return;
  }
  const r = $('#shop').getBoundingClientRect();
  if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) {
    sell(dr.from);
    return;
  }
  const [lx, ly] = loc(e),
    h = hit(lx, ly);
  if (!h) return;
  if (h.a === 'board' && (C || h.i < 28))
    return toast(
      C
        ? L('Đang trong ca, chưa đổi vị trí được', 'In battle: positions are locked')
        : L('Chỉ đặt nhân sự ở nửa sàn của bạn', 'Place staff on your half only'),
    );
  if (G[dr.from.a][dr.from.i] !== dr.u) return;
  const tgt = G[h.a][h.i];
  if (h.a === 'board' && dr.from.a === 'bench' && !tgt && boardCount() >= G.lvl)
    return toast(
      L(`Sàn chỉ có ${G.lvl} ghế. Mở rộng VP để thêm chỗ.`, `Only ${G.lvl} seats on the floor. Level up for more.`),
    );
  G[dr.from.a][dr.from.i] = tgt;
  G[h.a][h.i] = dr.u;
  sfx('drop');
  renderUI();
}
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', () => {
  drag = null;
  $('#shop').classList.remove('sell');
});
const cards = $('#cards');
cards.addEventListener('click', e => {
  const b = e.target.closest('.cv[data-i]');
  if (b) buy(+b.dataset.i);
});
cards.addEventListener('mouseover', e => {
  const b = e.target.closest('.cv[data-i]');
  if (b && !drag) showTip(b);
});
cards.addEventListener('focusin', e => {
  const b = e.target.closest('.cv[data-i]');
  if (b) showTip(b);
});
cards.addEventListener('mouseleave', hideTip);
const trl = $('#trList');
trl.addEventListener('mouseover', e => {
  const r = e.target.closest('.tr[data-k]');
  const k = r ? r.dataset.k : null;
  if (k !== hoverT) {
    hoverT = k;
    trl.querySelectorAll('.tr').forEach(x => x.classList.toggle('hv', x.dataset.k === k));
  }
});
trl.addEventListener('mouseleave', () => {
  hoverT = null;
  trl.querySelectorAll('.tr.hv').forEach(x => x.classList.remove('hv'));
});
trl.addEventListener('click', e => {
  const r = e.target.closest('.tr[data-k]');
  if (!r) return;
  hoverT = hoverT === r.dataset.k ? null : r.dataset.k;
  trl.querySelectorAll('.tr').forEach(x => x.classList.toggle('hv', x.dataset.k === hoverT));
});
cards.addEventListener('focusout', hideTip);
$('#rollBtn').onclick = roll;
// Bearbrick: tab Tộc hệ / Thống kê trận trong cùng một khung
$('#lpane .ptabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-lp]');
  if (!b) return;
  OFFICE_ROOT.querySelectorAll('#lpane .ptabs button').forEach(x => {
    const on = x === b;
    x.classList.toggle('on', on);
    x.setAttribute('aria-selected', on);
    $('#' + x.dataset.lp).hidden = !on;
  });
  sfx('click');
});
$('#xpBtn').onclick = buyXP;
$('#lockBtn').onclick = () => {
  G.locked = !G.locked;
  sfx('click');
  renderUI();
};
$('#goBtn').onclick = () => {
  if (C) {
    speed = speed === 1 ? 2 : speed === 2 ? 3 : 1;
    sfx('click');
    renderUI();
  } else startCombat();
};
$('#homeBtn').onclick = () => {
  if (G.over) {
    toLobby();
    return;
  }
  openModal(
    L(
      `<h2>Về sảnh?</h2><p>Ván đang chơi được lưu lại, bạn có thể tiếp tục từ sảnh. Chọn Kết thúc ván để bỏ cuộc: tính như phá sản ngay lúc này, vẫn nhận huy chương cho số hạ gục và vòng thắng.</p><div class="row"><button class="btn red" id="hb1">Lưu và về sảnh</button><button class="btn" id="hb2">Kết thúc ván</button><button class="btn" id="hb3">Ở lại</button></div>`,
      `<h2>Back to lobby?</h2><p>Your game is saved and can be continued from the lobby. Choose End game to forfeit: it counts as going bankrupt now, but you still earn medals for defeats and round wins.</p><div class="row"><button class="btn red" id="hb1">Save and leave</button><button class="btn" id="hb2">End game</button><button class="btn" id="hb3">Stay</button></div>`,
    ),
  );
  $('#hb1').onclick = () => {
    closeModal();
    if (C) {
      C.over = true;
      C = null;
    }
    toLobby();
  };
  $('#hb2').onclick = () => {
    closeModal();
    if (C) {
      C.over = true;
      C = null;
    }
    finishGame(1 + G.bots.filter(b => b.alive).length, L('Bỏ cuộc', 'Forfeited'));
  };
  $('#hb3').onclick = closeModal;
};
$('#dmgBtn').onclick = () => {
  SET.dmg = !SET.dmg;
  try {
    localStorage.setItem('bb-office-set', JSON.stringify(SET));
  } catch (e) {}
  $('#dmgBtn').setAttribute('aria-pressed', SET.dmg);
  sfx('click');
  toast(SET.dmg ? L('Hiện số sát thương', 'Damage numbers on') : L('Ẩn số sát thương', 'Damage numbers off'));
};
// Bản Bearbrick: nút ngôn ngữ đổi cho cả web (setLang ở js/core/i18n.js, gọi hook dưới đây);
// nút âm thanh dùng chung với game chính (sound.toggleMute)
$('#langBtn').onclick = () => {
  toggleLang();
  sfx('click');
};
onLangChange(() => {
  if (!OFFICE.booted) return; // chưa mở chế độ: officeBoot() sẽ gọi applyLang()
  applyLang();
  renderUI();
  renderStats();
  if (inLobby()) renderLobby();
  if (G && G.pick && !$('#modal').hidden) offerItems(true);
});
$('#sndBtn').onclick = () => {
  sound.toggleMute();
  if (typeof syncAudioLabels === 'function') syncAudioLabels();
  saveManager.scheduleSave();
  setAudio();
  $('#sndBtn').setAttribute('aria-pressed', !sound.muted);
  sfx('click');
};
$('#mTabs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  stM = b.dataset.m;
  [...$('#mTabs').children].forEach(x => x.classList.toggle('on', x === b));
  sfx('click');
  renderStats();
});
$('#sTabs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  stS = +b.dataset.s;
  [...$('#sTabs').children].forEach(x => x.classList.toggle('on', x === b));
  sfx('click');
  renderStats();
});
document.addEventListener('pointerdown', ainit, true);
document.addEventListener('keydown', ainit, true);
document.addEventListener('click', e => {
  const b = e.target.closest('#helpBtn,#closeB,#mClose,#again,#sellB');
  if (b) sfx('click');
});
addEventListener('keydown', e => {
  if (!OFFICE.active || e.target.tagName === 'INPUT' || !$('#modal').hidden) return;
  const k = e.key.toLowerCase();
  if (k === 'd') roll();
  if (k === 'f') buyXP();
  if (k === 'e' && sel && !sel.f) sell(sel);
  if (k === 'escape') {
    sel = null;
    renderInfo();
  }
});
