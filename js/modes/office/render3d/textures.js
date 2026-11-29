'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- Three.js: texture vẽ bằng canvas (cache theo khoá) ---------- */
const TX = {
  cache: {},
  make(key, w, h, draw) {
    if (this.cache[key]) return this.cache[key];
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.userData.aspect = w / h;
    return (this.cache[key] = t);
  },
  /* emoji / ký tự đặc biệt ('sack' bao xi măng, 'coin' đồng xu) */
  emoji(g) {
    return this.make('e:' + g, 128, 128, (x, w, h) => {
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      if (g === 'sack') {
        x.fillStyle = '#bdbdbd';
        x.strokeStyle = '#6d6d6d';
        x.lineWidth = 6;
        x.beginPath();
        x.roundRect(18, 28, 92, 72, 14);
        x.fill();
        x.stroke();
        x.fillStyle = '#6d6d6d';
        x.font = '900 34px Inter,sans-serif';
        x.fillText('XM', 64, 66);
        return;
      }
      if (g === 'coin') {
        const gr = x.createRadialGradient(50, 46, 6, 64, 64, 56);
        gr.addColorStop(0, '#fff6b8');
        gr.addColorStop(0.55, '#f0b400');
        gr.addColorStop(1, '#9a6a00');
        x.fillStyle = gr;
        x.beginPath();
        x.arc(64, 64, 54, 0, 7);
        x.fill();
        x.strokeStyle = '#6b4a00';
        x.lineWidth = 6;
        x.stroke();
        x.fillStyle = '#8a5f00';
        x.font = '900 56px sans-serif';
        x.fillText('$', 64, 68);
        return;
      }
      x.font = `100px ${EMO}`;
      x.fillText(g, 64, 72);
    });
  },
  /* chữ có viền (dùng cho glyph hạt, chữ bay) */
  text(s, color, weight = 900, px = 72) {
    const key = `t:${s}|${color}|${weight}|${px}`;
    if (this.cache[key]) return this.cache[key];
    const m = document.createElement('canvas').getContext('2d');
    m.font = `${weight} ${px}px Inter,sans-serif`;
    const w = Math.ceil(m.measureText(s).width + px * 0.5),
      h = Math.ceil(px * 1.4);
    return this.make(key, w, h, x => {
      x.font = `${weight} ${px}px Inter,sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.lineJoin = 'round';
      x.lineWidth = px * 0.16;
      x.strokeStyle = '#1b1a17';
      x.strokeText(s, w / 2, h / 2);
      x.fillStyle = color;
      x.fillText(s, w / 2, h / 2);
    });
  },
  glow() {
    return this.make('glow', 128, 128, (x, w) => {
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.25, 'rgba(255,255,255,.7)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, w, w);
    });
  },
  /* vòng tròn (nét liền hoặc nét đứt) để làm vòng chọn, vòng niệm chú, telegraph */
  ring(dashed) {
    return this.make('ring:' + (dashed ? 1 : 0), 256, 256, x => {
      x.strokeStyle = '#fff';
      x.lineWidth = 14;
      if (dashed) x.setLineDash([26, 18]);
      x.beginPath();
      x.arc(128, 128, 112, 0, 7);
      x.stroke();
    });
  },
  /* vết cháy loang trên sàn (trắng + alpha, tô màu bằng material). v: biến thể 0..2 */
  scorch(v) {
    return this.make('scorch:' + v, 256, 256, x => {
      const R = seeded(97 + v * 31);
      const g = x.createRadialGradient(128, 128, 8, 128, 128, 124);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.6, 'rgba(255,255,255,.88)');
      g.addColorStop(0.85, 'rgba(255,255,255,.45)');
      g.addColorStop(1, 'rgba(255,255,255,.1)');
      x.fillStyle = g;
      x.beginPath();
      for (let i = 0; i <= 18; i++) {
        const a = (i / 18) * Math.PI * 2,
          r = 92 + R() * 30;
        i ? x.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r) : x.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
      }
      x.fill();
      // đốm muội văng ra ngoài
      for (let i = 0; i < 14; i++) {
        const a = R() * Math.PI * 2,
          d = 70 + R() * 50,
          s = 4 + R() * 10;
        x.fillStyle = `rgba(255,255,255,${0.35 + R() * 0.4})`;
        x.beginPath();
        x.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, s, 0, 7);
        x.fill();
      }
    });
  },
  /* vết nứt toả từ tâm (dùng additive, phát sáng như dung nham nguội dần) */
  cracks(v) {
    return this.make('cracks:' + v, 256, 256, x => {
      const R = seeded(13 + v * 57);
      x.strokeStyle = '#fff';
      x.lineCap = 'round';
      x.shadowColor = '#fff';
      x.shadowBlur = 8;
      const branch = (px, py, a, len, w, depth) => {
        let cx = px,
          cy = py;
        const n = 4 + Math.floor(R() * 3);
        for (let i = 0; i < n; i++) {
          a += (R() - 0.5) * 0.9;
          const nx = cx + Math.cos(a) * (len / n),
            ny = cy + Math.sin(a) * (len / n);
          x.lineWidth = Math.max(1, w * (1 - i / n));
          x.beginPath();
          x.moveTo(cx, cy);
          x.lineTo(nx, ny);
          x.stroke();
          cx = nx;
          cy = ny;
          if (depth < 2 && R() < 0.35) branch(cx, cy, a + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.6), len * 0.45, w * 0.6, depth + 1);
        }
      };
      const arms = 6 + Math.floor(R() * 3);
      for (let i = 0; i < arms; i++) branch(128, 128, (i / arms) * Math.PI * 2 + R() * 0.5, 70 + R() * 45, 6, 0);
      // lõi nóng ở tâm
      const g = x.createRadialGradient(128, 128, 0, 128, 128, 26);
      g.addColorStop(0, 'rgba(255,255,255,.9)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.shadowBlur = 0;
      x.fillStyle = g;
      x.fillRect(96, 96, 64, 64);
    });
  },
  /* vòng xoáy 3 nhánh (choáng váng) */
  swirl() {
    return this.make('swirl', 256, 256, x => {
      x.lineCap = 'round';
      for (let arm = 0; arm < 3; arm++)
        for (let i = 0; i < 60; i++) {
          const t0 = i / 60,
            t1 = (i + 1) / 60,
            a0 = arm * 2.094 + t0 * 4.4,
            a1 = arm * 2.094 + t1 * 4.4,
            r0 = 14 + t0 * 100,
            r1 = 14 + t1 * 100;
          x.strokeStyle = `rgba(255,255,255,${(1 - t0) * 0.9})`;
          x.lineWidth = 3 + (1 - t0) * 9;
          x.beginPath();
          x.moveTo(128 + Math.cos(a0) * r0, 128 + Math.sin(a0) * r0);
          x.lineTo(128 + Math.cos(a1) * r1, 128 + Math.sin(a1) * r1);
          x.stroke();
        }
    });
  },
  /* cụm khói mềm */
  smoke() {
    return this.make('smoke', 128, 128, x => {
      const R = seeded(5);
      for (let i = 0; i < 7; i++) {
        const cx = 64 + (R() - 0.5) * 44,
          cy = 64 + (R() - 0.5) * 36,
          r = 22 + R() * 20,
          g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, 'rgba(255,255,255,.55)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g;
        x.fillRect(0, 0, 128, 128);
      }
    });
  },
  /* dải mờ dần theo chiều dọc (cột sáng) */
  fade() {
    return this.make('fade', 4, 128, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.7, 'rgba(255,255,255,.55)');
      g.addColorStop(1, 'rgba(255,255,255,1)');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    });
  },
  /* lưới hologram */
  grid() {
    return this.make('grid', 256, 256, x => {
      x.strokeStyle = 'rgba(120,240,255,1)';
      x.lineWidth = 3;
      for (let i = 0; i <= 256; i += 32) {
        x.beginPath();
        x.moveTo(i, 0);
        x.lineTo(i, 256);
        x.moveTo(0, i);
        x.lineTo(256, i);
        x.stroke();
      }
    });
  },
  /* thước kẻ */
  ruler() {
    return this.make('ruler', 512, 64, (x, w, h) => {
      x.fillStyle = '#ffd77a';
      x.fillRect(0, 0, w, h);
      x.fillStyle = '#7a5a1e';
      for (let i = 0; i <= 40; i++) x.fillRect(8 + (i * (w - 16)) / 40, 0, 3, i % 5 ? 18 : 32);
      x.font = 'bold 22px sans-serif';
      x.fillText('30 cm', w / 2 - 30, 56);
    });
  },
};
/* chữ "mưa" kiểu Matrix — một texture động dùng chung, cập nhật mỗi frame khi có hiệu ứng matrix */
TX.matrix = (function () {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const t = typeof THREE !== 'undefined' ? new THREE.CanvasTexture(c) : null;
  let last = -1;
  return {
    tex: t,
    update() {
      if (!t || last === R3D.frameNo) return;
      last = R3D.frameNo;
      const x = c.getContext('2d'),
        ch = '01{}<>/;アイウ#$';
      x.fillStyle = 'rgba(0,20,8,.35)';
      x.fillRect(0, 0, 256, 256);
      x.font = 'bold 22px monospace';
      x.textAlign = 'center';
      for (let col = 0; col < 16; col++)
        for (let j = 0; j < 5; j++) {
          const yy = (NOW * 160 + col * 53 + j * 46) % 256;
          x.fillStyle = j === 0 ? '#d8ffe0' : '#46ff7a';
          x.fillText(ch[(col * 7 + j * 3 + Math.floor(NOW * 10)) % ch.length], col * 16 + 8, yy);
        }
      t.needsUpdate = true;
    },
  };
})();
/* vật liệu phát sáng (bloom bắt được khi boost > 1) */
/* người chơi bật "giảm chuyển động" trong hệ điều hành → bớt khói, bớt lắc */
const reduceMotion3d = matchMedia('(prefers-reduced-motion: reduce)').matches;
function gmat(color, opacity = 1, add = true, boost = 2.2, extra = {}) {
  const { c, a } = c3(color);
  return new THREE.MeshBasicMaterial(
    Object.assign(
      {
        color: c.clone().multiplyScalar(boost),
        transparent: true,
        opacity: opacity * a,
        depthWrite: false,
        blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      },
      extra,
    ),
  );
}
function spriteOf(tex, scale = 0.5, opts = {}) {
  const m = new THREE.SpriteMaterial(Object.assign({ map: tex, transparent: true, depthWrite: false }, opts));
  const s = new THREE.Sprite(m);
  const asp = tex.userData.aspect || 1;
  s.scale.set(scale * asp, scale, 1);
  s.userData.asp = asp;
  return s;
}
