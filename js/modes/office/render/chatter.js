'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- chat bubbles on board + lobby scene + skin preview ---------- */
let LOB = null,
  SKH = null;
let CHAT = null,
  CHATN = 3;
/* Bearbrick: khi một trong hai người nói là tướng Văn phòng (người rắn), ~70% lần dùng thoại buôn chuyện mua sắm */
const talkLine = (...ids) => (ids.some(id => UD[id] && UD[id].g === 'vp') && Math.random() < 0.7 ? rnd(TALK_VP) : rnd(TALK));
const chatUnitId = o => (G[o.a][o.i] || {}).id;
function chatPos(o) {
  if (o.f) return o.f.alive ? [o.f.px, o.f.py - 44] : null;
  const u = G[o.a][o.i];
  if (!u || u.uid !== o.uid) return null;
  return o.a === 'board'
    ? [cx(o.i % 7), cy(Math.floor(o.i / 7)) - 42]
    : [o.i * SLOT + SLOT / 2, BENCHY + SLOT / 2 - 30];
}
/* Thoại chỉ xuất hiện lúc chuẩn bị. Trong trận đấu không hiện bong bóng thoại (FIGHT giữ lại để dùng sau).
   xy(x, y) đổi toạ độ bàn cờ sang toạ độ vẽ: 2D giữ nguyên, 3D chiếu lên màn hình (R3D). */
