'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- items ---------- */
let idrag = null,
  selItem = null,
  itemHover = null;
function renderBag() {
  const b = $('#bag');
  if (!G.bag.length) {
    b.hidden = true;
    return;
  }
  b.hidden = false;
  b.innerHTML =
    `<span class="lbl">${L('Túi đồ', 'Bag')}</span>` +
    G.bag
      .map(
        (id, i) =>
          `<button class="it${selItem === i ? ' sel' : ''}" data-i="${i}" title="${ITEMS[id].n}: ${ITEMS[id].d}" aria-label="${ITEMS[id].n}">${ITEMS[id].i}</button>`,
      )
      .join('') +
    `<span class="hint">${selItem != null ? L('Chạm vào tướng để trang bị', 'Tap a unit to equip') : L('Kéo vào tướng để trang bị', 'Drag onto a unit to equip')}</span>`;
}
function equipAt(i, h) {
  const id = G.bag[i];
  if (!id || !h) return;
  const u = G[h.a] && G[h.a][h.i];
  if (!u) return toast(L('Thả vật phẩm lên một tướng', 'Drop the item on a unit'));
  u.items = u.items || [];
  if (u.items.length >= 3) return toast(L('Mỗi tướng tối đa 3 vật phẩm', 'Max 3 items per unit'));
  G.bag.splice(i, 1);
  u.items.push(id);
  G.stats.equips++;
  selItem = null;
  sfx('build');
  toast(
    L(
      `${UD[u.id].n} nhận ${ITEMS[id].n}${C && h.a === 'board' ? ' (có hiệu lực từ trận sau)' : ''}`,
      `${UD[u.id].n} equipped ${ITEMS[id].n}${C && h.a === 'board' ? ' (takes effect next battle)' : ''}`,
    ),
  );
  renderUI();
}
function offerItems(re) {
  if (!G.pick) {
    const ks = Object.keys(ITEMS).sort(() => Math.random() - 0.5);
    G.pick = ks.slice(0, 3);
  }
  openModal(`<h2>${L('Phần thưởng vòng', 'Round reward')} ${G.round}</h2><p>${L('Chọn 1 vật phẩm cho vào túi đồ. Kéo vật phẩm vào tướng để tăng chỉ số; mỗi tướng giữ tối đa 3 món.', 'Pick 1 item for your bag. Drag it onto a unit to boost its stats; each unit holds up to 3 items.')}</p>
  <div class="ipick">${G.pick.map(k => `<button class="icard" data-pick="${k}"><span>${ITEMS[k].i}</span><b>${ITEMS[k].n}</b><em>${ITEMS[k].d}</em></button>`).join('')}</div>`);
  if (!re) sfx('level');
  document.querySelectorAll('[data-pick]').forEach(
    b =>
      (b.onclick = () => {
        G.bag.push(b.dataset.pick);
        G.pick = null;
        closeModal();
        sfx('buy');
        toast(L('Đã cho vào túi đồ. Kéo vào tướng để trang bị.', 'Added to your bag. Drag it onto a unit to equip.'));
        renderUI();
      }),
  );
}
$('#bag').addEventListener('pointerdown', e => {
  const b = e.target.closest('.it');
  if (!b) return;
  e.preventDefault();
  idrag = { i: +b.dataset.i, sx: e.clientX, sy: e.clientY, moved: false, el: null };
});
document.addEventListener('pointermove', e => {
  if (!idrag) return;
  if (!idrag.moved && Math.hypot(e.clientX - idrag.sx, e.clientY - idrag.sy) > 6) {
    idrag.moved = true;
    const g = document.createElement('div');
    g.className = 'ighost';
    g.textContent = ITEMS[G.bag[idrag.i]].i;
    OFFICE_ROOT.append(g);
    idrag.el = g;
    sfx('pick');
  }
  if (idrag.el) {
    idrag.el.style.left = e.clientX + 'px';
    idrag.el.style.top = e.clientY + 'px';
    const [lx, ly] = loc(e, true);
    itemHover = hit(lx, ly);
  }
});
document.addEventListener('pointerup', e => {
  if (!idrag) return;
  const d = idrag;
  idrag = null;
  if (d.el) d.el.remove();
  itemHover = null;
  if (!d.moved) {
    selItem = selItem === d.i ? null : d.i;
    sfx('click');
    renderBag();
    return;
  }
  const r = cv.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
  const [lx, ly] = loc(e, true);
  equipAt(d.i, hit(lx, ly));
});
