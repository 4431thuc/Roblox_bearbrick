'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- Three.js: hiệu ứng chiêu kết hợp (combo) ----------
   doCombo() đẩy fx({ k:'combo', key, side, a, b, d }). Sát thương thật áp dụng sau 0,75 s (applyCombo),
   nên mỗi màn trình diễn tính theo tt = thời gian kể từ lúc trúng (âm = đang chuẩn bị).
   Phần chung: vòng phép dưới hai tướng phối hợp + huy hiệu tộc hệ bay lên xoay.
   Phần riêng: COMBO3D[key](e, g) dựng object vào nhóm g, trả về hàm upd(tt). */
const COMBO_HIT = 0.75;
const smat = (c, o = {}) =>
  new THREE.MeshStandardMaterial(
    Object.assign(
      { color: c3(c).c, roughness: 0.55, transparent: true },
      o.glow ? { emissive: c3(c).c, emissiveIntensity: o.glow } : {},
      o.metal ? { metalness: 0.7, roughness: 0.3 } : {},
    ),
  );
const ease = x => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
function sideCenter(side) {
  const L = C.f.filter(f => f.alive && f.side === side),
    v = new THREE.Vector3(0, 0, side ? -2 : 2);
  if (!L.length) return v;
  v.set(0, 0, 0);
  L.forEach(f => v.add(W3.foot(f.px, f.py, _a)));
  return v.divideScalar(L.length);
}
/* vòng phép có ký hiệu tộc hệ */
TX.sigil = k =>
  TX.make('sigil:' + k, 256, 256, x => {
    x.strokeStyle = '#fff';
    x.fillStyle = '#fff';
    x.lineWidth = 6;
    x.beginPath();
    x.arc(128, 128, 120, 0, 7);
    x.stroke();
    x.lineWidth = 3;
    x.beginPath();
    x.arc(128, 128, 96, 0, 7);
    x.stroke();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      x.fillRect(128 + Math.cos(a) * 104 - 3, 128 + Math.sin(a) * 104 - 3, 6, 6);
    }
    x.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i * 4 * Math.PI) / 7 - PI2;
      i
        ? x.lineTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92)
        : x.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92);
    }
    x.stroke();
    x.font = `60px ${EMO}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#fff';
    x.fillText(TR[k] ? TR[k].e : '?', 128, 132);
  });

const COMBO3D = {
  /* Xây Dựng: khối bê tông khổng lồ thả từ cần cẩu xuống cụm địch */
  xd(e, g) {
    const P = e._ec,
      blk = mesh(FG.box, smat('#9a9a9a')),
      cable = mesh(FG.tube, smat('#333333', { metal: 1 })),
      dust = mesh(FG.gRing, gm('#e6dccb', 0.9, false, 1.1)),
      crack = mesh(
        FG.gDisc,
        new THREE.MeshBasicMaterial({ color: 0x2a2a2a, transparent: true, opacity: 0.55, depthWrite: false }),
      );
    blk.scale.set(1.4, 0.55, 1.4);
    blk.castShadow = true;
    crack.material.userData.a = 0.55;
    g.add(blk, cable, dust, crack);
    return tt => {
      const y = tt < 0 ? 0.28 + 4.5 * Math.min(1, (-tt / 0.75) ** 2) : 0.28 - Math.max(0, tt - 1) * 0.3;
      blk.position.set(P.x, y, P.z);
      orient(cable, _b.set(P.x, y + 0.28, P.z), _c.set(P.x, 9, P.z), 0.03);
      dust.visible = crack.visible = tt >= 0;
      if (tt >= 0) {
        dust.position.set(P.x, 0.04, P.z);
        dust.scale.setScalar(0.8 + ease(tt / 0.6) * 2.4);
        dust.material.opacity = Math.max(0, 1 - tt / 0.8);
        crack.position.set(P.x, 0.02, P.z);
        crack.scale.setScalar(1.6 * ease(tt / 0.15));
        if (!e._boom) {
          e._boom = 1;
          R3D.flash(_a.set(P.x, 0.5, P.z), '#ffd8a0', 9, 0.5);
        }
      }
    };
  },
  /* Y Tế: chữ thập xanh khổng lồ + mưa dấu "+" hồi máu */
  yt(e, g) {
    const P = e._al,
      cross = new THREE.Group();
    [
      [0.35, 1.2],
      [1.2, 0.35],
    ].forEach(([w, h]) => {
      const m = mesh(FG.box, smat('#46d17a', { glow: 1.4 }));
      m.scale.set(w, h, 0.3);
      cross.add(m);
    });
    g.add(cross);
    const rain = [];
    for (let i = 0; i < 26; i++) {
      const s = spriteOf(TX.text('+', '#46d17a'), 0.3);
      s.userData = { x: P.x + (Math.random() - 0.5) * 5.5, z: P.z + (Math.random() - 0.5) * 2.8, ph: Math.random() };
      rain.push(s);
      g.add(s);
    }
    const disc = mesh(FG.gDisc, gm('#46d17a', 0.35, true, 1.6));
    g.add(disc);
    return tt => {
      cross.position.set(P.x, 1.2 + ease((tt + 0.75) / 0.9) * 1.4, P.z);
      cross.rotation.y = (tt + 1) * 3;
      cross.scale.setScalar(0.4 + ease((tt + 0.75) / 0.5) * 0.6);
      disc.position.set(P.x, 0.03, P.z);
      disc.scale.set(3, 1, 1.8);
      rain.forEach(s => {
        const q = (Math.max(0, tt) * 1.3 + s.userData.ph) % 1;
        s.visible = tt > 0;
        s.position.set(s.userData.x, 3 - q * 3, s.userData.z);
      });
    };
  },
  /* Ẩm Thực: nồi lẩu khổng lồ sôi sùng sục giữa đội địch */
  at(e, g) {
    const P = e._ec,
      pot = new THREE.Group(),
      body = mesh(new THREE.CylinderGeometry(1, 0.85, 0.7, 28, 1, true), smat('#7a1a12', { metal: 1 })),
      soup = mesh(FG.gDisc, smat('#ff7a1a', { glow: 1.6 })),
      rim = mesh(FG.torus, smat('#c8a165', { metal: 1 }));
    body.material.side = THREE.DoubleSide;
    body.position.y = 0.45;
    soup.position.y = 0.72;
    soup.scale.setScalar(0.96);
    rim.position.y = 0.8;
    rim.scale.set(1, 2.5, 1);
    pot.add(body, soup, rim);
    const flames = [],
      steam = [];
    for (let i = 0; i < 10; i++) {
      const f = mesh(FG.cone, smat(i % 2 ? '#ffd21f' : '#ff5a1a', { glow: 2 }));
      f.userData.a = (i / 10) * Math.PI * 2;
      flames.push(f);
      pot.add(f);
    }
    for (let i = 0; i < 8; i++) {
      const s = mesh(FG.sph, gm('#ffffff', 0.35, false, 1));
      s.userData.ph = i / 8;
      steam.push(s);
      pot.add(s);
    }
    g.add(pot);
    return tt => {
      pot.visible = tt > -0.25;
      pot.position.set(P.x, 0, P.z);
      const pop = tt < 0 ? ease((tt + 0.25) / 0.25) : 1 + Math.sin(Math.min(tt, 0.4) * 20) * 0.06 * (1 - tt / 0.4);
      pot.scale.setScalar(Math.max(0.01, pop) * (tt > 1.4 ? Math.max(0.01, 1 - (tt - 1.4) / 0.4) : 1));
      flames.forEach((f, i) => {
        const a = f.userData.a;
        f.position.set(Math.cos(a) * 1.05, 0.15, Math.sin(a) * 1.05);
        f.scale.set(0.12, 0.35 + Math.abs(Math.sin(NOW * 12 + i)) * 0.3, 0.12);
      });
      steam.forEach(s => {
        const q = (NOW * 0.8 + s.userData.ph) % 1;
        s.position.set(Math.sin(s.userData.ph * 9) * 0.5, 0.8 + q * 1.6, Math.cos(s.userData.ph * 9) * 0.4);
        s.scale.setScalar(0.15 + q * 0.3);
        s.material.opacity = 0.4 * (1 - q);
      });
    };
  },
  /* Kinh Doanh: đồng xu vàng khổng lồ xoay rồi đập xuống */
  kd(e, g) {
    const P = e._ec,
      face = new THREE.MeshStandardMaterial({
        map: TX.emoji('coin'),
        metalness: 0.5,
        roughness: 0.3,
        transparent: true,
        emissive: c3('#ffd21f').c,
        emissiveIntensity: 0.25,
      }),
      side = smat('#f0b400', { metal: 1, glow: 0.3 }),
      coin = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.16, 40), [side, face, face]),
      wave = mesh(FG.gRing, gm('#ffd21f', 1, true, 2.6));
    coin.geometry.userData.own = true;
    coin.castShadow = true;
    g.add(coin, wave);
    return tt => {
      const y = tt < 0 ? 1 + 3 * Math.min(1, (-tt / 0.75) ** 1.5) : 1 + Math.max(0, 0.35 - tt) * 0.5;
      coin.position.set(P.x, y, P.z);
      coin.rotation.set(PI2, 0, NOW * (tt < 0 ? 10 : 3));
      coin.scale.setScalar(0.85);
      wave.visible = tt >= 0;
      if (tt >= 0) {
        wave.position.set(P.x, 0.05, P.z);
        wave.scale.setScalar(0.5 + ease(tt / 0.7) * 3.5);
        wave.material.opacity = Math.max(0, 1 - tt / 0.8);
        if (!e._boom) {
          e._boom = 1;
          R3D.flash(_a.set(P.x, 1, P.z), '#ffd21f', 10, 0.6);
        }
      }
    };
  },
  /* IT: lưới khối dữ liệu nhiễu sóng + "404" rồi sụp đổ */
  it(e, g) {
    const P = e._ec,
      cubes = [];
    for (let i = 0; i < 12; i++) {
      const c = mesh(FG.box, gm(i % 3 ? '#38e0ff' : '#7b5cf0', 0.8, true, 2.2, { wireframe: true }));
      c.userData = {
        x: ((i % 4) - 1.5) * 0.9,
        z: (Math.floor(i / 4) - 1) * 0.9,
        y: 1.4 + Math.random() * 0.8,
        s: 0.35 + Math.random() * 0.3,
      };
      cubes.push(c);
      g.add(c);
    }
    const t404 = spriteOf(TX.text('404', '#38e0ff'), 0.9);
    g.add(t404);
    return tt => {
      t404.position.set(P.x, 2.7, P.z);
      t404.material.opacity = tt < 0 ? 0 : Math.floor(NOW * 12) % 3 ? 1 : 0.3;
      cubes.forEach((c, i) => {
        const u = c.userData,
          jit = tt >= 0 && tt < 0.6 ? (Math.random() - 0.5) * 0.15 : 0,
          fall = tt > 0.6 ? (tt - 0.6) ** 2 * 6 : 0;
        c.position.set(P.x + u.x + jit, Math.max(u.s / 2, u.y - fall), P.z + u.z + jit);
        c.rotation.set(NOW * (1 + i * 0.1), NOW * 0.7, 0);
        c.scale.setScalar(u.s * ease((tt + 0.75) / 0.5));
        c.visible = tt < 0 || Math.random() > 0.15;
      });
    };
  },
  /* Giáo Dục: bảng đen mọc lên sau lưng địch, loa phóng vòng âm thanh */
  gd(e, g) {
    const P = e._ec,
      dir = e.side ? 1 : -1,
      board = PB.build([
        ['box', '#7a4a26', [0, 1.1, 0], [2.4, 1.3, 0.1]],
        ['box', '#2f5d3a', [0, 1.1, 0.06 * -dir], [2.2, 1.1, 0.02]],
        ['box', '#7a4a26', [-1, 0.25, 0], [0.08, 0.5, 0.08]],
        ['box', '#7a4a26', [1, 0.25, 0], [0.08, 0.5, 0.08]],
      ]),
      txt = spriteOf(TX.text(L('TRẬT TỰ!', 'ORDER!'), '#ffffff'), 0.45),
      rings = [0, 1, 2].map(() => mesh(FG.torus, gm('#ffd21f', 1, true, 2.4)));
    board.traverse(m => m.material && ((m.material = m.material.clone()), (m.material.transparent = true)));
    g.add(board, txt, ...rings);
    return tt => {
      const rise = ease((tt + 0.75) / 0.6);
      board.position.set(P.x, -1.6 + rise * 1.6, P.z + dir * 1.6);
      board.rotation.y = e.side ? Math.PI : 0;
      txt.position.set(P.x, 1.2 + rise * 0.0, P.z + dir * 1.5 - dir * 0.15);
      txt.material.opacity = tt > -0.2 ? 1 : 0;
      rings.forEach((r, i) => {
        const q = ((Math.max(0, tt) * 1.2 + i / 3) % 1) * (tt >= 0 ? 1 : 0);
        r.position.set(P.x, 1.1, P.z + dir * (1.4 - q * 2.2));
        r.rotation.x = PI2;
        r.scale.set(0.3 + q * 1.4, 1, 0.3 + q * 1.4);
        r.material.opacity = tt >= 0 ? 1 - q : 0;
      });
    };
  },
  /* Văn Phòng: bong bóng tin đồn bay trên đầu từng kẻ địch, quầng tím */
  vp(e, g) {
    const E = C.f.filter(f => f.alive && f.side !== e.side).slice(0, 8),
      words = LANG === 'en' ? ['psst', '!!', '...', '???'] : ['xì xào', '!!', '...', '???'],
      items = E.map((f, i) => {
        const b = new THREE.Group(),
          ball = mesh(FG.sph, smat('#ffffff')),
          tail = mesh(FG.cone, smat('#ffffff')),
          t = spriteOf(TX.text(words[i % words.length], '#9b3fd1'), 0.2);
        ball.scale.set(0.42, 0.26, 0.2);
        tail.scale.set(0.08, 0.18, 0.08);
        tail.position.set(-0.12, -0.25, 0);
        tail.rotation.z = Math.PI + 0.4;
        t.position.z = 0.22;
        b.add(ball, tail, t);
        g.add(b);
        return { f, b, ph: i * 0.7 };
      }),
      haze = mesh(FG.gDisc, gm('#9b3fd1', 0.3, true, 1.6));
    g.add(haze);
    return tt => {
      haze.position.copy(e._ec).setY(0.03);
      haze.scale.set(3.2, 1, 2);
      items.forEach(({ f, b, ph }) => {
        b.visible = tt > -0.2;
        W3.foot(f.px, f.py, b.position);
        b.position.y = 1.55 + Math.sin(NOW * 4 + ph) * 0.08;
        b.scale.setScalar(ease((tt + 0.2) / 0.3));
      });
    };
  },
  /* Bảo Kê: mái vòm thép lục giác phủ cả đội */
  bk(e, g) {
    const P = e._al,
      dome = new THREE.Group(),
      shell = mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, PI2), gm('#a8d4ff', 0.16, true, 1.6)),
      wire = mesh(new THREE.IcosahedronGeometry(1.01, 2), gm('#a8d4ff', 0.6, true, 2.4, { wireframe: true }));
    shell.geometry.userData.own = wire.geometry.userData.own = true;
    dome.add(shell, wire);
    g.add(dome);
    return tt => {
      dome.position.copy(P);
      const s = ease((tt + 0.4) / 0.5);
      dome.scale.set(3.4 * s, 2.2 * s, 2.4 * s);
      wire.rotation.y = NOW * 0.3;
      dome.visible = tt > -0.4;
    };
  },
  /* Cày Cuốc: cột lửa đỏ trên từng đồng minh + đồng hồ/trăng xoay (tăng ca xuyên đêm) */
  cc(e, g) {
    const A = C.f.filter(f => f.alive && f.side === e.side),
      cols = A.map(f => {
        const m = mesh(
          FG.wall,
          new THREE.MeshBasicMaterial({
            map: TX.fade(),
            color: c3('#ff5a5f').c.clone().multiplyScalar(2.4),
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
          }),
        );
        g.add(m);
        return { f, m };
      }),
      clock = spriteOf(TX.emoji('⏰'), 1),
      moon = spriteOf(TX.emoji('🌙'), 0.7);
    g.add(clock, moon);
    return tt => {
      const s = ease((tt + 0.3) / 0.4);
      cols.forEach(({ f, m }) => {
        m.visible = f.alive && tt > -0.3;
        W3.foot(f.px, f.py, m.position);
        m.scale.set(0.35, 2.2 * s, 0.35);
        m.rotation.y = NOW * 4;
      });
      clock.position.copy(e._al).setY(2.3);
      clock.material.rotation = Math.sin(NOW * 20) * 0.2;
      clock.scale.setScalar(0.9 * s);
      moon.position.copy(e._al).add(_a.set(Math.cos(NOW * 2) * 1.2, 2.5, Math.sin(NOW * 2) * 0.6));
      moon.scale.setScalar(0.6 * s);
    };
  },
  /* Remote: laptop khổng lồ mở nắp, phát sóng Wi-Fi */
  rm(e, g) {
    const P = e._al,
      lap = new THREE.Group(),
      base = mesh(FG.box, smat('#cfd6de', { metal: 1 })),
      lid = new THREE.Group(),
      screen = mesh(FG.box, smat('#2b2350')),
      glow = mesh(
        FG.plane,
        new THREE.MeshBasicMaterial({
          map: TX.grid(),
          color: c3('#38e0ff').c.clone().multiplyScalar(1.8),
          transparent: true,
          toneMapped: false,
        }),
      );
    base.scale.set(1.4, 0.06, 0.9);
    screen.scale.set(1.4, 0.9, 0.05);
    screen.position.y = 0.45;
    glow.scale.set(1.28, 0.8, 1);
    glow.position.set(0, 0.45, 0.03);
    lid.add(screen, glow);
    lid.position.set(0, 0.03, -0.45);
    lap.add(base, lid);
    const waves = [0, 1, 2].map(() =>
      mesh(new THREE.TorusGeometry(1, 0.05, 6, 24, Math.PI / 2), gm('#38e0ff', 1, true, 2.6)),
    );
    waves.forEach(w => (w.geometry.userData.own = true));
    g.add(lap, ...waves);
    return tt => {
      lap.position.copy(P).setY(1.4 + Math.sin(NOW * 2) * 0.05);
      lap.rotation.y = e.side ? Math.PI : 0;
      lid.rotation.x = -ease((tt + 0.75) / 0.6) * 1.75 + 0.05;
      lap.scale.setScalar(ease((tt + 0.75) / 0.3));
      waves.forEach((w, i) => {
        const q = (Math.max(0, tt) * 1.5 + i / 3) % 1;
        w.visible = tt >= 0;
        w.position.copy(P).setY(2.4);
        w.rotation.set(0, 0, Math.PI / 4);
        w.scale.setScalar(0.3 + q * 1.2);
        w.material.opacity = 1 - q;
      });
    };
  },
  /* Đâm Lén: hai lưỡi dao khổng lồ chém chéo xuống nạn nhân + khói đen */
  dl(e, g) {
    const E = C.f.filter(f => f.alive && f.side !== e.side),
      v = E.reduce((p, q) => (q.hp < p.hp ? q : p), E[0]),
      P = v ? W3.foot(v.px, v.py, new THREE.Vector3()) : e._ec.clone(),
      blades = [-1, 1].map(s => {
        const b = new THREE.Group(),
          blade = mesh(FG.cone, smat('#dfe6ee', { metal: 1, glow: 0.2 })),
          hilt = mesh(FG.box, smat('#262626'));
        blade.scale.set(0.12, 1.6, 0.04);
        blade.rotation.z = Math.PI;
        hilt.scale.set(0.35, 0.08, 0.08);
        hilt.position.y = 0.85;
        b.add(blade, hilt);
        b.userData.s = s;
        g.add(b);
        return b;
      }),
      smoke = [0, 1, 2, 3, 4, 5].map(i => {
        const m = mesh(
          FG.sph,
          new THREE.MeshBasicMaterial({ color: 0x1b1a17, transparent: true, opacity: 0.6, depthWrite: false }),
        );
        m.userData.a = (i / 6) * Math.PI * 2;
        g.add(m);
        return m;
      });
    return tt => {
      blades.forEach(b => {
        const s = b.userData.s,
          q = ease((tt + 0.3) / 0.3);
        b.visible = tt > -0.3 && tt < 1.2;
        b.position.set(P.x + s * (1.2 - q * 1.2), 3 - q * 2.1, P.z);
        b.rotation.z = s * (0.9 - q * 0.4);
      });
      smoke.forEach(m => {
        const q = Math.max(0, tt) / 1.2;
        m.visible = tt >= 0;
        m.position.set(P.x + Math.cos(m.userData.a) * q * 1.2, 0.3 + q * 0.5, P.z + Math.sin(m.userData.a) * q * 0.9);
        m.scale.setScalar(0.25 + q * 0.4);
        m.material.opacity = 0.6 * (1 - q);
      });
    };
  },
  /* Hậu Cần: thùng tiếp tế thả dù xuống từng đồng minh */
  hc(e, g) {
    const A = C.f.filter(f => f.alive && f.side === e.side),
      drops = A.map((f, i) => {
        const d = new THREE.Group(),
          box = mesh(FG.box, smat('#b08550')),
          band = mesh(FG.box, smat('#e0368f', { glow: 0.4 })),
          chute = mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, PI2), smat('#ff8fc7'));
        chute.geometry.userData.own = true;
        chute.material.side = THREE.DoubleSide;
        box.scale.set(0.34, 0.3, 0.34);
        band.scale.set(0.36, 0.06, 0.36);
        chute.scale.set(0.6, 0.35, 0.6);
        chute.position.y = 0.95;
        d.add(box, band, chute);
        for (let j = 0; j < 4; j++) {
          const s = mesh(FG.tube, smat('#ffffff'));
          orient(
            s,
            _a.set(j < 2 ? -0.15 : 0.15, 0.15, j % 2 ? -0.15 : 0.15),
            _b.set(j < 2 ? -0.55 : 0.55, 0.95, j % 2 ? -0.55 : 0.55),
            0.01,
          );
          d.add(s);
        }
        g.add(d);
        return { f, d, dl: i * 0.08 };
      });
    return tt => {
      drops.forEach(({ f, d, dl }) => {
        const q = ease((tt + 0.75 - dl) / 0.9);
        d.visible = f.alive && tt > -0.75 + dl;
        W3.foot(f.px, f.py, d.position);
        d.position.y = 4.5 * (1 - q) + 0.15;
        d.position.x += 0.35;
        d.rotation.z = Math.sin(NOW * 3 + dl * 10) * 0.12 * (1 - q);
        d.children[2].scale.y = 0.35 * (q >= 1 ? Math.max(0.05, 1 - (tt - 0.2) * 3) : 1);
      });
    };
  },
  /* Sếp: vương miện vàng bay lên trên đội + cột sáng vàng */
  sep(e, g) {
    const P = e._al,
      crown = new THREE.Group(),
      gold = smat('#ffd21f', { metal: 1, glow: 0.6 }),
      ring = mesh(new THREE.CylinderGeometry(0.6, 0.55, 0.32, 28, 1, true), gold),
      pillar = mesh(
        FG.wall,
        new THREE.MeshBasicMaterial({
          map: TX.fade(),
          color: c3('#ffd21f').c.clone().multiplyScalar(2.2),
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        }),
      );
    ring.geometry.userData.own = true;
    ring.material.side = THREE.DoubleSide;
    crown.add(ring);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2,
        sp = mesh(FG.cone, gold),
        gem = mesh(FG.sph, smat(i % 2 ? '#d7262e' : '#1f4fd1', { glow: 1.2 }));
      sp.scale.set(0.11, 0.3, 0.11);
      sp.position.set(Math.cos(a) * 0.58, 0.3, Math.sin(a) * 0.58);
      gem.scale.setScalar(0.06);
      gem.position.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6);
      crown.add(sp, gem);
    }
    g.add(crown, pillar);
    return tt => {
      const s = ease((tt + 0.75) / 0.7);
      crown.position.copy(P).setY(0.6 + s * 2);
      crown.rotation.y = NOW * 2;
      crown.scale.setScalar(s * 1.2);
      pillar.position.copy(P);
      pillar.scale.set(1.6, 5 * ease(tt / 0.4), 1.6);
      pillar.visible = tt >= 0;
    };
  },
};
H.combo = {
  make: e => {
    const g = new THREE.Group(),
      T = TR[e.key];
    e._al = sideCenter(e.side);
    e._ec = sideCenter(e.side ? 0 : 1);
    e._ac = W3.foot((e.a.px + e.b.px) / 2, (e.a.py + e.b.py) / 2);
    const sig = mesh(
        FG.gPlane,
        new THREE.MeshBasicMaterial({
          map: TX.sigil(e.key),
          color: c3(T.c).c.clone().multiplyScalar(2.4),
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
      ring = mesh(
        FG.gPlane,
        new THREE.MeshBasicMaterial({
          map: TX.ring(true),
          color: c3(T.c).c.clone().multiplyScalar(2),
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
      emb = new THREE.Group(),
      shape = mesh(
        T.k === 'g' ? FG.box : new THREE.CylinderGeometry(0.55, 0.55, 0.22, 3),
        smat(T.c, { glow: 0.9, metal: 1 }),
      ),
      lbl = spriteOf(TX.emoji(T.e), 0.42);
    shape.geometry.userData.own = T.k !== 'g';
    if (T.k === 'g') shape.scale.set(0.7, 0.7, 0.2);
    else shape.rotation.x = PI2;
    lbl.position.z = 0.2;
    emb.add(shape, lbl);
    g.add(sig, ring, emb);
    e._upd = (COMBO3D[e.key] || (() => () => {}))(e, g);
    g.userData = { sig, ring, emb };
    return g;
  },
  upd: (e, k, o) => {
    const { sig, ring, emb } = o.userData,
      t = e.t,
      grow = ease(t / 0.35),
      out = k > 0.82 ? Math.max(0, (1 - k) / 0.18) : 1;
    sig.position.copy(e._ac).setY(0.04);
    sig.scale.setScalar(2.6 * grow);
    sig.rotation.y = t * 1.2;
    sig.material.opacity = out;
    ring.position.copy(sig.position).setY(0.05);
    ring.scale.setScalar(3.3 * grow);
    ring.rotation.y = -t * 2;
    ring.material.opacity = out * 0.8;
    emb.position.copy(e._ac).setY(0.6 + ease(t / 0.6) * 1.8);
    emb.rotation.y = t * 5;
    emb.scale.setScalar(Math.min(1, t * 4) * (t > 1.3 ? Math.max(0.01, 1 - (t - 1.3) / 0.4) : 1));
    e._upd(t - COMBO_HIT);
    if (k > 0.85) setOp(o, out);
    if (!e._fl) {
      e._fl = 1;
      R3D.flash(_a.copy(e._ac).setY(1), TR[e.key].c, 7, 0.8);
    }
  },
};