function drawChat(dt, xy = (x, y) => [x, y]) {
  if (C) {
    CHAT = null;
    return;
  } else {
    if (CHAT && CHAT.f) CHAT = null;
    if (!CHAT && NOW > CHATN && !drag) {
      const L2 = [];
      G.board.forEach((u, i) => {
        if (u && i >= 28) L2.push({ a: 'board', i, uid: u.uid, x: i % 7, y: Math.floor(i / 7) });
      });
      G.bench.forEach((u, i) => {
        if (u) L2.push({ a: 'bench', i, uid: u.uid, x: i * 0.7, y: 9 });
      });
      if (L2.length > 1) {
        const pr = [];
        for (let i = 0; i < L2.length; i++)
          for (let j = i + 1; j < L2.length; j++)
            pr.push([L2[i], L2[j], (L2[i].x - L2[j].x) ** 2 + (L2[i].y - L2[j].y) ** 2]);
        pr.sort((p, q) => p[2] - q[2]);
        const p = rnd(pr.slice(0, 4));
        const [a, b] = p[0].x <= p[1].x ? [p[0], p[1]] : [p[1], p[0]];
        CHAT = { a, b, line: talkLine(chatUnitId(a), chatUnitId(b)), t: NOW };
      }
      CHATN = NOW + 14.5;
    }
  }
  if (!CHAT) return;
  const e = NOW - CHAT.t,
    l = CHAT.line,
    pa = chatPos(CHAT.a),
    pb = CHAT.b && chatPos(CHAT.b);
  if (e > 4.6 || !pa) {
    CHAT = null;
    return;
  }
  // khung sân hiển thị nhỏ hơn kích thước logic thì phóng chữ bù lại (tối đa 1,6 lần) để bong bóng vẫn đọc được
  const fs = 15 * Math.min(1.6, Math.max(1, TW / (cv.clientWidth || TW))),
    sd = pb && Math.abs(pa[0] - pb[0]) < 150,
    qa = xy(clamp(pa[0], 40, BW - 40), pa[1]),
    qb = pb && xy(clamp(pb[0], 40, BW - 40), pb[1]);
  if (e < 3.6) bubble(ctx, qa[0], qa[1], L(l[0], l[2]), pb && sd ? (pa[0] <= pb[0] ? -1 : 1) : 0, fs);
  // hai người đứng gần nhau mà cả hai bong bóng cùng hiện: câu đáp xếp lên trên câu hỏi, không đè chữ
  const lift = sd && e < 3.6 ? fs * 2.6 : 0;
  if (pb && e > 1.4 && e < 4.4) bubble(ctx, qb[0], qb[1] - lift, L(l[1], l[3]), sd ? (pb[0] < pa[0] ? -1 : 1) : 0, fs);
}
function lobActors(w) {
  const n = Math.min(7, Math.max(3, Math.floor(w / 130)));
  if (!LINE) {
    const top = Object.entries(P.pick || {})
      .filter(([id]) => UD[id] && !UD[id].creep)
      .sort((a, b) => b[1] - a[1])
      .map(x => x[0]);
    const eq = Object.keys(P.equip.skins).filter(id => UD[id]);
    const rest = U.map(u => u.id)
      .filter(id => !top.includes(id) && !eq.includes(id))
      .sort(() => Math.random() - 0.5);
    LINE = [...new Set([...eq, ...top, ...rest])].slice(0, 7);
  }
  if (!LOB || LOB.n !== n || LOB.line !== LINE) {
    LOB = {
      n,
      line: LINE,
      a: LINE.slice(0, n).map((id, i) => ({
        id,
        home: (i + 1) / (n + 1),
        x: (i + 1) / (n + 1),
        tx: null,
        face: 1,
        say: null,
      })),
      ev: NOW + 2.5,
      talk: null,
    };
  }
  return LOB;
}
function bubble(x, px, py, txt, sd = 0, fs = 13, bgc = '#fffdf5') {
  x.save();
  // Bearbrick: câu dài thì thu nhỏ cỡ chữ (không ép ngang bằng maxWidth làm méo chữ);
  // bong bóng giữ trong khung #cv (mép canvas cắt mất chữ khi tướng đứng sát biên), đuôi vẫn chỉ vào người nói
  const MAXW = fs * 15;
  x.font = `800 ${fs}px Inter,sans-serif`;
  let tw = x.measureText(txt).width;
  if (tw + 18 > MAXW) {
    fs = Math.max(9, (fs * (MAXW - 18)) / tw);
    x.font = `800 ${fs}px Inter,sans-serif`;
    tw = x.measureText(txt).width;
  }
  const w = Math.min(MAXW, tw + 18),
    h = Math.max(22, fs * 2.15),
    lim = (v, a, b) => Math.max(a, Math.min(b, v)),
    T = x.getTransform(), // mép canvas tính trong toạ độ đang vẽ (có thể đã scale/translate; #cv hoặc sảnh)
    x0 = -T.e / (T.a || 1),
    x1 = (x.canvas.width - T.e) / (T.a || 1),
    bx = lim(px - w / 2 + sd * w * 0.38, x0 + 3, x1 - w - 3),
    by = Math.max(-T.f / (T.d || 1) + 3, py - h - 10);
  px = lim(px, bx + 12, bx + w - 12);
  x.fillStyle = bgc;
  x.strokeStyle = '#1b1a17';
  x.lineWidth = 2;
  x.beginPath();
  x.roundRect(bx, by, w, h, 10);
  x.fill();
  x.stroke();
  x.beginPath();
  x.moveTo(px - 6, by + h - 1);
  x.lineTo(px, by + h + 9);
  x.lineTo(px + 6, by + h - 1);
  x.fill();
  x.beginPath();
  x.moveTo(px - 6, by + h);
  x.lineTo(px, by + h + 9);
  x.lineTo(px + 6, by + h);
  x.stroke();
  x.fillStyle = '#1b1a17';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(txt, bx + w / 2, by + h / 2 + 1);
  x.restore();
}
/* Bearbrick: nền sảnh cờ = trời đêm theo giao diện sân (sao, mây khối) + mép đảo stud + sàn bàn cờ có stud.
   Vẽ một lần cho mỗi (giao diện, kích thước), rồi drawLobby chỉ chép lại. */
