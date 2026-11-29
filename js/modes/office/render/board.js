'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- render: canvas HUD (#cv), texture sàn theo theme, bố cục, vòng lặp frame ----------
   Sân, nhân vật và hiệu ứng vẽ bằng Three.js (js/render3d/*). #cv là lớp HUD 2D trong suốt phía trên.
   bg = bản vẽ mặt bàn theo theme (dùng làm texture bàn 3D, nền sảnh, ảnh thu nhỏ theme). */
const cv = $('#cv'),
  ctx = cv.getContext('2d');
// Bearbrick: độ phân giải riêng của #cv = cỡ hiển thị thật × devicePixelRatio (fit() tính lại), để chữ HUD/bong bóng
// không bị co giãn nhòe khi khung sân nhỏ hơn hay lớn hơn kích thước logic TW×TH. Vẽ vẫn theo toạ độ logic.
let CVR = DPR;
function sizeCv() {
  cv.width = Math.round(TW * CVR);
  cv.height = Math.round(TH * CVR);
}
sizeCv();
const bg = document.createElement('canvas');
/* hạt stud: bóng đổ + vệt sáng, phủ đều vùng (x, y, w, h) với bước 'step' */
function paintStuds(b, x0, y0, w, h, step, r) {
  for (let y = y0 + step / 2; y < y0 + h; y += step)
    for (let x = x0 + step / 2; x < x0 + w; x += step) {
      b.fillStyle = 'rgba(0,0,0,.10)';
      b.beginPath();
      b.arc(x + 1.2, y + 1.6, r, 0, 7);
      b.fill();
      b.fillStyle = 'rgba(255,255,255,.13)';
      b.beginPath();
      b.arc(x - 0.6, y - 0.8, r, 0, 7);
      b.fill();
    }
}
function paintBG(cnv, k, dpr) {
  const T = THEMES[k] || THEMES.go;
  cnv.width = BW * dpr;
  cnv.height = CH * dpr;
  const b = cnv.getContext('2d');
  b.setTransform(dpr, 0, 0, dpr, 0, 0);
  const Rn = seeded(11);
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const e = y < 4,
        alt = (x + y) % 2,
        X = x * CELL,
        Y = y * CELL;
      b.fillStyle = (e ? T.e : T.m)[alt];
      b.fillRect(X, Y, CELL, CELL);
      b.strokeStyle = T.deco === 'grid' ? 'rgba(56,224,255,.22)' : 'rgba(60,40,20,.10)';
      b.lineWidth = 1;
      b.strokeRect(X + 0.5, Y + 0.5, CELL - 1, CELL - 1);
      if (T.deco === 'plank') {
        b.fillStyle = 'rgba(60,40,20,.06)';
        for (let q = 0; q < 4; q++) b.fillRect(X + 8 + q * 16, Y + 6, 1, CELL - 12);
      }
      if (T.deco === 'crack' && Rn() < 0.35) {
        b.strokeStyle = 'rgba(40,40,40,.35)';
        b.lineWidth = 1.5;
        b.beginPath();
        let px = X + 10 + Rn() * 50,
          py = Y + 10 + Rn() * 50;
        b.moveTo(px, py);
        for (let q = 0; q < 4; q++) {
          px += (Rn() - 0.5) * 24;
          py += (Rn() - 0.3) * 18;
          b.lineTo(px, py);
        }
        b.stroke();
      }
      if (T.deco === 'cross' && (x + y) % 3 === 0) {
        b.fillStyle = 'rgba(18,165,165,.22)';
        b.fillRect(X + CELL / 2 - 3, Y + CELL / 2 - 10, 6, 20);
        b.fillRect(X + CELL / 2 - 10, Y + CELL / 2 - 3, 20, 6);
      }
      if (T.deco === 'grid') {
        b.fillStyle = 'rgba(56,224,255,.5)';
        [
          [6, 6],
          [CELL - 6, 6],
          [6, CELL - 6],
          [CELL - 6, CELL - 6],
        ].forEach(([a, c]) => b.fillRect(X + a - 1, Y + c - 1, 2, 2));
        if (Rn() < 0.25) {
          b.fillStyle = 'rgba(123,92,240,.25)';
          b.fillRect(X + 12, Y + CELL / 2 - 2, CELL - 24, 4);
        }
      }
      if (T.deco === 'glass') {
        b.fillStyle = 'rgba(255,255,255,.35)';
        b.beginPath();
        b.moveTo(X + 10, Y + CELL);
        b.lineTo(X + 22, Y + CELL);
        b.lineTo(X + CELL - 8, Y + 10);
        b.lineTo(X + CELL - 20, Y + 10);
        b.closePath();
        b.fill();
      }
      if (T.deco === 'flower' && Rn() < 0.3) {
        b.fillStyle = 'rgba(255,214,77,.35)';
        b.font = '16px sans-serif';
        b.textAlign = 'center';
        b.fillText('✿', X + CELL / 2, Y + CELL / 2 + 6);
      }
    }
  if (T.deco === 'chalk') {
    b.strokeStyle = 'rgba(255,255,255,.45)';
    b.lineWidth = 3;
    b.strokeRect(8, 8, BW - 16, BH - 16);
    b.beginPath();
    b.arc(BW / 2, BH / 2, 54, 0, 7);
    b.stroke();
    b.strokeRect(BW / 2 - 90, 8, 180, 60);
    b.strokeRect(BW / 2 - 90, BH - 68, 180, 60);
  }
  for (let x = 0; x < BW; x += 16) {
    b.fillStyle = T.tape[(x / 16) % 2];
    b.beginPath();
    b.moveTo(x, BH / 2 - 4);
    b.lineTo(x + 16, BH / 2 - 4);
    b.lineTo(x + 8, BH / 2 + 4);
    b.lineTo(x - 8, BH / 2 + 4);
    b.closePath();
    b.fill();
  }
  // Bearbrick: hạt stud kiểu Roblox (4×4 mỗi ô) — dùng cho mặt bàn 3D, nền sảnh cờ, ảnh thu nhỏ giao diện
  paintStuds(b, 0, 0, BW, BH, 18, 5.2);
  b.fillStyle = T.bench[0];
  b.fillRect(0, BH, BW, CH - BH);
  b.fillStyle = T.bench[1];
  b.fillRect(0, BENCHY - 4, BW, SLOT + 10);
  for (let i = 0; i < 10; i++) {
    const x = i * SLOT;
    b.fillStyle = '#3b3b44';
    b.beginPath();
    b.roundRect(x + 7, BENCHY + 6, SLOT - 14, 12, 4);
    b.fill();
    b.fillStyle = '#4a4a55';
    b.beginPath();
    b.roundRect(x + 5, BENCHY + SLOT - 22, SLOT - 10, 12, 4);
    b.fill();
    b.fillStyle = '#2a2a30';
    b.fillRect(x + SLOT / 2 - 2, BENCHY + SLOT - 10, 4, 10);
  }
}
/* màu + hoạ tiết sàn nhà quanh bàn theo theme (đồ vật 3D: B3.PROPS trong render3d/board3d.js) */
const DECO = {
  go: { gr: ['#7a5a32', '#86653a'], pat: 'plank' },
  ct: { gr: ['#8f7550', '#9b805a'], pat: 'gravel' },
  bv: { gr: ['#bcd9d6', '#c9e2df'], pat: 'tile' },
  nh: { gr: ['#3a2a22', '#4a362b'], pat: 'check' },
  sv: { gr: ['#090d1e', '#0e1430'], pat: 'cable' },
  tr: { gr: ['#2c6339', '#33703f'], pat: 'grass' },
  kinh: { gr: ['#8399ab', '#91a6b7'], pat: 'pave' },
  tet: { gr: ['#6e0a17', '#7c0c1b'], pat: 'gold' },
};
function drawBG() {
  paintBG(bg, P.equip.theme, DPR);
  if (window.R3D && R3D.ready) R3D.themeChanged();
}
function setPad(px, pt) {
  if (px === PX && pt === PT) return;
  PX = px;
  PT = pt;
  TW = BW + PX * 2;
  TH = CH + PT;
  sizeCv();
}
drawBG();
/* Bearbrick, màn rộng (≥1101×620): cột trái = Tộc hệ/Thống kê (tab) + Xếp hạng & Nhật ký (#side);
   cột phải = khay shop + Hồ sơ nhân sự. Màn hẹp: trả #shop về dưới sân, #side về drawer phải như bản gốc. */
