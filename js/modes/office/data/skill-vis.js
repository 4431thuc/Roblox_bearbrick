'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* VIS[unitId](caster,target) => delay. Tuỳ chọn: tướng không có VIS dùng hiệu ứng mặc định. */
/* signature skill visuals: each returns the impact delay so damage lands with the picture */
const VIS = {
  thoho: f => {
    fx({ k: 'wall', f, c: '#c8553d', d: 1.6 });
    stampT(f.px, f.py - 64, L('XÂY TƯỜNG', 'WALL UP'), '#ff7a1a');
    sfx('build');
    return 0.2;
  },
  phuho: (f, t) => {
    arc(f, t, 'sack', 0.42, { h: 80, spin: 5 });
    later(0.42, () => {
      fx({ k: 'splat', x: t.px, y: t.py - 6, r: 30, c: 'rgba(150,150,150,.85)', d: 1, seed: Math.random() * 99 });
      burst(t.px, t.py - 10, '#b0b0b0', 18, 160, { up: 80, sz: 5, d: 0.7 });
      shake(5);
      sfx('boom');
    });
    return 0.42;
  },
  cotthep: (f, t) => {
    fx({ k: 'hoops', x: t.px, y: t.py - 14, r: CELL * 1.4, d: 0.9 });
    later(0.35, () => {
      burst(t.px, t.py - 14, '#ffb347', 20, 200, { sz: 3, d: 0.5 });
      sfx('clang');
    });
    return 0.35;
  },
  bim: (f, t) => {
    fx({ k: 'grid', x: t.px, y: t.py, r: CELL * 1.5, d: 1.2, seed: Math.random() * 99 });
    fx({ k: 'beam', x1: f.px, y1: f.py - 30, x2: t.px, y2: t.py - 20, c: '#38e0ff', d: 0.4 });
    stampT(t.px, t.py - 70, 'CLASH!', '#d7262e', 20, 0.4);
    sfx('scan');
    later(0.45, () => {
      burst(t.px, t.py, '#38e0ff', 24, 240, { sz: 3, d: 0.6 });
      sfx('boom');
    });
    return 0.45;
  },
  ketcau: f => {
    ALLY(f).forEach((a, i) => fx({ k: 'ibeam', f: a, d: 1.3, dl: i * 0.05 }));
    stampT(f.px, f.py - 64, L('ĐẠT TẢI TRỌNG', 'LOAD OK'), '#1f4fd1', 15);
    sfx('build');
    return 0.2;
  },
  chuthau: (f, t) => {
    fx({ k: 'dim', d: 1.2 });
    fall(t.px, t.py - 10, '🛢️', 72, 0.6);
    later(0.5, () => {
      fx({ k: 'splat', x: t.px, y: t.py, r: CELL * 2.3, c: 'rgba(140,140,140,.8)', d: 1.4, seed: Math.random() * 99 });
      fx({ k: 'wave', x: t.px, y: t.py, r: CELL * 2.5, c: '#9a9a9a', d: 0.6 });
      burst(t.px, t.py, '#c8c8c8', 40, 320, { up: 160, g: 500, sz: 6, d: 0.9 });
      shake(14);
      stampT(t.px, t.py - 80, L('ĐỔ BÊ TÔNG!', 'CONCRETE!'), '#ff7a1a', 22);
      sfx('boom');
      sfx('gong');
    });
    return 0.55;
  },
  yta: f => {
    const a = ALLY(f).reduce((p, q) => (q.hp / q.maxHp < p.hp / p.maxHp ? q : p));
    arc(f, a, '💉', 0.35, { h: 40, spin: 0 });
    later(0.35, () => {
      fx({ k: 'cross', x: a.px, y: a.py - 30, c: '#46d17a', sz: 34, d: 0.9 });
      fx({ k: 'pillar', x: a.px, y: a.py + 10, w: 46, c: 'rgba(70,209,122,.6)', d: 0.8 });
    });
    return 0.35;
  },
  duocsi: (f, t) => {
    arc(f, t, '💊', 0.38, { h: 70, spin: 14 });
    later(0.38, () => {
      burst(t.px, t.py - 30, '#9fc3ec', 8, 60, { glyph: ['Z', 'z'], g: -60, sz: 12, d: 1.4 });
      fx({ k: 'bubbles', x: t.px, y: t.py - 20, c: '#b7e3ff', d: 1.2 });
    });
    return 0.38;
  },
  bacsi: f => {
    fx({ k: 'ecg', x: BW / 2, y: f.side ? BH * 0.25 : BH * 0.75, w: BW * 0.9, c: '#46d17a', d: 1.2 });
    ALLY(f).forEach((a, i) => {
      fx({ k: 'cross', x: a.px, y: a.py - 30, c: '#46d17a', sz: 24, d: 0.9, dl: 0.15 + i * 0.04 });
    });
    sfx('beep');
    return 0.3;
  },
  phauthuat: (f, t) => {
    fx({ k: 'surg', x: t.px, y: t.py - 20, d: 0.7 });
    stampT(t.px, t.py - 66, L('MỔ!', 'SURGERY!'), '#d7262e', 22, 0.1);
    later(0.25, () => {
      burst(t.px, t.py - 20, '#ff3b30', 22, 220, { sz: 3, d: 0.6 });
      shake(7);
    });
    return 0.25;
  },
  gdbv: f => {
    fx({ k: 'siren', d: 1.4 });
    fx({ k: 'cross', x: f.px, y: f.py - 40, c: '#ff3b30', sz: 60, d: 1.2 });
    ALLY(f).forEach(a => fx({ k: 'pillar', x: a.px, y: a.py + 10, w: 50, c: 'rgba(70,209,122,.55)', d: 1, dl: 0.25 }));
    stampT(f.px, f.py - 90, L('CẤP CỨU!', 'EMERGENCY!'), '#d7262e', 20);
    sfx('siren');
    return 0.3;
  },
  phucvu: f => {
    fx({ k: 'orbit', f, glyph: '🍽️', n: 3, r: 30, sz: 20, d: 4 });
    fx({ k: 'swirl', f, c: '#ffb020', d: 4 });
    sfx('whoosh');
    return 0;
  },
  ruabat: (f, t) => {
    fx({ k: 'beam', x1: t.px, y1: t.py - 24, x2: f.px, y2: f.py - 24, c: '#7fd4ff', d: 0.5 });
    fx({ k: 'bubbles', x: t.px, y: t.py - 20, c: '#d8f3ff', d: 1, n: 12 });
    fx({ k: 'bubbles', x: f.px, y: f.py - 20, c: '#d8f3ff', d: 1, n: 6 });
    sfx('splash');
    return 0.15;
  },
  shipper: (f, t) => {
    fall(t.px, t.py - 20, '📦', 44, 0.45, 0.05);
    later(0.4, () => {
      burst(t.px, t.py - 10, '#c8a165', 16, 180, { up: 60, sz: 4, d: 0.5 });
      stampT(t.px, t.py - 66, L('GIAO TỚI!', 'DELIVERED!'), '#00a651', 17);
      shake(5);
      sfx('punch');
    });
    sfx('vroom');
    return 0.4;
  },
  daubep: (f, t) => {
    arc(f, t, '🍳', 0.3, { h: 40, spin: 10 });
    later(0.3, () => {
      fx({ k: 'wave', x: t.px, y: t.py, r: CELL * 1.5, c: '#ff7a1a', d: 0.6 });
      burst(t.px, t.py - 10, ['#ff7a1a', '#ffd21f', '#e8452c'][0], 30, 220, { up: 200, g: 200, sz: 5, d: 0.7 });
      burst(t.px, t.py - 10, '#ffd21f', 16, 160, { up: 220, g: 150, sz: 4, d: 0.8 });
      sfx('fire');
    });
    return 0.3;
  },
  beptruong: f => {
    fx({ k: 'dim', d: 0.9 });
    stampT(f.px, f.py - 64, L('MƯA DAO!', 'KNIFE RAIN!'), '#e8452c', 18);
    return 0;
  },
  sale: (f, t) => {
    fx({
      k: 'cone',
      x: f.px,
      y: f.py - 24,
      a: Math.atan2(t.py - f.py, t.px - f.px),
      len: Math.hypot(t.px - f.px, t.py - f.py),
      c: '#d4a72c',
      d: 0.6,
    });
    sfx('ring');
    later(0.3, () => {
      stampT(t.px, t.py - 60, L('CHỐT ĐƠN!', 'DEAL CLOSED!'), '#d4a72c', 18);
      burst(t.px, t.py - 24, '#ffd21f', 12, 160, { glyph: 'coin', up: 150, g: 400, sz: 5, d: 0.8 });
    });
    return 0.3;
  },
  marketing: (f, t) => {
    fx({
      k: 'cone',
      x: f.px,
      y: f.py - 24,
      a: Math.atan2(t.py - f.py, t.px - f.px),
      len: CELL * 3.5,
      c: '#ff4fa0',
      d: 0.8,
      wide: 1,
    });
    burst(f.px, f.py - 40, '#ff4fa0', 6, 90, { glyph: ['#viral', '#trend', 'LIKE', 'SHARE'], g: -30, sz: 10, d: 1.2 });
    sfx('ring');
    return 0.1;
  },
  ketoan: f => {
    ALLY(f).forEach((a, i) =>
      burst(a.px, a.py - 60, '#1b1a17', 3, 30, {
        glyph: ['1', '2', '+', '=', '%', '7'],
        g: 180,
        sz: 11,
        d: 0.7,
        dl: i * 0.05,
      }),
    );
    fx({ k: 'chart', x: f.px, y: f.py - 30, c: '#2e9e6a', d: 1 });
    stampT(f.px, f.py - 70, L('CÂN ĐỐI', 'BALANCED'), '#d4a72c', 16);
    sfx('cash');
    return 0.2;
  },
  tpkd: (f, t) => {
    fx({ k: 'chart', x: f.px, y: f.py - 30, c: '#2e9e6a', d: 1.1 });
    fx({ k: 'beam', x1: f.px, y1: f.py - 24, x2: t.px, y2: t.py - 24, c: '#d4a72c', d: 0.4 });
    stampT(t.px, t.py - 60, 'KPI ↑', '#d7262e', 20, 0.2);
    sfx('buff');
    return 0.3;
  },
  ceo: f => {
    fx({ k: 'dim', d: 1.2 });
    for (let i = 0; i < 18; i++)
      fall(Math.random() * BW, Math.random() * BH * 0.9 + 20, '💵', 22, 0.8, Math.random() * 0.6);
    stampT(BW / 2, f.side ? BH * 0.3 : BH * 0.7, 'SERIES A', '#d4a72c', 24);
    sfx('cash');
    sfx('gold');
    return 0.2;
  },
  intern: (f, t) => {
    fx({ k: 'arcText', x1: f.px, y1: f.py - 26, x2: t.px, y2: t.py - 24, s: 'Ctrl+V', c: '#2e9e6a', d: 0.4 });
    later(0.4, () => {
      fx({ k: 'matrix', x: t.px, y: t.py, r: CELL * 0.7, d: 0.8 });
      burst(t.px, t.py - 20, '#46ff7a', 14, 160, { sz: 3, d: 0.5 });
    });
    sfx('type');
    return 0.4;
  },
  tester: (f, t) => {
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * 6.28,
        r = 70 + Math.random() * 40,
        x = t.px + Math.cos(a) * r,
        y = t.py - 20 + Math.sin(a) * r;
      fx({
        k: 'part',
        x,
        y,
        vx: (t.px - x) / 0.35,
        vy: (t.py - 20 - y) / 0.35,
        g: 0,
        c: '#fff',
        sz: 16,
        d: 0.35,
        glyph: '🐞',
        emo: 1,
      });
    }
    later(0.35, () => {
      stampT(t.px, t.py - 62, 'BUG!', '#d7262e', 22);
      burst(t.px, t.py - 20, '#d7262e', 14, 160, { sz: 3, d: 0.4 });
    });
    sfx('swarm');
    return 0.35;
  },
  backend: (f, t) => {
    stampT(f.px, f.py - 64, L('DEPLOY T6 17:59', 'FRIDAY 17:59 DEPLOY'), '#7b5cf0', 14);
    later(0.45, () => {
      fx({ k: 'wave', x: t.px, y: t.py, r: CELL * 1.6, c: '#e8452c', d: 0.6 });
      burst(t.px, t.py - 10, '#ff7a1a', 28, 240, { up: 160, sz: 5, d: 0.7 });
      burst(t.px, t.py - 10, '#555', 14, 90, { g: -40, sz: 8, d: 1 });
      shake(8);
      sfx('boom');
    });
    sfx('type');
    return 0.45;
  },
  devops: f => {
    fx({ k: 'orbit', f, glyph: '☁️', n: 3, r: 32, sz: 22, d: 3 });
    fx({ k: 'ibeam', f, d: 1.2, c: '#7b5cf0' });
    stampT(f.px, f.py - 64, 'SCALE x3', '#7b5cf0', 17);
    sfx('shield');
    return 0.1;
  },
  hacker: (f, t) => {
    fx({ k: 'matrix', x: t.px, y: t.py, r: CELL * 2.5, d: 1.3 });
    fx({ k: 'glitch', d: 0.6 });
    stampT(t.px, t.py - 80, 'DDoS', '#2e9e6a', 24, 0.2);
    sfx('glitch');
    later(0.45, () => {
      burst(t.px, t.py, '#46ff7a', 30, 280, { sz: 3, d: 0.6 });
      sfx('boom');
    });
    return 0.45;
  },
  cto: f => {
    fx({ k: 'dim', d: 1.3 });
    stampT(f.px, f.py - 70, L('CHUYỂN ĐỔI SỐ', 'GO DIGITAL'), '#7b5cf0', 18);
    return 0.15;
  },
  baomau: (f, t) => {
    for (let i = 0; i < 6; i++)
      fx({
        k: 'arcText',
        x1: f.px,
        y1: f.py - 30,
        x2: t.px + (Math.random() * 30 - 15),
        y2: t.py - 30,
        s: rnd(['♪', '♫']),
        c: '#ff9ec7',
        d: 0.45,
        dl: i * 0.06,
      });
    icon(t.px, t.py - 60, '🌙', 30, 1.2, 0.4);
    later(0.45, () => burst(t.px, t.py - 30, '#ffd6e0', 8, 60, { glyph: ['Z', 'z'], g: -60, sz: 12, d: 1.4 }));
    sfx('lullaby');
    return 0.45;
  },
  theduc: f => {
    fx({ k: 'track', f, d: 1.2 });
    fx({ k: 'shout', x: f.px, y: f.py - 20, c: '#fff', d: 0.7 });
    stampT(f.px, f.py - 64, L('TUÝT!', 'TWEET!'), '#d7262e', 22);
    sfx('whistle');
    return 0.2;
  },
  giasu: (f, t) => {
    arc(f, t, '📖', 0.35, { h: 50, spin: 3 });
    fx({ k: 'beam', x1: f.px, y1: f.py - 24, x2: t.px, y2: t.py - 24, c: '#ffffff', d: 0.45, dl: 0.2 });
    later(0.35, () => {
      burst(t.px, t.py - 24, '#fff', 14, 150, { sz: 3, d: 0.5 });
      stampT(t.px, t.py - 60, L('HIỂU CHƯA?', 'GOT IT?'), '#a0703f', 15);
    });
    return 0.35;
  },
  chunhiem: f => {
    fx({ k: 'ruler', x: f.px, y: f.py - 10, side: f.side, d: 0.9 });
    later(0.28, () => {
      fx({ k: 'wave', x: f.px, y: f.py, r: CELL * 1.5, c: '#ffd21f', d: 0.5 });
      shake(7);
      sfx('punch');
      sfx('stun');
    });
    stampT(f.px, f.py - 64, L('TRẬT TỰ!', 'SILENCE!'), '#a0703f', 20);
    return 0.28;
  },
  giaosu: (f, t) => {
    fx({ k: 'dim', d: 1 });
    for (let i = 0; i < 8; i++)
      fall(
        t.px + (Math.random() - 0.5) * CELL * 4,
        t.py + (Math.random() - 0.5) * CELL * 3,
        '🎓',
        26,
        0.6,
        Math.random() * 0.3,
      );
    burst(f.px, f.py - 50, '#fff', 4, 60, { glyph: ['E=mc²', '∑', 'π', '∫dx'], g: -40, sz: 11, d: 1.3 });
    later(0.5, () => {
      fx({ k: 'wave', x: t.px, y: t.py, r: CELL * 2.5, c: '#a0703f', d: 0.6 });
      shake(9);
      sfx('boom');
    });
    return 0.5;
  },
  letan: f => {
    icon(f.px, f.py - 60, '🛎️', 34, 0.9);
    ALLY(f).forEach(a => burst(a.px, a.py - 30, '#fff', 5, 60, { glyph: '✦', g: -30, sz: 10, d: 0.8 }));
    sfx('bell');
    return 0.1;
  },
  baove: f => {
    const e = ENEMY(f)[0];
    fx({ k: 'flash', c: 'rgba(255,240,150,.25)', d: 0.3 });
    fx({
      k: 'cone',
      x: f.px,
      y: f.py - 24,
      a: e ? Math.atan2(e.py - f.py, e.px - f.px) : f.side ? Math.PI / 2 : -Math.PI / 2,
      len: CELL * 2.5,
      c: '#fff27a',
      d: 1,
      wide: 1,
      fill: 1,
    });
    stampT(f.px, f.py - 64, L('MIỄN VÀO', 'NO ENTRY'), '#1d2a52', 17);
    sfx('taunt');
    return 0.1;
  },
  hr: f => {
    ALLY(f).forEach((a, i) =>
      burst(a.px, a.py - 40, '#1f4fd1', 2, 50, { glyph: ['A+', 'A', 'KPI ✓'], g: -50, sz: 11, d: 1.1, dl: i * 0.05 }),
    );
    fx({ k: 'pillar', x: f.px, y: f.py + 10, w: 56, c: 'rgba(74,163,232,.55)', d: 0.8 });
    sfx('heal');
    return 0.2;
  },
  thuky: (f, t) => {
    arc(f, t, '📅', 0.35, { h: 60, spin: 6 });
    later(0.35, () => {
      stampT(t.px, t.py - 60, L('DỜI LỊCH', 'RESCHEDULED'), '#4aa3e8', 17);
      burst(t.px, t.py - 24, '#fff', 10, 140, { sz: 4, d: 0.5 });
    });
    return 0.35;
  },
  trolygd: (f, t) => {
    fx({ k: 'flash', c: 'rgba(255,255,255,.55)', d: 0.25, dl: 0.15 });
    stampT(t.px, t.py - 60, '● REC', '#d7262e', 20);
    fx({ k: 'xslash', x: t.px, y: t.py - 20, c: '#4aa3e8', d: 0.45, big: 2, dl: 0.2 });
    sfx('camera');
    return 0.25;
  },
  chutich: f => {
    fx({ k: 'dim', d: 1.6 });
    const y = f.side ? BH * 0.75 : BH * 0.25;
    fall(BW / 2, y, '🔨', 90, 0.55);
    later(0.45, () => {
      fx({ k: 'wave', x: BW / 2, y, r: BW * 0.7, c: '#ffd21f', d: 0.8 });
      fx({ k: 'flash', c: 'rgba(255,214,77,.45)', d: 0.4 });
      shake(16);
      stampT(BW / 2, y - 80, L('HỌP HĐQT!', 'BOARD MEETING!'), '#b8860b', 24);
      sfx('gong');
    });
    return 0.5;
  },
  /* ---------- tướng 1–2 vàng bổ sung ---------- */
  thoson: (f, t) => {
    fx({
      k: 'cone',
      x: f.px,
      y: f.py - 24,
      a: Math.atan2(t.py - f.py, t.px - f.px),
      len: Math.hypot(t.px - f.px, t.py - f.py),
      c: '#ff4fa0',
      d: 0.45,
      fill: 1,
    });
    later(0.3, () => {
      fx({ k: 'splat', x: t.px, y: t.py, r: CELL * 1.2, c: 'rgba(255,79,160,.75)', d: 1.2, seed: Math.random() * 99 });
      burst(t.px, t.py - 20, ['#ff4fa0', '#38e0ff', '#ffd21f'], 18, 170, { sz: 4, d: 0.5 });
      sfx('splash');
    });
    sfx('whoosh');
    return 0.3;
  },
  thodien: (f, t) => {
    fx({ k: 'bolt', x1: f.px, y1: f.py - 30, x2: t.px, y2: t.py - 20, c: '#38e0ff', d: 0.45 });
    later(0.15, () => {
      fx({ k: 'ring', x: t.px, y: t.py - 20, r: 40, c: '#38e0ff', d: 0.4 });
      burst(t.px, t.py - 20, ['#38e0ff', '#ffffff', '#ffd21f'], 14, 200, { g: 0, sz: 3, d: 0.4 });
      stampT(t.px, t.py - 66, L('CHẬP ĐIỆN!', 'SHORT CIRCUIT!'), '#1f4fd1', 16);
      shake(4);
      sfx('zap');
    });
    return 0.15;
  },
  holy: f => {
    fx({ k: 'bubble', f, c: '#9ad7cf', d: 0.9 });
    fx({ k: 'cross', x: f.px, y: f.py - 50, c: '#46d17a', sz: 30, d: 0.9 });
    fx({ k: 'shout', x: f.px, y: f.py - 20, c: '#ff3b30', d: 0.6 });
    sfx('shield');
    return 0.1;
  },
  xetnghiem: (f, t) => {
    arc(f, t, '🧪', 0.38, { h: 70, spin: 10 });
    later(0.38, () => {
      fx({ k: 'wave', x: t.px, y: t.py, r: CELL * 1.5, c: '#46ff7a', d: 0.6 });
      fx({ k: 'bubbles', x: t.px, y: t.py - 20, c: '#46ff7a', d: 1, n: 14 });
      burst(t.px, t.py - 16, ['#46ff7a', '#d8ffe0'], 16, 160, { sz: 4, d: 0.5 });
      sfx('splash');
    });
    return 0.38;
  },
  phache: f => {
    icon(f.px, f.py - 60, '🧋', 34, 0.9);
    ALLY(f).forEach((a, i) => {
      fx({ k: 'pillar', x: a.px, y: a.py + 10, w: 40, c: 'rgba(217,179,140,.7)', d: 0.8, dl: i * 0.04 });
      burst(a.px, a.py - 30, '#6b3b22', 3, 40, { glyph: '●', g: -40, sz: 8, d: 0.8, dl: i * 0.04 });
    });
    sfx('heal');
    return 0.15;
  },
  xebanhmi: (f, t) => {
    arc(f, t, '🥪', 0.32, { h: 50, spin: 12 });
    later(0.32, () => {
      fx({ k: 'punch', x: t.px, y: t.py - 20, c: '#ffb347', d: 0.3, big: 1 });
      burst(t.px, t.py - 20, ['#ffb347', '#c8a165', '#46d17a'], 14, 180, { sz: 4, d: 0.45 });
      stampT(t.px, t.py - 64, L('NÓNG GIÒN!', 'FRESH & HOT!'), '#e8452c', 16);
      sfx('punch');
    });
    return 0.32;
  },
  thungan: f => {
    const a = ALLY(f).reduce((p, q) => (q.hp / q.maxHp < p.hp / p.maxHp ? q : p));
    fx({ k: 'beam', x1: f.px, y1: f.py - 24, x2: a.px, y2: a.py - 24, c: '#46d17a', d: 0.4 });
    burst(f.px, f.py - 40, '#ffd21f', 8, 120, { glyph: 'coin', up: 80, sz: 6, d: 0.7 });
    later(0.2, () => fx({ k: 'cross', x: a.px, y: a.py - 30, c: '#46d17a', sz: 26, d: 0.8 }));
    sfx('cash');
    return 0.2;
  },
  moigioi: (f, t) => {
    fall(t.px, t.py - 20, '🏠', 50, 0.45, 0.05);
    later(0.4, () => {
      fx({ k: 'wave', x: t.px, y: t.py, r: CELL * 1.1, c: '#c9a227', d: 0.5 });
      burst(t.px, t.py - 10, '#c8a165', 14, 170, { up: 60, sz: 4, d: 0.5 });
      stampT(t.px, t.py - 66, L('ĐÃ CỌC!', 'SOLD!'), '#c9a227', 18);
      shake(5);
      sfx('punch');
    });
    return 0.4;
  },
  helpdesk: f => {
    fx({ k: 'bubble', f, c: '#7b5cf0', d: 0.9 });
    fx({ k: 'orbit', f, glyph: '🔄', n: 3, r: 30, sz: 18, d: 1.2 });
    stampT(f.px, f.py - 64, L('RESTART', 'REBOOT'), '#7b5cf0', 16);
    sfx('beep');
    return 0.1;
  },
  data: f => {
    fx({ k: 'chart', x: f.px, y: f.py - 40, c: '#38e0ff', d: 1.2 });
    ALLY(f).forEach((a, i) => fx({ k: 'ibeam', f: a, c: '#38e0ff', d: 1, dl: i * 0.04 }));
    sfx('scan');
    return 0.2;
  },
  giamthi: (f, t) => {
    fx({
      k: 'cone',
      x: f.px,
      y: f.py - 24,
      a: Math.atan2(t.py - f.py, t.px - f.px),
      len: CELL * 2,
      c: '#ffd21f',
      d: 0.4,
      fill: 1,
    });
    later(0.15, () => {
      icon(t.px, t.py - 60, '🔍', 34, 0.7);
      stampT(t.px, t.py - 70, L('QUAY CÓP!', 'CHEATING!'), '#d7262e', 18);
      fx({ k: 'xslash', x: t.px, y: t.py - 20, c: '#ffd21f', d: 0.35, big: 1 });
      sfx('whistle');
    });
    return 0.15;
  },
  thuthu: (f, t) => {
    arc(f, t, '📕', 0.36, { h: 70, spin: 9, sz: 34 });
    later(0.36, () => {
      fx({ k: 'punch', x: t.px, y: t.py - 20, c: '#7a4a26', d: 0.32, big: 1 });
      burst(t.px, t.py - 24, '#fffdf5', 10, 160, { glyph: ['A', 'B', 'C', '?'], g: 120, sz: 10, d: 0.7 });
      stampT(t.px, t.py - 64, L('SUỴT!', 'SHHH!'), '#a0703f', 20);
      shake(5);
      sfx('punch');
    });
    return 0.36;
  },
  tapvu: f => {
    fx({ k: 'splat', x: f.px, y: f.py, r: CELL * 1.4, c: 'rgba(120,200,255,.55)', d: 1.2, seed: Math.random() * 99 });
    fx({ k: 'swirl', f, c: '#4aa3e8', d: 0.8 });
    fx({ k: 'bubbles', x: f.px, y: f.py - 10, c: '#d8f3ff', d: 1, n: 12 });
    stampT(f.px, f.py - 64, L('SÀN ƯỚT!', 'WET FLOOR!'), '#4aa3e8', 16);
    sfx('splash');
    return 0.2;
  },
  phapche: f => {
    icon(f.px, f.py - 60, '⚖️', 32, 0.8);
    stampT(f.px, f.py - 80, L('HỎA TỐC', 'URGENT'), '#d7262e', 16);
    sfx('type');
    return 0.15;
  },
};