const LOBBG = { key: '', c: null };
function lobbyBackdrop(w, h) {
  const k = P.equip.theme,
    key = k + '|' + w + '|' + h + '|' + DPR;
  if (LOBBG.key === key) return LOBBG.c;
  LOBBG.key = key;
  const c = LOBBG.c || (LOBBG.c = document.createElement('canvas'));
  c.width = Math.round(w * DPR);
  c.height = Math.round(h * DPR);
  const x = c.getContext('2d'),
    D = DECO[k] || DECO.go,
    T = THEMES[k] || THEMES.go,
    hz = new THREE.Color(D.gr[0]).lerp(new THREE.Color('#3b5bdb'), 0.55),
    R = seeded(31),
    floorY = h * 0.5;
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = x.createLinearGradient(0, 0, 0, floorY);
  g.addColorStop(0, '#05070f');
  g.addColorStop(0.55, '#0b1230');
  g.addColorStop(1, '#' + hz.getHexString());
  x.fillStyle = g;
  x.fillRect(0, 0, w, floorY);
  x.fillStyle = 'rgba(224,242,254,.8)';
  for (let i = 0; i < 70; i++) x.fillRect(R() * w, R() * floorY * 0.8, R() < 0.2 ? 2 : 1.2, R() < 0.2 ? 2 : 1.2);
  // mây khối
  for (let i = 0; i < 5; i++) {
    const cx = R() * w,
      cy = floorY * (0.35 + R() * 0.45),
      s = 10 + R() * 10;
    x.fillStyle = `rgba(232,238,252,${0.55 + R() * 0.3})`;
    for (let j = 0; j < 3; j++) x.fillRect(cx + j * s * 1.6 - s * 2, cy - (j === 1 ? s * 0.6 : 0), s * 2, s);
  }
  // sàn: phần dưới của mặt bàn (đã có stud) phủ kín bề ngang
  const sc = Math.max(w / BW, (h - floorY) / (BH * 0.5));
  for (let ox = 0; ox < w; ox += BW * sc)
    x.drawImage(bg, 0, BH * 0.5 * DPR, BW * DPR, BH * 0.5 * DPR, ox, floorY, BW * sc, BH * 0.5 * sc);
  // mép đảo: dải khối màu ghế chờ có stud + bóng đổ xuống sàn
  x.fillStyle = T.bench[0];
  x.fillRect(0, floorY - 6, w, 12);
  x.fillStyle = T.bench[1];
  x.fillRect(0, floorY - 6, w, 4);
  paintStuds(x, 0, floorY - 7, w, 6, 14, 3);
  x.fillStyle = 'rgba(0,0,0,.18)';
  x.fillRect(0, floorY + 6, w, 6);
  return c;
}
function drawLobby(dt) {
  drawSkinAnim();
  const lc = $('#lcv');
  if (!lc) return;
  const w = lc.clientWidth,
    h = lc.clientHeight;
  if (!w) return;
  if (lc.width !== Math.round(w * DPR)) {
    lc.width = Math.round(w * DPR);
    lc.height = Math.round(h * DPR);
  }
  const x = lc.getContext('2d');
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  x.clearRect(0, 0, w, h);
  x.drawImage(lobbyBackdrop(w, h), 0, 0, w, h);
  const Lb = lobActors(w),
    A = Lb.a,
    sz = Math.min(140, h * 0.5, (w / (Lb.n + 1)) * 1.15),
    gy = h * 0.68;
  if (!Lb.talk && NOW > Lb.ev && A.length > 1) {
    let i = Math.floor(Math.random() * A.length),
      j = Math.floor(Math.random() * (A.length - 1));
    if (j >= i) j++;
    if (j < i) [i, j] = [j, i];
    const a = A[i],
      b = A[j],
      mid = Math.min(0.82, Math.max(0.18, (a.home + b.home) / 2 + (Math.random() - 0.5) * 0.25)),
      gp = Math.min(0.065, 70 / w);
    a.tx = mid - gp;
    b.tx = mid + gp;
    Lb.talk = { a, b, line: talkLine(a.id, b.id), st: 0, t: 0 };
    A.forEach(o => {
      if (o !== a && o !== b && Math.random() < 0.35)
        o.tx = Math.min(0.95, Math.max(0.05, o.home + (Math.random() - 0.5) * 0.12));
    });
  } else if (!Lb.talk)
    A.forEach(o => {
      if (o.tx == null && Math.abs(o.x - o.home) > 0.001 && Math.random() < dt * 0.4) o.tx = o.home;
    });
  A.forEach(o => {
    if (o.tx != null) {
      const d = o.tx - o.x,
        st = dt * 0.09;
      if (Math.abs(d) <= st) {
        o.x = o.tx;
        o.tx = null;
        o.walk = 0;
      } else {
        o.x += Math.sign(d) * st;
        o.face = Math.sign(d);
        o.walk = 1;
      }
    } else o.walk = 0;
  });
  const T = Lb.talk;
  if (T) {
    if (T.st === 0 && T.a.tx == null && T.b.tx == null) {
      T.st = 1;
      T.t = NOW;
      T.a.face = 1;
      T.b.face = -1;
      sfx('click');
    }
    if (T.st === 1) {
      const e = NOW - T.t,
        l = T.line;
      T.a.say = e < 4.2 ? L(l[0], l[2]) : null;
      T.b.say = e > 1.6 && e < 4.6 ? L(l[1], l[3]) : null;
      if (e > 4.8) {
        T.a.say = T.b.say = null;
        T.a.tx = T.a.home;
        T.b.tx = T.b.home;
        T.st = 2;
      }
    }
    if (T.st === 2 && T.a.tx == null && T.b.tx == null) {
      Lb.talk = null;
      Lb.ev = NOW + 2.5 + Math.random() * 3;
    }
  }
  [...A]
    .sort((p, q) => p.x - q.x)
    .forEach((o, i) => {
      const d = UD[o.id],
        px = o.x * w,
        bob = o.walk ? -Math.abs(Math.sin(NOW * 12)) * 6 : Math.sin(NOW * 3 + i) * 3,
        py = gy + bob,
        s = sprite(d, skinOf(d));
      x.fillStyle = 'rgba(0,0,0,.25)';
      x.beginPath();
      x.ellipse(px, gy + sz * 0.36, sz * 0.3, sz * 0.08, 0, 0, 7);
      x.fill();
      x.save();
      x.translate(px, py);
      x.scale(o.face < 0 ? -1 : 1, 1);
      x.drawImage(s, -sz / 2, -sz * 0.5, sz, sz);
      x.restore();
      if (o.say) bubble(x, px, py - sz * 0.42, o.say, T && o === T.a ? -1 : T && o === T.b ? 1 : 0);
    });
}
function drawSkinAnim() {
  if (!SKH) return;
  const { cv: c, d, k, t0 } = SKH;
  if (!c.isConnected) {
    SKH = null;
    return;
  }
  const W = c.clientWidth,
    H = c.clientHeight;
  if (c.width !== Math.round(W * DPR)) {
    c.width = Math.round(W * DPR);
    c.height = Math.round(H * DPR);
  }
  const x = c.getContext('2d');
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  x.clearRect(0, 0, W, H);
  const t = (NOW - t0) % 2.6,
    col = TR[d.g].c,
    sz = W * 0.62,
    ux = W * 0.34,
    uy = H * 0.6,
    dx = W * 0.8,
    dy = H * 0.62;
  x.fillStyle = '#2a2218';
  x.beginPath();
  x.roundRect(0, 0, W, H, 8);
  x.fill();
  x.fillStyle = col;
  x.globalAlpha = 0.25;
  x.beginPath();
  x.ellipse(W / 2, H * 0.82, W * 0.46, H * 0.1, 0, 0, 7);
  x.fill();
  x.globalAlpha = 1;
  const hit1 = t > 0.55 && t < 0.8,
    hit2 = t > 0.95 && t < 1.2,
    hit3 = t > 2 && t < 2.3,
    shk = hit1 || hit2 || hit3 ? (Math.random() - 0.5) * 5 : 0;
  x.fillStyle = '#8a7d63';
  x.strokeStyle = '#1b1a17';
  x.lineWidth = 2;
  x.beginPath();
  x.roundRect(dx - W * 0.08 + shk, dy - H * 0.28, W * 0.16, H * 0.42, 8);
  x.fill();
  x.stroke();
  x.font = `${Math.round(W * 0.09)}px ${EMO}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(hit1 || hit2 || hit3 ? '😵' : '😐', dx + shk, dy - H * 0.16);
  let lx = 0;
  if (t > 0.45 && t < 0.7) lx = Math.sin(((t - 0.45) / 0.25) * Math.PI) * W * 0.14;
  if (t > 0.85 && t < 1.1) lx = Math.sin(((t - 0.85) / 0.25) * Math.PI) * W * 0.14;
  const casting = t > 1.3 && t < 1.95;
  if (casting) {
    const p = (t - 1.3) / 0.65;
    x.save();
    x.globalAlpha = 0.7;
    const g = x.createRadialGradient(ux, uy - sz * 0.15, 4, ux, uy - sz * 0.15, sz * 0.6);
    g.addColorStop(0, 'rgba(255,255,255,.9)');
    g.addColorStop(0.5, col);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.beginPath();
    x.arc(ux, uy - sz * 0.15, sz * 0.6 * (0.6 + 0.4 * p), 0, 7);
    x.fill();
    x.restore();
    x.font = '900 12px Inter,sans-serif';
    const tw = x.measureText(d.skill.n).width + 14;
    x.fillStyle = 'rgba(27,23,18,.9)';
    x.beginPath();
    x.roundRect(ux - tw / 2, 8, tw, 20, 10);
    x.fill();
    x.fillStyle = '#ffd84d';
    x.textAlign = 'center';
    x.fillText(d.skill.n, ux, 19);
    x.fillStyle = 'rgba(0,0,0,.6)';
    x.fillRect(ux - 28, 32, 56, 6);
    x.fillStyle = '#ffd84d';
    x.fillRect(ux - 28, 32, 56 * p, 6);
  }
  x.save();
  x.translate(ux + lx, uy + (casting ? -4 : Math.sin(NOW * 6) * 2));
  x.drawImage(sprite(d, k), -sz / 2, -sz * 0.55, sz, sz);
  x.restore();
  if (hit1 || hit2) {
    const p = hit1 ? (t - 0.55) / 0.25 : (t - 0.95) / 0.25;
    x.save();
    x.globalAlpha = 1 - p;
    x.strokeStyle = col;
    x.lineWidth = 10 * (1 - p) + 2;
    x.lineCap = 'round';
    x.beginPath();
    x.arc(dx - 6, dy - H * 0.12, W * 0.1, -1.6 + p, 0.2 + p * 1.2);
    x.stroke();
    x.strokeStyle = '#fff';
    x.lineWidth = 3;
    x.stroke();
    x.font = `900 ${hit2 ? 18 : 15}px Inter,sans-serif`;
    x.lineWidth = 4;
    x.strokeStyle = '#1b1a17';
    const tx = hit2 ? L('Chí mạng!', 'Crit!') : '-' + Math.round(60 + d.cost * 25);
    x.strokeText(tx, dx, dy - H * 0.36 - p * 16);
    x.fillStyle = hit2 ? '#ff5a5f' : '#fff';
    x.fillText(tx, dx, dy - H * 0.36 - p * 16);
    x.restore();
  }
  if (t > 1.95 && t < 2.05 + 0.25) {
    const p = Math.min(1, (t - 1.95) / 0.12);
    x.font = `${Math.round(W * 0.1)}px ${EMO}`;
    x.fillText(d.prop, ux + (dx - ux) * p, uy - H * 0.2 - Math.sin(p * Math.PI) * H * 0.12);
  }
  if (hit3) {
    const p = (t - 2) / 0.3;
    x.save();
    x.globalAlpha = 1 - p;
    x.fillStyle = col;
    x.beginPath();
    x.arc(dx, dy - H * 0.1, W * 0.22 * p + 6, 0, 7);
    x.fill();
    x.strokeStyle = '#fff';
    x.lineWidth = 3;
    x.stroke();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.28;
      x.fillStyle = i % 2 ? '#ffd84d' : '#fff';
      x.beginPath();
      x.arc(dx + Math.cos(a) * W * 0.25 * p, dy - H * 0.1 + Math.sin(a) * W * 0.25 * p, 3, 0, 7);
      x.fill();
    }
    x.font = '900 20px Inter,sans-serif';
    x.lineWidth = 4;
    x.strokeStyle = '#1b1a17';
    const tx =
      '-' +
      Math.round(
        skillVal(
          d.skill,
          3,
          'v',
          Math.max(
            0,
            d.skill.fx.findIndex(e => e.v != null && e.t !== 'taunt'),
          ),
        ) || 300,
      );
    x.strokeText(tx, dx, dy - H * 0.38 - p * 18);
    x.fillStyle = '#ffd84d';
    x.fillText(tx, dx, dy - H * 0.38 - p * 18);
    x.restore();
  }
}
$('#lobby').addEventListener('mouseover', e => {
  const el = e.target.closest('.sk[data-sk]');
  if (!el || (SKH && SKH.el === el)) return;
  if (SKH) SKH.cv.remove();
  const [id, k] = el.dataset.sk.split('|'),
    img = el.querySelector('img'),
    c = document.createElement('canvas');
  c.className = 'skcv';
  c.style.width = img.offsetWidth + 'px';
  c.style.height = img.offsetHeight + 'px';
  c.style.left = img.offsetLeft + 'px';
  c.style.top = img.offsetTop + 'px';
  el.append(c);
  SKH = { el, cv: c, d: UD[id], k, t0: NOW };
});
$('#lobby').addEventListener('mouseout', e => {
  if (!SKH) return;
  const to = e.relatedTarget;
  if (to && SKH.el.contains(to)) return;
  if (e.target.closest('.sk') === SKH.el) {
    SKH.cv.remove();
    SKH = null;
  }
});