function placeWide(on) {
  const sh = $('#shop'),
    side = $('#side'),
    prof = $('#prof'),
    rc = $('#rightcol');
  if (on) {
    if (sh.parentNode !== rc) rc.insertBefore(sh, prof);
    if (side.parentNode !== $('#leftcol')) $('#leftcol').append(side);
  } else {
    if (sh.parentNode === rc) $('.stage').append(sh);
    if (side.parentNode !== rc) rc.insertBefore(side, prof);
  }
}
function fit() {
  {
    const nw = innerWidth <= 760;
    setPad(nw ? 30 : 56, nw ? 38 : 60);
  }
  const full = matchMedia('(min-width:1101px) and (min-height:620px)').matches;
  placeWide(full);
  const c = $('.center'),
    W = c.clientWidth,
    ban = $('.bhead').offsetHeight + 10;
  let cw;
  const sh = $('#shop');
  sh.style.maxHeight = '';
  OFFICE_ROOT.classList.add('measuring');
  if (full) {
    // Bearbrick: màn rộng — sân đứng một mình ở cột giữa (hai cột bên rộng bằng nhau nên sân nằm giữa màn)
    c.classList.remove('side');
    cw = Math.min(W, ((c.clientHeight - ban - 30) * TW) / TH);
  } else {
    c.classList.remove('side');
    const avail = innerWidth > 760 ? innerHeight - $('.top').offsetHeight - $('#shop').offsetHeight - ban - 40 : 9999;
    cw = Math.min(W, Math.max((avail * TW) / TH, 420));
  }
  OFFICE_ROOT.classList.remove('measuring');
  cw = Math.max(260, Math.floor(cw));
  cv.style.width = cw + 'px';
  cv.style.height = (cw * TH) / TW + 'px';
  const r = Math.min(3, Math.max(0.75, (cw / TW) * (window.devicePixelRatio || 1)));
  if (Math.abs(r - CVR) > 0.01) {
    CVR = r;
    sizeCv();
  }
  // nút "Vào ca!" / tốc độ: góc trên-phải sân, không che bàn cờ
  const gb = $('#goBtn');
  if (gb.classList.contains('spd')) {
    gb.style.left = cv.offsetLeft + cw - gb.offsetWidth - 8 + 'px';
    gb.style.top = cv.offsetTop + 8 + 'px';
  } else {
    gb.style.left = cv.offsetLeft + cw - gb.offsetWidth / 2 - 12 + 'px';
    gb.style.top = cv.offsetTop + gb.offsetHeight / 2 + 14 + 'px';
  }
  if (window.R3D && R3D.ready) R3D.resize();
}
const SC = ['', '#c98a4b', '#cfd8e3', '#ffd21f'];
let NOW = 0,
  hoverD = null,
  hoverT = null,
  PGOLD = null;
