'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- Three.js: lớp HUD 2D vẽ trên #cv theo vị trí chiếu của tướng 3D ---------- */
const H3 = {};
const _h1 = new THREE.Vector3();
H3.units = function () {
  const list = [];
  U3.views.forEach(v => {
    if (v.dying || !v.hud) return;
    const w = v.hud;
    _h1.copy(v.g.position);
    const [fx, fy, fz] = R3D.toScreen(_h1);
    _h1.y += 1.12 * v.scale + 0.08;
    const [hx, hy] = R3D.toScreen(_h1);
    list.push({ v, w, fx, fy, hx, hy, fz });
  });
  list.sort((a, b) => b.fz - a.fz);
  const PC = C ? null : counts(boardDefs());
  list.forEach(({ v, w, fx, fy, hx, hy }) => {
    const d = w.d,
      f = w.f,
      s = w.bench ? 0.72 : 1,
      alpha = w.alpha ?? 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    // sao + huy hiệu tộc hệ dưới chân
    const ty = fy + 12 * s,
      off = (w.star * 5 + 14) * s;
    ctx.font = `bold ${Math.round(12 * s + 1)}px Inter,sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1b1a17';
    const st = '★'.repeat(w.star);
    ctx.strokeText(st, fx, ty);
    ctx.fillStyle = SC[w.star];
    ctx.fillText(st, fx, ty);
    if (!f && !w.drag) {
      const tg = w.bench || w.side ? -1 : w.tg,
        tr = w.bench || w.side ? -1 : tierOf(d.r, PC[d.r] || 0);
      if (d.g) mark('sq', fx - off, ty, (tg >= 0 ? 21 : 18) * s, TR[d.g].c, tg, d.g);
      mark('tri', fx + off, ty, (tr >= 0 ? 21 : 18) * s, TR[d.r].c, tr, d.r);
    }
    // vật phẩm
    const its = f ? f.items : w.u ? w.u.items : w.foe ? w.foe.items : null;
    if (its && its.length)
      its.forEach((id, i) => {
        const ix = hx - 30 * s,
          iy = hy + 14 * s + i * 13 * s;
        ctx.fillStyle = 'rgba(27,23,18,.85)';
        ctx.beginPath();
        ctx.arc(ix, iy, 7 * s, 0, 7);
        ctx.fill();
        ctx.strokeStyle = '#ffd84d';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.font = `${Math.round(9 * s)}px ${EMO}`;
        ctx.fillText(ITEMS[id] ? ITEMS[id].i : '', ix, iy + 0.5);
      });
    // thanh máu / năng lượng / niệm chú
    if (f) {
      const W = 46,
        x = hx - W / 2,
        y = hy - 4,
        mana = f.skill ? f.mana / f.maxMana : null;
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.fillRect(x - 1, y - 1, W + 2, mana != null ? 11 : 8);
      ctx.fillStyle = f.side ? '#e03131' : '#2f6bff';
      ctx.fillRect(x, y, (W * f.hp) / f.maxHp, 6);
      if (f.shield > 0) {
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.fillRect(
          x + W * Math.min(1, f.hp / f.maxHp),
          y,
          Math.min(W * (1 - f.hp / f.maxHp) + 2, (W * f.shield) / f.maxHp),
          6,
        );
      }
      ctx.fillStyle = 'rgba(255,255,255,.25)';
      for (let k = 1; k < f.maxHp / 250; k++) ctx.fillRect(x + (W * k * 250) / f.maxHp, y, 1, 6);
      if (mana != null) {
        ctx.fillStyle = 'rgba(0,0,0,.35)';
        ctx.fillRect(x, y + 7, W, 3.5);
        ctx.fillStyle = mana >= 1 ? (Math.floor(NOW * 8) % 2 ? '#ffffff' : '#7fe8ff') : '#2bb6f0';
        ctx.fillRect(x, y + 7, W * Math.min(1, mana), 3.5);
      }
      if (f.casting) {
        const cw = 56,
          c0 = hx - cw / 2,
          cy0 = y - 12,
          p = f.casting.t / f.casting.ct;
        ctx.fillStyle = 'rgba(0,0,0,.65)';
        ctx.beginPath();
        ctx.roundRect(c0 - 2, cy0 - 2, cw + 4, 9, 4);
        ctx.fill();
        const g = ctx.createLinearGradient(c0, 0, c0 + cw, 0);
        g.addColorStop(0, '#ffd84d');
        g.addColorStop(1, '#ffffff');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(c0, cy0, cw * Math.min(1, p), 5, 2);
        ctx.fill();
      }
    }
    ctx.restore();
  });
};
H3.preview = function () {
  const x = TW / 2,
    y = 40;
  const s =
    G.round <= 3
      ? L('Khách hàng sắp tới (xem trước)', 'Incoming clients (preview)')
      : L('Đội hình đối thủ (xem trước)', 'Opponent lineup (preview)');
  ctx.save();
  ctx.font = '800 13px Inter,sans-serif';
  const w = ctx.measureText(s).width + 20;
  ctx.fillStyle = 'rgba(27,23,18,.78)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 30, w, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#ffd84d';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y - 18.5);
  ctx.restore();
};
