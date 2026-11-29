'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- nhân vật: màu đồng phục, ngoại hình (LOOK), chân dung 2D cho bảng thống kê ---------- */
const DPR = Math.min(2, window.devicePixelRatio || 1);
const EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const UNI = {
  xd: ['#ff7a1a', '#ffe14d'],
  yt: ['#f4f7f6', '#12a5a5'],
  at: ['#ffffff', '#e8452c'],
  kd: ['#23305e', '#e9c34a'],
  it: ['#6b4fd8', '#2b2350'],
  gd: ['#9a6a3a', '#f2e3c6'],
  vp: ['#9fc3ec', '#1f4fd1'],
};
/* each unit has its own outfit so roles inside one trade read apart at a glance */
const LOOK = {};
UNIT_DEFS.forEach(u => (LOOK[u.id] = u.look || {}));
Object.assign(LOOK, CREEP_LOOK);
const OC_SKIN_TONES = ['#f6d2b0', '#eebf94', '#d9a173', '#b97d52'],
  HAIRS = ['#2a1d17', '#4a2f1e', '#161616', '#7a4a26'];
const hash = s => {
  let h = 7;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
};
const PORT = {};
function ell(x, cx, cy, rx, ry, a0, a1) {
  x.beginPath();
  x.ellipse(cx, cy, rx, ry, 0, a0 ?? 0, a1 ?? Math.PI * 2);
}
function circ(x, cx, cy, r, f) {
  x.beginPath();
  x.arc(cx, cy, r, 0, Math.PI * 2);
  x.fillStyle = f;
  x.fill();
}
function bodyPath(x, dress) {
  x.beginPath();
  x.moveTo(32, 58);
  x.quadraticCurveTo(50, 52, 68, 58);
  if (dress) {
    x.lineTo(70, 92);
    x.quadraticCurveTo(50, 97, 30, 92);
  } else {
    x.lineTo(75, 86);
    x.quadraticCurveTo(50, 95, 25, 86);
  }
  x.closePath();
}
function paint(x, d, sk) {
  const h = hash(d.id),
    skin = OC_SKIN_TONES[h % 4],
    boss = d.r === 'sep',
    creep = d.creep,
    L = Object.assign({}, LOOK[d.id] || {}),
    acc = [...((LOOK[d.id] || {}).acc || [])],
    has = a => acc.includes(a),
    SKN = sk ? SKINT[sk] : null;
  if (SKN) {
    if (L.hc) L.hc = SKN.hc;
    if (SKN.acc && !acc.some(a => ['glasses', 'shades', 'vr', 'mask'].includes(a))) acc.push(SKN.acc);
  }
  const hair = L.hair || (boss ? '#cfcac0' : HAIRS[(h >> 3) % 4]);
  const body = SKN ? SKN.body : L.body || (creep ? '#5f6470' : boss ? '#1f2230' : UNI[d.g][0]),
    trim = SKN ? SKN.trim : creep ? '#c0392b' : boss ? UNI[d.g][0] : UNI[d.g][1];
  const tri = (pts, f) => {
    x.beginPath();
    x.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
    x.closePath();
    x.fillStyle = f;
    x.fill();
  };
  const line = (w, c, ...p) => {
    x.strokeStyle = c;
    x.lineWidth = w;
    x.beginPath();
    x.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]);
    x.stroke();
  };
  x.fillStyle = 'rgba(0,0,0,.28)';
  ell(x, 50, 91, 25, 7);
  x.fill();
  if (L.hs === 'long') {
    x.fillStyle = hair;
    x.beginPath();
    x.roundRect(29, 28, 42, 36, 10);
    x.fill();
  }
  if (L.hat === 'hood') circ(x, 50, 39, 25, body);
  bodyPath(x, L.dress);
  x.fillStyle = body;
  x.fill();
  x.save();
  bodyPath(x, L.dress);
  x.clip();
  x.fillStyle = 'rgba(0,0,0,.13)';
  x.fillRect(53, 50, 30, 50);
  x.fillStyle = 'rgba(255,255,255,.2)';
  x.fillRect(25, 50, 6, 50);
  const g = creep ? 'cr' : boss ? 'boss' : d.g;
  if (g === 'xd') {
    x.fillStyle = d.id === 'bim' ? '#ff7a1a' : trim;
    x.fillRect(20, 67, 60, 3.5);
    x.fillRect(20, 76, 60, 3.5);
    x.fillStyle = '#d9d9d9';
    x.fillRect(20, 70.5, 60, 1.5);
  }
  if (g === 'yt') {
    line(2.5, trim, 43, 56, 50, 72, 57, 56);
    if (d.id === 'bacsi') {
      x.strokeStyle = '#333';
      x.lineWidth = 1.8;
      x.beginPath();
      x.moveTo(41, 58);
      x.quadraticCurveTo(42, 76, 52, 76);
      x.stroke();
      circ(x, 53, 76, 2.5, '#888');
    }
    if (d.id === 'yta') {
      x.fillStyle = '#d7262e';
      x.fillRect(57, 66, 8, 2.5);
      x.fillRect(59.75, 63.25, 2.5, 8);
    }
  }
  if (g === 'at') {
    if (d.id === 'daubep' || d.id === 'beptruong') {
      [45, 55].forEach(a => [68, 77].forEach(b => circ(x, a, b, 1.8, d.id === 'beptruong' ? '#ddd' : '#bbb')));
      tri([42, 56, 58, 56, 50, 66], trim);
    }
    if (d.id === 'phucvu') {
      tri([42, 56, 58, 56, 50, 74], '#fff');
    }
    if (d.id === 'ruabat') {
      x.fillStyle = '#fff';
      x.fillRect(38, 66, 24, 26);
      x.fillStyle = '#e8452c';
      x.fillRect(38, 66, 24, 2);
    }
    if (d.id === 'shipper') {
      x.fillStyle = 'rgba(255,255,255,.85)';
      x.fillRect(22, 70, 56, 3);
    }
  }
  if (g === 'kd' || g === 'boss' || g === 'cr') {
    if (d.id !== 'marketing') {
      tri([42, 56, 58, 56, 50, 71], '#fff');
      tri([48.5, 59, 51.5, 59, 53, 74, 50, 79, 47, 74], d.id === 'sale' ? '#d7262e' : trim);
    } else {
      x.fillStyle = 'rgba(0,0,0,.15)';
      x.fillRect(38, 75, 24, 8);
    }
    if (g !== 'cr' && d.id !== 'marketing' && d.id !== 'sale' && d.id !== 'ketoan') {
      line(1.5, 'rgba(255,255,255,.25)', 40, 57, 48, 76);
      line(1.5, 'rgba(255,255,255,.25)', 60, 57, 52, 76);
    }
  }
  if (g === 'boss') {
    circ(x, 62, 66, 2, '#ffd21f');
  }
  if (g === 'it') {
    if (d.id === 'devops') {
      for (let i = 0; i < 6; i++) {
        x.fillStyle = 'rgba(0,0,0,.18)';
        x.fillRect(22 + i * 10, 50, 4, 50);
        x.fillRect(20, 60 + i * 7, 60, 2);
      }
    } else {
      x.fillStyle = 'rgba(0,0,0,.18)';
      x.fillRect(38, 75, 24, 8);
      line(1.5, '#eee', 46, 58, 46, 67);
      line(1.5, '#eee', 54, 58, 54, 67);
    }
    if (d.id === 'tester') {
      x.font = '11px ' + EMO;
      x.textAlign = 'center';
      x.fillText('🐞', 50, 72);
    }
  }
  if (g === 'gd') {
    if (L.dress) {
      x.fillStyle = 'rgba(31,79,209,.18)';
      x.fillRect(44, 58, 12, 40);
      x.fillStyle = '#1f4fd1';
      x.fillRect(45, 55, 10, 4);
    } else if (d.id === 'theduc') {
      x.fillStyle = '#fff';
      x.fillRect(28, 60, 3, 40);
      x.fillRect(69, 60, 3, 40);
    } else if (d.id === 'baomau') {
      x.fillStyle = '#fff';
      x.beginPath();
      x.roundRect(37, 64, 26, 28, 6);
      x.fill();
      circ(x, 50, 74, 3, '#ff9ec7');
    } else {
      tri([43, 56, 57, 56, 50, 63], '#fff');
      x.fillStyle = 'rgba(0,0,0,.25)';
      x.fillRect(49.3, 62, 1.4, 30);
      [67, 75, 83].forEach(b => circ(x, 52.5, b, 1.6, trim));
    }
  }
  if (g === 'vp') {
    if (d.id === 'baove') {
      x.fillStyle = '#ffd21f';
      x.fillRect(57, 62, 6, 6);
      x.fillStyle = 'rgba(255,255,255,.4)';
      x.fillRect(22, 64, 56, 1.5);
    } else if (d.id === 'thuky' || d.id === 'trolygd') {
      tri([42, 56, 58, 56, 50, 71], '#fff');
      if (d.id === 'trolygd') tri([48.5, 59, 51.5, 59, 53, 74, 50, 79, 47, 74], '#1f4fd1');
    } else {
      line(1.8, trim, 42, 56, 50, 70, 58, 56);
      x.fillStyle = '#fff';
      x.fillRect(45, 70, 10, 8);
      x.fillStyle = trim;
      x.fillRect(45, 70, 10, 2.5);
    }
  }
  x.restore();
  if (SKN) {
    x.save();
    bodyPath(x, L.dress);
    x.clip();
    if (sk === 'tet') {
      x.fillStyle = '#ffd21f';
      x.font = 'bold 9px sans-serif';
      x.textAlign = 'center';
      [
        [36, 70],
        [62, 66],
        [44, 84],
        [66, 82],
      ].forEach(([a, b]) => x.fillText('✿', a, b));
      x.fillRect(22, 86, 56, 2.5);
    }
    if (sk === 'he') {
      [
        [36, 68, '#ff7aa8'],
        [60, 64, '#ffd21f'],
        [46, 82, '#ffffff'],
        [66, 80, '#ff7aa8'],
        [30, 80, '#ffd21f'],
      ].forEach(([a, b, c]) => {
        circ(x, a, b, 3.2, c);
        circ(x, a, b, 1.2, '#e8452c');
      });
    }
    if (sk === 'vang') {
      const gr = x.createLinearGradient(25, 50, 75, 95);
      gr.addColorStop(0, 'rgba(255,255,255,.55)');
      gr.addColorStop(0.35, 'rgba(255,255,255,0)');
      gr.addColorStop(0.6, 'rgba(255,255,255,.35)');
      gr.addColorStop(0.7, 'rgba(255,255,255,0)');
      x.fillStyle = gr;
      x.fillRect(20, 50, 60, 50);
    }
    x.restore();
  }
  x.strokeStyle = sk === 'vang' ? '#8a6a00' : 'rgba(0,0,0,.35)';
  x.lineWidth = sk === 'vang' ? 2 : 1.4;
  bodyPath(x, L.dress);
  x.stroke();
  if (has('towel')) {
    x.fillStyle = '#f4f4f4';
    x.beginPath();
    x.roundRect(34, 53, 32, 6, 3);
    x.fill();
    x.fillRect(58, 55, 6, 14);
  }
  if (has('whistle')) {
    line(1.2, '#1b1a17', 44, 57, 50, 68, 56, 57);
    circ(x, 50, 69, 2.8, '#c0c0c0');
  }
  const hand = has('gloves') ? '#ffd21f' : skin;
  circ(x, 25, 74, 5.5, hand);
  circ(x, 75, 74, 5.5, hand);
  circ(x, 50, 38, 19, creep ? '#f2b3a0' : skin);
  x.save();
  x.beginPath();
  x.arc(50, 38, 19, 0, Math.PI * 2);
  x.clip();
  x.fillStyle = 'rgba(0,0,0,.09)';
  x.fillRect(53, 15, 20, 45);
  x.restore();
  const hat = L.hat || '',
    covers = ['helmet', 'hood', 'conical', 'beanie'].includes(hat);
  x.fillStyle = hair;
  if (L.hs === 'bald') {
    ell(x, 32, 40, 4, 6);
    x.fill();
    ell(x, 68, 40, 4, 6);
    x.fill();
    x.fillStyle = 'rgba(255,255,255,.35)';
    ell(x, 44, 24, 6, 3);
    x.fill();
  } else if (hat === 'hood') {
    x.strokeStyle = 'rgba(0,0,0,.3)';
    x.lineWidth = 2;
    x.beginPath();
    x.arc(50, 39, 22, Math.PI * 1.05, Math.PI * 1.95);
    x.stroke();
    x.fillStyle = hair;
    ell(x, 50, 24, 12, 5, Math.PI, 0);
    x.fill();
  } else if (!covers) {
    if (L.hs === 'spiky') {
      x.beginPath();
      x.moveTo(29, 40);
      for (let i = 0; i < 6; i++) {
        x.lineTo(31 + i * 7.5, i % 2 ? 14 : 20);
        x.lineTo(34 + i * 7.5, 28);
      }
      x.lineTo(71, 40);
      x.quadraticCurveTo(60, 30, 48, 31);
      x.quadraticCurveTo(36, 32, 29, 40);
      x.fill();
    } else {
      x.beginPath();
      x.arc(50, 37, 20.5, Math.PI, 0);
      x.lineTo(70.5, 41);
      x.quadraticCurveTo(62, 29, 48, 31);
      x.quadraticCurveTo(36, 32, 29.5, 41);
      x.closePath();
      x.fill();
    }
    if (L.hs === 'neat') {
      line(1.5, 'rgba(255,255,255,.35)', 42, 19, 40, 31);
    }
    if (L.hs === 'bun') circ(x, 50, 15, 7.5, hair);
    if (L.hs === 'long') {
      x.fillRect(29.5, 36, 5, 20);
      x.fillRect(65.5, 36, 5, 20);
    }
  }
  const ex = [43, 57];
  if (creep) (line(2, '#1b1a17', 39, 34, 46, 37), line(2, '#1b1a17', 61, 34, 54, 37));
  if (has('shades')) {
    x.fillStyle = '#111';
    ex.forEach(a => {
      x.beginPath();
      x.roundRect(a - 6, 36, 12, 7, 3);
      x.fill();
    });
    x.fillRect(48, 38, 4, 1.6);
  } else if (has('vr')) {
    x.fillStyle = '#1b1a17';
    x.beginPath();
    x.roundRect(31, 34, 38, 11, 5);
    x.fill();
    x.fillStyle = '#38e0ff';
    x.beginPath();
    x.roundRect(33, 36, 34, 7, 3);
    x.fill();
    x.fillStyle = 'rgba(255,255,255,.6)';
    x.fillRect(36, 37, 10, 2);
  } else {
    ex.forEach(a => {
      x.fillStyle = '#1b1a17';
      ell(x, a, 41, 2.3, 2.9);
      x.fill();
    });
    circ(x, 38, 46, 2.6, 'rgba(255,120,120,.35)');
    circ(x, 62, 46, 2.6, 'rgba(255,120,120,.35)');
  }
  if (has('glasses')) {
    const gc = d.id === 'thuky' ? '#d7262e' : '#1b1a17';
    x.strokeStyle = gc;
    x.lineWidth = 1.6;
    ex.forEach(a => {
      x.beginPath();
      x.arc(a, 41, 5.2, 0, Math.PI * 2);
      x.stroke();
    });
    line(1.6, gc, 48, 41, 52, 41);
  }
  x.strokeStyle = '#1b1a17';
  x.lineWidth = 1.6;
  x.beginPath();
  if (creep) x.arc(50, 52, 4, Math.PI * 1.15, Math.PI * 1.85);
  else x.arc(50, 46, 3.5, Math.PI * 0.15, Math.PI * 0.85);
  x.stroke();
  if (has('beard')) {
    x.fillStyle = hair;
    x.beginPath();
    x.moveTo(33, 42);
    x.quadraticCurveTo(36, 60, 50, 60);
    x.quadraticCurveTo(64, 60, 67, 42);
    x.quadraticCurveTo(60, 52, 50, 52);
    x.quadraticCurveTo(40, 52, 33, 42);
    x.fill();
  }
  if (has('mustache')) {
    x.fillStyle = boss ? '#cfcac0' : hair === '#d9d4cc' ? hair : '#2a1d17';
    x.beginPath();
    x.ellipse(45, 46.5, 5, 2.2, 0.25, 0, Math.PI * 2);
    x.ellipse(55, 46.5, 5, 2.2, -0.25, 0, Math.PI * 2);
    x.fill();
  }
  if (has('mask')) {
    x.fillStyle = '#bfe3f2';
    x.beginPath();
    x.roundRect(37, 43, 26, 11, 4);
    x.fill();
    line(1, '#8fc6dc', 38, 47, 62, 47);
    line(1, '#8fc6dc', 31, 40, 37, 45);
    line(1, '#8fc6dc', 69, 40, 63, 45);
  }
  if (hat === 'hard') {
    x.fillStyle = L.hc;
    ell(x, 50, 30, 21, 15, Math.PI, 0);
    x.fill();
    x.fillStyle = 'rgba(0,0,0,.18)';
    x.fillRect(25, 28.5, 50, 5);
    x.fillStyle = L.hc;
    x.fillRect(25, 28.5, 50, 4);
    x.fillStyle = 'rgba(255,255,255,.5)';
    x.fillRect(48.5, 16, 3, 13);
  }
  if (hat === 'conical') {
    x.fillStyle = '#e8d29a';
    x.beginPath();
    x.moveTo(50, 6);
    x.lineTo(80, 32);
    x.quadraticCurveTo(50, 38, 20, 32);
    x.closePath();
    x.fill();
    x.strokeStyle = 'rgba(120,90,30,.5)';
    x.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      x.beginPath();
      x.moveTo(50 - i * 7.5, 6 + i * 6.5);
      x.quadraticCurveTo(50, 8 + i * 7.5, 50 + i * 7.5, 6 + i * 6.5);
      x.stroke();
    }
  }
  if (hat === 'nurse') {
    x.fillStyle = '#fff';
    x.beginPath();
    x.roundRect(37, 14, 26, 10, 3);
    x.fill();
    x.fillStyle = '#d7262e';
    x.fillRect(47.5, 15.5, 5, 7);
    x.fillRect(45, 17.5, 10, 3);
  }
  if (hat === 'cap') {
    if (d.g === 'yt') {
      x.fillStyle = '#0e8a8a';
      ell(x, 50, 30, 20, 12, Math.PI, 0);
      x.fill();
      x.fillRect(30, 28, 40, 4);
    } else {
      x.fillStyle = L.hc;
      ell(x, 50, 30, 20, 12, Math.PI, 0);
      x.fill();
      x.fillRect(22, 27, 18, 4);
    }
  }
  if (hat === 'beanie') {
    x.fillStyle = L.hc;
    ell(x, 50, 33, 22, 18, Math.PI, 0);
    x.fill();
    x.fillStyle = 'rgba(0,0,0,.2)';
    x.fillRect(28, 30, 44, 5);
    circ(x, 50, 14, 4, L.hc);
  }
  if (hat === 'visor') {
    x.fillStyle = 'rgba(46,158,106,.75)';
    x.beginPath();
    x.moveTo(30, 27);
    x.lineTo(70, 27);
    x.lineTo(76, 33);
    x.lineTo(24, 33);
    x.closePath();
    x.fill();
    x.fillStyle = '#1b1a17';
    x.fillRect(30, 25, 40, 2.5);
  }
  if (hat === 'toque' || hat === 'tall') {
    const tl = hat === 'tall' ? 10 : 0;
    x.fillStyle = '#fff';
    x.strokeStyle = '#ccc';
    x.lineWidth = 1.2;
    x.fillRect(37, 10 - tl, 26, 18 + tl);
    [
      [41, 11 - tl, 8],
      [50, 7 - tl, 9.5],
      [59, 11 - tl, 8],
    ].forEach(([a, b, r]) => {
      x.beginPath();
      x.arc(a, b, r, 0, Math.PI * 2);
      x.fill();
      x.stroke();
    });
    x.fillRect(37, 10 - tl, 26, 18 + tl);
    x.fillStyle = '#ececec';
    x.fillRect(35, 23, 30, 7);
    x.strokeRect(35, 23, 30, 7);
  }
  if (hat === 'band') {
    x.fillStyle = trim;
    ell(x, 50, 29, 20, 10, Math.PI, 0);
    x.fill();
    circ(x, 70, 32, 4, trim);
  }
  if (hat === 'helmet') {
    x.fillStyle = L.hc || '#e8452c';
    ell(x, 50, 34, 23, 19, Math.PI, 0);
    x.fill();
    x.fillStyle = '#222';
    x.fillRect(29, 33, 42, 4);
    x.fillStyle = 'rgba(255,255,255,.4)';
    ell(x, 42, 24, 6, 3);
    x.fill();
  }
  if (hat === 'grad') {
    x.fillStyle = '#1b1a17';
    x.fillRect(38, 20, 24, 8);
    x.beginPath();
    x.moveTo(26, 20);
    x.lineTo(50, 11);
    x.lineTo(74, 20);
    x.lineTo(50, 28);
    x.closePath();
    x.fill();
    line(1.6, '#ffd21f', 50, 19, 70, 22, 70, 32);
  }
  if (hat === 'sport') {
    x.fillStyle = '#d7262e';
    ell(x, 50, 29, 19, 11, Math.PI, 0);
    x.fill();
    x.fillRect(46, 27, 30, 4);
  }
  if (hat === 'guard') {
    x.fillStyle = '#1d2a52';
    ell(x, 50, 28, 21, 10, Math.PI, 0);
    x.fill();
    x.fillRect(28, 26, 44, 5);
    x.fillStyle = '#111';
    x.fillRect(32, 30, 36, 3);
    circ(x, 50, 22, 3, '#ffd21f');
  }
  if (has('goggles')) {
    x.fillStyle = '#333';
    x.fillRect(32, 24, 36, 4);
    circ(x, 42, 25, 4.5, '#7fd4ff');
    circ(x, 58, 25, 4.5, '#7fd4ff');
  }
  if (has('phones')) {
    x.strokeStyle = '#222';
    x.lineWidth = 3;
    x.beginPath();
    x.arc(50, 38, 21, Math.PI * 1.08, Math.PI * 1.92);
    x.stroke();
    x.fillStyle = '#222';
    x.beginPath();
    x.roundRect(27, 35, 7, 12, 3);
    x.fill();
    x.beginPath();
    x.roundRect(66, 35, 7, 12, 3);
    x.fill();
  }
  if (has('headset')) {
    x.strokeStyle = '#222';
    x.lineWidth = 2;
    x.beginPath();
    x.arc(50, 38, 21, Math.PI * 1.08, Math.PI * 1.92);
    x.stroke();
    x.fillStyle = '#222';
    x.beginPath();
    x.roundRect(28, 36, 6, 9, 2);
    x.fill();
    line(1.8, '#222', 31, 44, 38, 50, 44, 50);
    circ(x, 45, 50, 2, '#444');
  }
  if (has('earpiece')) {
    line(1.2, '#c9d6e2', 69, 40, 72, 48, 68, 56);
    circ(x, 69, 40, 2, '#c9d6e2');
  }
  if (has('mirror')) {
    x.strokeStyle = '#333';
    x.lineWidth = 1.5;
    x.beginPath();
    x.arc(50, 38, 19.5, Math.PI * 1.1, Math.PI * 1.9);
    x.stroke();
    circ(x, 50, 24, 5.5, '#cfd8dc');
    circ(x, 50, 24, 2, '#fff');
  }
  if (has('bow')) {
    tri([43, 55, 50, 58, 43, 61], '#d7262e');
    tri([57, 55, 50, 58, 57, 61], '#d7262e');
  }
  if (sk === 'he') {
    ['#ff7aa8', '#ffd21f', '#ffffff', '#7ee08a', '#ff7aa8', '#ffd21f', '#ffffff'].forEach((c, i) =>
      circ(x, 38 + i * 4, 57 + Math.sin((i / 6) * Math.PI) * 4, 2.6, c),
    );
  }
  if (sk === 'tet') {
    x.font = '13px ' + EMO;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('🧧', 20, 82);
  }
  if (sk === 'vang') {
    x.fillStyle = '#fff6b8';
    x.font = 'bold 10px sans-serif';
    x.textAlign = 'center';
    [
      [18, 30],
      [84, 40],
      [22, 60],
      [86, 20],
    ].forEach(([a, b]) => x.fillText('✦', a, b));
  }
  x.font = '21px ' + EMO;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(d.prop, 79, 72);
}
/* chân dung 2D vẽ tay — chỉ còn dùng ở bảng thống kê trận. Ảnh nhân vật khác: portrait()/sprite() 3D (render3d/portrait3d.js) */
function portrait2d(d, sk) {
  if (sk === undefined) sk = skinOf(d);
  const key = d.id + '|' + (sk || '');
  if (PORT[key]) return PORT[key];
  const c = document.createElement('canvas');
  c.width = 288;
  c.height = 240;
  const x = c.getContext('2d');
  x.translate(44, 12);
  x.scale(2.1, 2.1);
  paint(x, d, sk);
  return (PORT[key] = c.toDataURL());
}