/* Huy hiệu tộc hệ dưới chân tướng: ô màu (vuông bo góc = ngành, tròn = vai trò) + emoji của tộc hệ.
   Đang kích mốc: viền huy chương phát sáng + vệt sáng lướt; chưa kích: xám mờ. */
function mark(shape, x, y, s, c, t, k) {
  const mi = medalI(k, t),
    r = s / 2,
    path = () => {
      ctx.beginPath();
      if (shape === 'sq') ctx.roundRect(x - r, y - r, s, s, s * 0.22);
      else ctx.arc(x, y, r, 0, 7);
    };
  ctx.save();
  if (mi < 0) {
    ctx.globalAlpha *= 0.8;
    path();
    ctx.fillStyle = '#6f6a60';
    ctx.fill();
    ctx.strokeStyle = c;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else {
    const m = MEDAL[mi],
      p = 0.5 + 0.5 * Math.sin(NOW * 5 + x * 0.05);
    ctx.shadowColor = m;
    ctx.shadowBlur = (6 + mi * 4) * (0.6 + p * 0.8);
    path();
    ctx.strokeStyle = m;
    ctx.lineWidth = 3.5 + mi;
    ctx.stroke();
    ctx.shadowBlur = 0;
    path();
    ctx.fillStyle = c;
    ctx.fill();
    ctx.strokeStyle = '#1b1a17';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.save();
    path();
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    const sx = x - s + ((NOW * (1 + mi) * 0.9 + x * 0.01) % 1.6) * s * 1.6;
    ctx.beginPath();
    ctx.moveTo(sx, y - s);
    ctx.lineTo(sx + 3, y - s);
    ctx.lineTo(sx - s * 0.6 + 3, y + s);
    ctx.lineTo(sx - s * 0.6, y + s);
    ctx.fill();
    ctx.restore();
    if (mi === 2) {
      ctx.fillStyle = '#fff6b8';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 2; i++) {
        const a = NOW * 4 + i * Math.PI;
        ctx.fillText('✦', x + Math.cos(a) * s * 0.85, y + Math.sin(a) * s * 0.75);
      }
    }
  }
  if (mi < 0) ctx.globalAlpha *= 0.7;
  ctx.font = `${Math.round(s * 0.66)}px ${EMO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(TR[k].e, x, y + s * 0.04);
  ctx.restore();
}
function seeded(s) {
  return () => {
    s = (s * 16807 + 7) % 2147483647;
    return s / 2147483647;
  };
}
/* chữ bay (sát thương, hồi máu...) và con dấu, vẽ tại toạ độ màn hình (x, y) đã chiếu từ 3D */
function hudText(e, k) {
  ctx.save();
  ctx.globalAlpha = 1 - k * k;
  const sc = e.huge ? (k < 0.12 ? 1.6 - 5 * k : 1) : 1;
  ctx.font = `${e.big || e.huge ? 900 : 700} ${Math.round((e.huge ? 22 : e.big ? 15 : 13) * sc)}px Inter,sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#1b1a17';
  const y = e.y - k * 28;
  ctx.strokeText(e.s, e.x, y);
  ctx.fillStyle = e.c;
  ctx.fillText(e.s, e.x, y);
  ctx.restore();
}
function hudStamp(e, k) {
  const s = k < 0.15 ? 2.4 - 1.4 * (k / 0.15) : 1;
  ctx.save();
  ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
  ctx.translate(e.x, e.y);
  ctx.rotate(e.rot);
  ctx.scale(s, s);
  ctx.font = `900 ${e.sz}px Inter,sans-serif`;
  const w = ctx.measureText(e.s).width + 20,
    h = e.sz + 12;
  ctx.fillStyle = 'rgba(255,253,245,.92)';
  ctx.strokeStyle = e.c;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = e.c;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(e.s, 0, 1);
  ctx.restore();
}
function drawCut(c, dt) {
  c.t += dt;
  const k = c.t / c.d2;
  if (k >= 1) {
    C.cut = null;
    return;
  }
  if (c.combo) {
    const sl = Math.min(1, k / 0.15),
      h = 70,
      y = (c.side ? BH * 0.25 : BH * 0.75) - h / 2,
      w = BW;
    ctx.save();
    ctx.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1;
    ctx.fillStyle = 'rgba(10,10,20,.75)';
    ctx.fillRect(0, y - 6, w, h + 12);
    ctx.fillStyle = c.c;
    ctx.fillRect(0, y, w * sl, h);
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    for (let i = 0; i < 8; i++) ctx.fillRect((NOW * 400 + i * 70) % w, y + 6 + i * 8, 50, 2);
    const s = h * 1.25;
    ctx.drawImage(sprite(c.a, c.sa), -s * 0.1 + (1 - sl) * -120, y - 22, s, s);
    ctx.drawImage(sprite(c.b, c.sb), w - s * 0.9 + (1 - sl) * 120, y - 22, s, s);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(0,0,0,.55)';
    ctx.lineWidth = 4;
    ctx.font = '800 12px Inter,sans-serif';
    const cbt =
      (c.side ? L('ĐỐI THỦ · ', 'ENEMY · ') : L('BÊN TA · ', 'ALLY · ')) +
      L('CHIÊU KẾT HỢP · ', 'COMBO · ') +
      TR[c.k].n.toUpperCase();
    ctx.fillStyle = c.side ? '#d7262e' : '#1f4fd1';
    ctx.fillRect(0, y, 8, h);
    ctx.fillRect(w - 8, y, 8, h);
    ctx.fillStyle = '#fff';
    ctx.strokeText(cbt, w / 2, y + 16);
    ctx.fillText(cbt, w / 2, y + 16);
    ctx.font = '900 26px Inter,sans-serif';
    ctx.strokeText(c.s, w / 2, y + 44);
    ctx.fillStyle = '#ffd84d';
    ctx.fillText(c.s, w / 2, y + 44);
    ctx.restore();
    return;
  }
  const sl = Math.min(1, k / 0.15),
    big = c.d.cost >= 4,
    h = big ? 52 : 40,
    y = c.side ? BH * 0.27 - h / 2 : BH * 0.73 - h / 2,
    w = BW * 0.86,
    x = c.side ? BW - w * sl : -w + w * sl;
  ctx.save();
  ctx.globalAlpha = (k > 0.8 ? (1 - k) / 0.2 : 1) * 0.86;
  ctx.fillStyle = c.c;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - 16, y + h);
  ctx.lineTo(x - 16, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  for (let i = 0; i < 5; i++) ctx.fillRect(x + ((NOW * 300 + i * 90) % w), y + 4, 40, 2);
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.fillRect(x, y + h - 5, w, 5);
  const sx = c.side ? x + 8 : x + w - h * 1.3;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y - 14, w, h + 14);
  ctx.clip();
  ctx.drawImage(sprite(c.d, c.skin || ''), sx, y - 14, h * 1.3, h * 1.3);
  ctx.restore();
  ctx.font = `800 ${big ? 18 : 15}px Inter,sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = 'rgba(0,0,0,.5)';
  ctx.lineWidth = 3.5;
  const tx = c.side ? x + h * 1.4 + 6 : x + 18,
    txt = `${c.s}`;
  ctx.strokeText(txt, tx, y + h / 2 - 7);
  ctx.fillText(txt, tx, y + h / 2 - 7);
  ctx.font = '700 12px Inter,sans-serif';
  const sub = `${c.d.n} ${'★'.repeat(c.star)}`;
  ctx.strokeText(sub, tx, y + h / 2 + 11);
  ctx.fillText(sub, tx, y + h / 2 + 11);
  ctx.restore();
}
const isSel = (a, i) => sel && sel.a === a && sel.i === i;
let last = performance.now(),
  lastStat = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  NOW = now / 1000;
  // chế độ cờ đang đóng: vòng lặp chỉ chờ, không cập nhật hay vẽ gì (game chính đang chạy)
  if (!OFFICE.active) {
    requestAnimationFrame(frame);
    return;
  }
  if (inLobby()) {
    drawLobby(dt);
    requestAnimationFrame(frame);
    return;
  }
  if (C && !C.over) {
    for (let k = 0; k < speed; k++) update(dt);
  }
  if (R3D.ok) R3D.frame(dt);
  frameStatus(now);
  requestAnimationFrame(frame);
}
/* Cập nhật vòng đời hiệu ứng (C.fx) — dùng chung cho 2D và 3D. draw(e, k) vẽ từng hiệu ứng còn sống. */
function tickFx(dt, draw) {
  const sdt = dt * speed;
  C.fx = C.fx.filter(e => {
    e.t += sdt;
    if (e.t < 0) return true;
    const k = e.t / e.d;
    if (k >= 1) return false;
    if (e.k === 'part') {
      e.x += e.vx * sdt;
      e.y += e.vy * sdt;
      e.vy += e.g * sdt;
    }
    draw(e, k);
    return true;
  });
  return sdt;
}
function frameStatus(now) {
  if (C && !C.over) {
    $('#banner').classList.toggle('dl', !!C.dl);
    $('#banner').textContent =
      `${C.dl ? L('DEADLINE! Sát thương +50%', 'DEADLINE! Damage +50%') : C.t >= 38 ? L(`Deadline sau ${Math.ceil(45 - C.t)}s`, `Deadline in ${Math.ceil(45 - C.t)}s`) : L('Đang làm việc', 'Working')} · ${Math.max(0, Math.ceil(60 - C.t))}s · ${C.f.filter(f => f.alive && !f.side).length} vs ${C.f.filter(f => f.alive && f.side).length}`;
    if (now - lastStat > 300) {
      lastStat = now;
      renderStats();
      renderPower();
    }
  }
}
