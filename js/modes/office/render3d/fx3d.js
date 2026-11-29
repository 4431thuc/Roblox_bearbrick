'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- Three.js: hiệu ứng chiêu ----------
   Logic vẫn đẩy mô tả 2D vào C.fx qua fx({k:'...'}) (xem render/effects.js, data/skill-vis.js).
   Mỗi loại k có một handler 3D: make(e) tạo object lần đầu, upd(e, k, o) cập nhật theo tiến độ k∈[0,1).
   Loại "hud" vẽ lên lớp 2D phía trên (chữ sát thương, con dấu, nháy màn hình).
   Object không còn được vẽ trong frame (hết hạn / trận kết thúc) sẽ tự bị gỡ (mark & sweep). */
const FX3 = { live: new Set(), H: {}, glyphs: [], gN: 0, pN: 0 };
const FG = (() => {
  const flat = g => (g.rotateX(-Math.PI / 2), g);
  return {
    ring: new THREE.RingGeometry(0.82, 1, 48),
    ringThin: new THREE.RingGeometry(0.9, 1, 64),
    gRing: flat(new THREE.RingGeometry(0.85, 1, 64)),
    gDisc: flat(new THREE.CircleGeometry(1, 48)),
    gPlane: flat(new THREE.PlaneGeometry(1, 1)),
    plane: new THREE.PlaneGeometry(1, 1),
    wall: new THREE.CylinderGeometry(1, 1, 1, 48, 1, true).translate(0, 0.5, 0),
    tube: new THREE.CylinderGeometry(1, 1, 1, 10, 1, true),
    sph: new THREE.SphereGeometry(1, 20, 14),
    box: new THREE.BoxGeometry(1, 1, 1),
    brick: new THREE.BoxGeometry(0.2, 0.11, 0.12),
    torus: new THREE.TorusGeometry(1, 0.035, 6, 48).rotateX(Math.PI / 2),
    arc: new THREE.TorusGeometry(1, 0.03, 6, 24, 1.2).rotateX(Math.PI / 2),
    slash: new THREE.RingGeometry(0.76, 1, 28, 1, 0, 1.9),
    slashCore: new THREE.RingGeometry(0.86, 0.95, 28, 1, 0, 1.9),
    shout: new THREE.RingGeometry(0.9, 1, 24, 1, Math.PI * 0.1, Math.PI * 0.8),
    cone: new THREE.ConeGeometry(1, 1, 12),
  };
})();
const _a = new THREE.Vector3(),
  _b = new THREE.Vector3(),
  _c = new THREE.Vector3(),
  _up = new THREE.Vector3(0, 1, 0),
  _q = new THREE.Quaternion();
const mesh = (g, m) => new THREE.Mesh(g, m);
const bb = o => o.quaternion.copy(R3D.camera.quaternion); // billboard
const fadeOut = k => (k > 0.75 ? (1 - k) / 0.25 : 1);
// material có thể là mảng (mesh nhiều mặt, vd. đồng xu combo Kinh Doanh)
const setOp = (o, a) =>
  o.traverse(m => m.material && [].concat(m.material).forEach(mt => (mt.opacity = a * (mt.userData.a ?? 1))));
function gm(c, op = 1, add = true, boost = 2.2, extra) {
  const m = gmat(c, op, add, boost, extra);
  m.userData.a = m.opacity;
  return m;
}
/* đặt một cylinder nối A→B */
function orient(o, A, B, r) {
  _c.subVectors(B, A);
  const len = _c.length() || 0.001;
  o.position.copy(A).addScaledVector(_c, 0.5);
  o.quaternion.setFromUnitVectors(_up, _c.divideScalar(len));
  o.scale.set(r, len, r);
}
const footOf = (f, out = new THREE.Vector3()) => W3.foot(f.px, f.py, out);
/* toạ độ xuất phát của tia sét: nếu từ "trời" (y rất cao trên màn hình) thì lấy điểm thẳng trên đích */
function boltEnds(e) {
  W3.air(e.x2, e.y2, _b);
  if (e.y1 < 40 || (e.y2 - e.y1 > 150 && Math.abs(e.x2 - e.x1) < 60))
    _a.copy(_b).add(new THREE.Vector3(0.2, 4.5, -0.6));
  else W3.air(e.x1, e.y1, _a);
}

FX3.begin = function () {
  FX3.pN = 0;
  FX3.gN = 0;
  if (!FX3.parts) {
    FX3.parts = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.MeshBasicMaterial({ toneMapped: false }),
      1600,
    );
    FX3.parts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    FX3.parts.setColorAt(0, new THREE.Color());
    FX3.parts.frustumCulled = false;
    FX3.parts.count = 0;
    R3D.fxRoot.add(FX3.parts);
  }
};
/* Một hiệu ứng lỗi không được làm chết vòng lặp rAF (cả màn chơi sẽ đứng hình):
   báo lỗi một lần cho mỗi loại k rồi cho hiệu ứng đó hết hạn ngay. */
FX3.failed = {};
FX3.draw = function (e, k) {
  try {
    FX3.drawOne(e, k);
  } catch (err) {
    if (!FX3.failed[e.k]) {
      FX3.failed[e.k] = 1;
      console.error(`[fx3d] hiệu ứng '${e.k}' lỗi, đã bỏ qua:`, err);
    }
    e.t = e.d; // tickFx sẽ gỡ ở frame sau
  }
};
FX3.drawOne = function (e, k) {
  if (e.k === 'part') return FX3.part(e, k);
  const h = FX3.H[e.k];
  if (!h) return;
  if (h.hud) return R3D.hud.push(() => h.hud(e, k));
  if (!e._3) {
    e._3 = { o: h.make(e) };
    if (e._3.o) R3D.fxRoot.add(e._3.o);
    FX3.live.add(e);
  }
  e._3.seen = R3D.frameNo;
  if (e._3.o && h.upd) h.upd(e, k, e._3.o);
};
FX3.track = function (key, make, upd) {
  if (!key._3) {
    key._3 = { o: make() };
    R3D.fxRoot.add(key._3.o);
    FX3.live.add(key);
  }
  key._3.seen = R3D.frameNo;
  upd(key._3.o);
};
FX3.end = function () {
  const P = FX3.parts;
  P.count = FX3.pN;
  P.instanceMatrix.needsUpdate = true;
  if (P.instanceColor) P.instanceColor.needsUpdate = true;
  for (let i = FX3.gN; i < FX3.glyphs.length; i++) FX3.glyphs[i].visible = false;
  FX3.live.forEach(e => {
    if (e._3.seen === R3D.frameNo) return;
    const o = e._3.o;
    if (o) {
      R3D.fxRoot.remove(o);
      o.traverse(m => {
        // material có thể là mảng (vd. đồng xu combo Kinh Doanh: cạnh + 2 mặt)
        if (m.material) [].concat(m.material).forEach(mt => mt && mt.dispose && mt.dispose());
        if (m.geometry && m.geometry.userData.own) m.geometry.dispose();
      });
    }
    FX3.live.delete(e);
    delete e._3;
  });
};
/* ---- hạt: hình khối phát sáng (instanced) hoặc ký tự/emoji/đồng xu (sprite dùng lại) ---- */
const _m4 = new THREE.Matrix4(),
  _pc = new THREE.Color(),
  _s = new THREE.Vector3(),
  _qi = new THREE.Quaternion();
FX3.glyph = function () {
  let s = FX3.glyphs[FX3.gN];
  if (!s) {
    s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
    FX3.glyphs.push(s);
    R3D.fxRoot.add(s);
  }
  FX3.gN++;
  s.visible = true;
  return s;
};
FX3.part = function (e, k) {
  if (!e._p) {
    const o = W3.air(e.x, e.y);
    e._p = { y0: e.y, X: o, vz: ((Math.random() - 0.5) * Math.hypot(e.vx, e.vy)) / CELL };
  }
  const p = e._p,
    y = Math.max(0.03, p.X.y + (p.y0 - e.y) / W3.VH),
    z = p.X.z + p.vz * e.t,
    x = W3.x(e.x);
  if (e.glyph) {
    const s = FX3.glyph(),
      coin = e.glyph === 'coin',
      tex = coin ? TX.emoji('coin') : e.emo ? TX.emoji(e.glyph) : TX.text(e.glyph, e.c || '#fff'),
      sz = coin ? (e.sz * 2.2) / W3.VH : e.emo ? (e.sz / W3.VH) * 1.15 : ((e.sz + 4) / W3.VH) * 1.3,
      asp = tex.userData.aspect || 1;
    if (s.material.map !== tex) {
      s.material.map = tex;
      s.material.needsUpdate = true;
    }
    s.material.opacity = e.emo ? 1 : 1 - k;
    s.position.set(x, y, z);
    s.scale.set(sz * asp * (coin ? Math.abs(Math.cos(NOW * 10 + e.vx)) + 0.1 : 1), sz, 1);
    return;
  }
  if (FX3.pN >= 1600) return;
  const sc = (e.sz / W3.VH) * 0.8 * (1 - k * 0.6);
  _m4.compose(_s.set(x, y, z), _qi, _a.set(sc, sc, sc));
  FX3.parts.setMatrixAt(FX3.pN, _m4);
  FX3.parts.setColorAt(FX3.pN, _pc.copy(c3(e.c || '#fff').c).multiplyScalar(2.4));
  FX3.pN++;
};
/* ---- đạn bay (đánh thường tầm xa + kỹ năng nhiều mục tiêu) ---- */
FX3.projectiles = function () {
  C.proj.forEach(p => {
    if (p.delay > 0) return;
    FX3.track(
      p,
      () => {
        if (p.src) p.src._shot = NOW; // kích hoạt hoạt ảnh bắn/ném của tướng
        const g = new THREE.Group(),
          s = spriteOf(TX.emoji(p.glyph), (p.gs / W3.VH) * 1.3),
          tr = mesh(FG.tube, gm(p.c, 0.6, true, 2));
        g.add(s, tr);
        g.userData = { s, tr };
        return g;
      },
      g => {
        const { s, tr } = g.userData;
        _a.set(W3.x(p.x), 0.66, W3.z(p.y + 16));
        s.position.copy(_a);
        s.material.rotation = p.rot || 0;
        if (p.ox != null) {
          _b.set(W3.x(p.x - (p.x - p.ox) * 4), 0.66, W3.z(p.y - (p.y - p.oy) * 4 + 16));
          orient(tr, _b, _a, p.gs / W3.VH / 8);
          tr.visible = true;
        } else tr.visible = false;
      },
    );
  });
};
/* ---- vùng cảnh báo khi tung chiêu lớn ---- */
FX3.telegraphs = function () {
  const SP = C.spot;
  if (!SP || !SP.tel) return;
  const p = SP.f.casting ? SP.f.casting.t / SP.f.casting.ct : 1;
  SP.tel.forEach(tl => {
    if (tl.k === 'area')
      FX3.track(
        tl,
        () => {
          const g = new THREE.Group(),
            disc = mesh(FG.gDisc, gm('#ff3b30', 0.16, false, 1)),
            fill = mesh(FG.gDisc, gm('#ff3b30', 0.35, true, 1.6)),
            ring = mesh(
              FG.gPlane,
              new THREE.MeshBasicMaterial({
                map: TX.ring(true),
                color: c3(tl.c).c.clone().multiplyScalar(2),
                transparent: true,
                depthWrite: false,
                toneMapped: false,
              }),
            );
          g.add(disc, fill, ring);
          g.userData = { fill, ring };
          return g;
        },
        g => {
          W3.ground(tl.x, tl.y, g.position);
          const r = tl.r / CELL;
          g.scale.set(r, 1, r * 0.9);
          g.userData.fill.scale.setScalar(Math.max(0.01, p));
          g.userData.ring.scale.setScalar(2.1);
          g.userData.ring.rotation.y = NOW * 0.8;
        },
      );
    else if (tl.u && tl.u.alive)
      FX3.track(
        tl,
        () => {
          const g = new THREE.Group(),
            m = new THREE.MeshBasicMaterial({
              map: TX.ring(tl.k === 'ally'),
              color: c3(tl.c).c.clone().multiplyScalar(2.2),
              transparent: true,
              depthWrite: false,
              toneMapped: false,
            });
          if (tl.k === 'ally') {
            const r = mesh(FG.gPlane, m);
            r.scale.setScalar(1.15);
            r.position.y = 0.03;
            g.add(r);
          } else {
            const r = mesh(FG.plane, m);
            g.add(r);
            for (let i = 0; i < 4; i++) {
              const t = mesh(FG.box, gm(tl.c, 1, true, 2.2));
              t.scale.set(0.16, 0.025, 0.01);
              t.position.set(Math.cos((i * Math.PI) / 2) * 0.5, Math.sin((i * Math.PI) / 2) * 0.5, 0);
              t.rotation.z = (i * Math.PI) / 2;
              r.add(t);
            }
          }
          g.userData.ret = tl.k !== 'ally';
          return g;
        },
        g => {
          footOf(tl.u, g.position);
          if (g.userData.ret) {
            const r = g.children[0];
            r.position.set(0, 0.6, 0);
            bb(r);
            r.rotateZ(NOW * 3);
            r.scale.setScalar(((tl.sm ? 18 : 26) / W3.VH) * 2.2 * (1.15 - 0.15 * p));
          } else g.children[0].rotation.y = NOW * 1.5;
        },
      );
  });
};

/* ================= handler theo loại hiệu ứng ================= */
const H = FX3.H;
/* ---- lớp HUD 2D ---- */
const hudAt = (e, x, y) => Object.assign({}, e, { x, y });
H.txt = {
  hud: (e, k) => {
    const [x, y] = R3D.boardToScreen(e.x, e.y);
    hudText(hudAt(e, x, y), k);
  },
};
H.stamp = {
  hud: (e, k) => {
    const [x, y] = R3D.boardToScreen(e.x, e.y);
    hudStamp(hudAt(e, x, y), k);
  },
};
H.castname = {
  hud: (e, k) => {
    if (!e.f.alive) return;
    const [x, y] = R3D.toScreen(footOf(e.f, _a).setY(1.45));
    ctx.save();
    ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : Math.min(1, k * 8);
    ctx.font = '900 13px Inter,sans-serif';
    const w = ctx.measureText(e.s).width + 16,
      yy = y - (k > 0.75 ? (k - 0.75) * 40 : 0);
    ctx.fillStyle = 'rgba(27,23,18,.88)';
    ctx.beginPath();
    ctx.roundRect(x - w / 2, yy - 10, w, 20, 10);
    ctx.fill();
    ctx.strokeStyle = e.c;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffd84d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(e.s, x, yy + 1);
    ctx.restore();
  },
};
const screenFill = (style, a) => {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = style;
  ctx.fillRect(0, 0, TW, TH);
  ctx.restore();
};
H.flash = { hud: (e, k) => screenFill(e.c, 1 - k) };
H.siren = {
  make: () => new THREE.Group(),
  upd: (e, k) => {
    const red = Math.floor(NOW * 8) % 2;
    R3D.rim.color.set(red ? '#ff4040' : '#4070ff');
    R3D.rim.intensity = 4 * fadeOut(k);
    R3D.hud.push(() => screenFill(red ? '#ff2d2d' : '#2d6bff', 0.14 * fadeOut(k)));
  },
};
H.glitch = {
  hud: (e, k) => {
    const r = seeded(Math.floor(NOW * 20));
    ctx.save();
    ctx.globalAlpha = fadeOut(k);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = r() < 0.5 ? 'rgba(70,255,122,.35)' : 'rgba(255,50,120,.3)';
      ctx.fillRect(r() * TW, r() * TH, 40 + r() * 160, 3 + r() * 8);
    }
    ctx.restore();
  },
};
/* ---- vòng sáng ---- */
H.ring = {
  make: e => mesh(FG.ring, gm(e.c, 0.85, true, 2.4)),
  upd: (e, k, o) => {
    W3.air(e.x, e.y, o.position);
    bb(o);
    o.scale.setScalar((e.r / CELL) * 1.3 * (0.4 + 0.6 * k));
    setOp(o, 1 - k);
  },
};
H.charge = {
  make: e => {
    const g = new THREE.Group(),
      glow = spriteOf(TX.glow(), 1, { color: c3(e.c).c.clone().multiplyScalar(1.3), blending: THREE.AdditiveBlending });
    g.add(glow);
    for (let i = 0; i < 10; i++) {
      const s = mesh(FG.sph, gm(i % 2 ? '#ffffff' : e.c, 1, true, 2.5));
      s.scale.setScalar(0.035);
      g.add(s);
    }
    return g;
  },
  upd: (e, k, o) => {
    if (!e.f.alive) return (o.visible = false);
    footOf(e.f, o.position).y = 0.56;
    o.children[0].scale.setScalar(0.8 * (1 - k) + 0.35);
    o.children[0].material.opacity = (1 - k) * 0.55;
    for (let i = 1; i < o.children.length; i++) {
      const a = i * 0.63 + k * 5,
        r = 0.95 * (1 - k);
      o.children[i].position.set(Math.cos(a) * r, Math.sin(a * 1.7) * r * 0.6, Math.sin(a) * r);
    }
    if (!e._fl) {
      e._fl = 1;
      R3D.flash(o.position, e.c, 4, 0.6);
    }
  },
};
H.dash = {
  make: e => {
    const g = new THREE.Group(),
      st = mesh(FG.gPlane, gm(e.c || '#ffffff', 0.9, true, 2.2));
    g.add(st);
    if (e.ghost)
      for (let i = 1; i <= 3; i++) {
        const gh = CHIBI.instance(e.ghost, '');
        gh.root.scale.setScalar(gh.base * U3.S);
        gh.mat.emissive.copy(c3(e.c || '#fff').c).multiplyScalar(0.8);
        gh.root.userData.q = i / 4;
        g.add(gh.root);
        gh.root.userData.inst = gh;
      }
    return g;
  },
  upd: (e, k, o) => {
    W3.foot(e.x1, e.y1, _a);
    W3.foot(e.x2, e.y2, _b);
    const st = o.children[0];
    st.position.addVectors(_a, _b).multiplyScalar(0.5).setY(0.04);
    st.rotation.y = -Math.atan2(_b.z - _a.z, _b.x - _a.x);
    st.scale.set(_a.distanceTo(_b) + 0.3, 1, 0.28 * (1 - k) + 0.05);
    st.material.opacity = 1 - k;
    const yaw = Math.atan2(_b.x - _a.x, _b.z - _a.z);
    for (let i = 1; i < o.children.length; i++) {
      const r = o.children[i],
        q = r.userData.q,
        inst = r.userData.inst;
      r.position.lerpVectors(_a, _b, q);
      r.rotation.y = yaw;
      inst.mat.opacity = (1 - k) * 0.35 * q * 1.3;
      inst.om.uniforms.uO.value = inst.mat.opacity;
      inst.mat.depthWrite = false;
    }
  },
};
H.slash = {
  make: e => {
    const g = new THREE.Group(),
      a = mesh(FG.slash, gm(e.c, 1, true, 2.4)),
      b = mesh(FG.slashCore, gm('#ffffff', 1, true, 2.4));
    b.position.z = 0.01;
    g.add(a, b);
    return g;
  },
  upd: (e, k, o) => {
    W3.air(e.x - Math.cos(e.a) * 8, e.y - Math.sin(e.a) * 8, o.position);
    bb(o);
    o.rotateZ(-(e.a + 0.3 + k * 1.2));
    o.scale.setScalar(0.52 * (1 + k * 0.2));
    setOp(o, 1 - k);
  },
};
H.xslash = {
  make: e => {
    const g = new THREE.Group();
    [1, -1].forEach(s => {
      const a = mesh(FG.box, gm(e.c, 1, true, 2.4)),
        b = mesh(FG.box, gm('#ffffff', 1, true, 2.4));
      a.rotation.z = b.rotation.z = s * 0.785;
      b.position.z = 0.01;
      g.add(a, b);
    });
    return g;
  },
  upd: (e, k, o) => {
    W3.air(e.x, e.y, o.position);
    bb(o);
    const s = ((e.big ? 20 : 15) + (e.big || 0) * 6) / W3.VH,
      g = Math.min(1, k * 3);
    o.children.forEach((m, i) => {
      const q = Math.min(1, Math.max(0, g * 2 - (i >> 1)));
      m.scale.set(2.8 * s * q, i % 2 ? 0.025 : (8 * (1 - k) + 2) / W3.VH, 0.01);
    });
    setOp(o, 1 - k);
  },
};
H.punch = {
  make: e => {
    const g = new THREE.Group(),
      core = mesh(FG.sph, gm('#ffffff', 1, true, 2.6));
    g.add(core);
    for (let i = 0; i < 8; i++) {
      const r = mesh(FG.box, gm(e.c, 1, true, 2.4));
      r.userData.a = (i * Math.PI) / 4 + 0.3;
      g.add(r);
    }
    return g;
  },
  upd: (e, k, o) => {
    W3.air(e.x, e.y, o.position);
    bb(o);
    o.children[0].scale.setScalar(((e.big ? 15 : 11) / W3.VH) * (1 - k));
    const r0 = (6 + k * 10) / W3.VH,
      r1 = ((e.big ? 32 : 24) * (0.5 + k)) / W3.VH;
    for (let i = 1; i < o.children.length; i++) {
      const m = o.children[i],
        a = m.userData.a,
        mid = (r0 + r1) / 2;
      m.position.set(Math.cos(a) * mid, -Math.sin(a) * mid, 0);
      m.rotation.z = -a;
      m.scale.set(Math.max(0.01, r1 - r0), 0.06, 0.01);
    }
    setOp(o, 1 - k);
  },
};
H.beam = {
  make: e => {
    const g = new THREE.Group();
    g.add(mesh(FG.tube, gm(e.c, 1, true, 2.4)), mesh(FG.tube, gm('#ffffff', 1, true, 2.6)));
    return g;
  },
  upd: (e, k, o) => {
    W3.air(e.x1, e.y1, _a);
    W3.air(e.x2, e.y2, _b);
    const r = ((14 * (1 - k) + 2) / W3.VH) * 0.5;
    orient(o.children[0], _a, _b, r);
    orient(o.children[1], _a, _b, r * 0.4);
    setOp(o, 1 - k);
    if (!e._fl) {
      e._fl = 1;
      R3D.flash(_b, e.c, 5, 0.4);
    }
  },
};
H.wave = {
  make: e => {
    const g = new THREE.Group(),
      ring = mesh(FG.gRing, gm(e.c, 0.9, true, 2.4)),
      disc = mesh(FG.gDisc, gm(e.c, 0.25, true, 1.4)),
      wall = mesh(
        FG.wall,
        new THREE.MeshBasicMaterial({
          map: TX.fade(),
          color: c3(e.c).c.clone().multiplyScalar(2.2),
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        }),
      );
    wall.material.userData.a = 0.7;
    g.add(ring, disc, wall);
    return g;
  },
  upd: (e, k, o) => {
    W3.ground(e.x, e.y, o.position);
    const r = (e.r / CELL) * (0.25 + 0.75 * Math.min(1, k * 1.6));
    o.scale.set(r, 1, r);
    o.children[2].scale.y = 0.7 * (1 - k) + 0.05;
    setOp(o, 1 - k);
    if (!e._fl) {
      e._fl = 1;
      R3D.flash(o.position, e.c, 6, 0.5);
    }
  },
};
H.icon = {
  make: e => spriteOf(TX.emoji(e.s), 1),
  upd: (e, k, o) => {
    W3.air(e.x, e.y - k * 10, o.position);
    const s = (e.sz * (k < 0.18 ? (k / 0.18) * 1.35 : 1.35 - 0.35 * Math.min(1, (k - 0.18) * 4))) / W3.VH;
    o.scale.set(s * 1.2, s * 1.2, 1);
    o.material.opacity = fadeOut(k);
  },
};
H.bubble = {
  make: e => {
    const g = new THREE.Group();
    g.add(
      mesh(FG.sph, gm(e.c, 0.18, true, 1.6)),
      mesh(new THREE.IcosahedronGeometry(1, 1), gm(e.c, 0.7, true, 2, { wireframe: true })),
    );
    for (let i = 0; i < 4; i++) g.add(spriteOf(TX.text('✦', '#ffffff', 900, 64), 0.18));
    return g;
  },
  upd: (e, k, o) => {
    if (!e.f.alive) return (o.visible = false);
    footOf(e.f, o.position).y = 0.56;
    const r = ((24 + k * 14) / CELL) * 1.55;
    o.children[0].scale.setScalar(r);
    o.children[1].scale.setScalar(r * 1.02);
    o.children[1].rotation.y = NOW;
    for (let i = 2; i < o.children.length; i++) {
      const a = ((i - 2) * Math.PI) / 2 + k * 3;
      o.children[i].position.set(Math.cos(a) * r * 1.1, Math.sin(a * 2) * 0.2, Math.sin(a) * r * 1.1);
    }
    setOp(o, 1 - k);
  },
};
H.shout = {
  make: e => {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) g.add(mesh(FG.shout, gm(e.c, 1, true, 2.2)));
    return g;
  },
  upd: (e, k, o) => {
    W3.air(e.x, e.y, o.position);
    bb(o);
    o.children.forEach((m, i) => {
      const q = (k + i * 0.25) % 1;
      m.scale.setScalar(((10 + q * 50) / W3.VH) * 1.2);
      m.material.opacity = (1 - q) * (1 - k * 0.5);
    });
  },
};
H.arc = {
  make: e => {
    const g = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const s = spriteOf(TX.emoji(e.glyph), (e.sz / W3.VH) * 1.25 * (i ? 0.8 : 1));
      g.add(s);
    }
    return g;
  },
  upd: (e, k, o) => {
    W3.air(e.x1, e.y1, _a);
    W3.air(e.x2, e.y2, _b);
    const H0 = (e.h / W3.VH) * 1.2;
    o.children.forEach((s, i) => {
      const p = Math.max(0, Math.min(1, k) - i * 0.07);
      s.position.lerpVectors(_a, _b, p);
      s.position.y += H0 * 4 * p * (1 - p);
      s.material.rotation = -e.spin * p;
      s.material.opacity = i ? 0.18 * (4 - i) : 1;
    });
  },
};
H.arcText = {
  make: e => spriteOf(TX.text(e.s, e.c), 0.3),
  upd: (e, k, o) => {
    W3.air(e.x1, e.y1, _a);
    W3.air(e.x2, e.y2, _b);
    o.position.lerpVectors(_a, _b, k);
    o.position.y += 0.75 * 4 * k * (1 - k);
  },
};
H.fall = {
  make: e => {
    const g = new THREE.Group(),
      s = spriteOf(TX.emoji(e.glyph), 1),
      sh = mesh(
        FG.gDisc,
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }),
      ),
      dust = mesh(FG.gRing, gm('#f3e4bd', 0.8, false, 1.2));
    s.center.set(0.5, 0.1);
    sh.material.userData.a = 0.3;
    g.add(s, sh, dust);
    g.userData.T = W3.air(e.x, e.y).clone();
    g.userData.T.y = Math.max(0, g.userData.T.y - 0.5);
    return g;
  },
  upd: (e, k, o) => {
    const [s, sh, dust] = o.children,
      T = o.userData.T,
      q = Math.min(1, k / 0.55),
      sq = k > 0.55 ? 1 + 0.3 * Math.sin((k - 0.55) * 20) * (1 - k) : 1,
      sz = (e.sz / W3.VH) * 1.25;
    o.position.set(T.x, 0, T.z);
    s.position.y = T.y + 5 * (1 - q * q);
    s.scale.set(sz * sq, sz * (2 - sq), 1);
    s.material.opacity = k > 0.8 ? (1 - k) / 0.2 : 1;
    sh.position.y = T.y > 0.2 ? T.y : 0.02;
    sh.scale.set(sz * 0.45 * q, 1, sz * 0.3 * q);
    dust.visible = k > 0.55;
    if (dust.visible) {
      const p = (k - 0.55) / 0.45;
      dust.position.y = 0.03;
      dust.scale.setScalar(0.3 + p * 1.1);
      dust.material.opacity = (1 - p) * 0.8;
      if (!e._fl) {
        e._fl = 1;
        R3D.flash(_a.set(T.x, 0.3, T.z), '#ffd8a0', 4, 0.35);
      }
    }
  },
};
H.wall = {
  make: e => {
    const g = new THREE.Group(),
      m = new THREE.MeshStandardMaterial({ color: c3(e.c).c, roughness: 0.8, transparent: true });
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 4; c++) {
        const b = mesh(FG.brick, m);
        b.position.set(-0.33 + c * 0.21 + (r % 2 ? 0.1 : 0), 0.06 + r * 0.115, 0);
        b.castShadow = true;
        b.userData.r = r;
        g.add(b);
      }
    return g;
  },
  upd: (e, k, o) => {
    if (!e.f.alive) return (o.visible = false);
    footOf(e.f, o.position);
    o.position.z += e.f.side ? 0.5 : -0.5;
    const g = Math.min(1, k / 0.2);
    o.children.forEach(b => {
      b.visible = g >= (b.userData.r + 1) / 3 - 0.2;
    });
    o.children[0].material.opacity = fadeOut(k);
  },
};
H.ibeam = {
  make: e => {
    const g = new THREE.Group(),
      m = new THREE.MeshStandardMaterial({
        color: c3(e.c || '#7f8c99').c,
        metalness: 0.6,
        roughness: 0.35,
        transparent: true,
        emissive: c3(e.c || '#7f8c99').c,
        emissiveIntensity: 0.25,
      });
    [
      [-0.4, 0.45, 0, 0.08, 0.9, 0.08],
      [0.4, 0.45, 0, 0.08, 0.9, 0.08],
      [0, 0.92, 0, 0.92, 0.1, 0.1],
    ].forEach(([x, y, z, a, b, c]) => {
      const p = mesh(FG.box, m);
      p.position.set(x, y, z);
      p.scale.set(a, b, c);
      p.castShadow = true;
      g.add(p);
    });
    return g;
  },
  upd: (e, k, o) => {
    if (!e.f.alive) return (o.visible = false);
    footOf(e.f, o.position);
    o.position.y = k < 0.15 ? (1 - k / 0.15) * 2.2 : 0;
    o.scale.set(1, 1.12, 1);
    o.children[0].material.opacity = fadeOut(k) * (k < 0.15 ? k / 0.15 : 1);
  },
};
H.hoops = {
  make: () => {
    const g = new THREE.Group(),
      m = new THREE.MeshStandardMaterial({ color: '#b5651d', metalness: 0.5, roughness: 0.4, transparent: true });
    for (let i = 0; i < 3; i++) g.add(mesh(FG.torus, m));
    return g;
  },
  upd: (e, k, o) => {
    W3.air(e.x, e.y, o.position);
    o.children.forEach((t, i) => {
      t.scale.setScalar((e.r / CELL) * (1 - Math.min(1, k * 1.6) * 0.75) + i * 0.11);
      t.rotation.set(Math.sin(NOW * 2 + i) * 0.25, NOW * 2 + i, 0);
    });
    o.children[0].material.opacity = fadeOut(k);
  },
};
H.grid = {
  make: e => {
    const g = new THREE.Group(),
      tex = TX.grid();
    const disc = mesh(
      FG.gDisc,
      new THREE.MeshBasicMaterial({
        map: tex,
        color: c3('#38e0ff').c.clone().multiplyScalar(1.6),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    );
    disc.material.userData.a = 0.85;
    const bar = mesh(FG.box, gm('#38e0ff', 0.8, true, 2.4));
    g.add(disc, bar);
    const R = seeded(Math.floor(e.seed * 1000) + 1);
    for (let i = 0; i < 5; i++) {
      const m = mesh(FG.sph, gm('#ff3b30', 1, true, 2.6));
      m.scale.setScalar(0.06);
      m.position.set((R() - 0.5) * 1.4, 0.08, (R() - 0.5) * 1.0);
      m.userData.i = i;
      g.add(m);
    }
    return g;
  },
  upd: (e, k, o) => {
    W3.ground(e.x, e.y, o.position);
    const r = e.r / CELL;
    o.children[0].scale.set(r, 1, r);
    const bar = o.children[1];
    bar.scale.set(r * 1.8, 0.4, 0.03);
    bar.position.set(0, 0.2, -r + 2 * r * ((k * 2) % 1));
    for (let i = 2; i < o.children.length; i++) {
      const m = o.children[i];
      m.visible = Math.floor(NOW * 6 + m.userData.i) % 2 === 1;
      m.position.x = Math.max(-r, Math.min(r, m.position.x));
    }
    setOp(o, fadeOut(k) * (k < 0.1 ? k / 0.1 : 1));
  },
};
H.splat = {
  make: e => {
    const R = seeded(Math.floor(e.seed * 1000) + 3),
      sh = new THREE.Shape();
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI * 2,
        rr = 0.7 + R() * 0.45;
      i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    const geo = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2);
    geo.userData.own = true;
    const { c, a } = c3(e.c);
    const m = new THREE.MeshStandardMaterial({
      color: c,
      transparent: true,
      opacity: a,
      roughness: 0.4,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    m.userData.a = a;
    const o = mesh(geo, m);
    o.receiveShadow = true;
    return o;
  },
  upd: (e, k, o) => {
    W3.ground(e.x, e.y, o.position);
    o.position.y = 0.015;
    const r = (e.r / CELL) * Math.min(1, k / 0.12);
    o.scale.set(Math.max(0.01, r), 1, Math.max(0.01, r));
    setOp(o, fadeOut(k) * 0.95);
  },
};
H.cross = {
  make: e => {
    const g = new THREE.Group();
    [
      [0.36, 1],
      [1, 0.36],
    ].forEach(([w, h]) => {
      const a = mesh(FG.box, gm(e.c, 1, false, 1.8)),
        b = mesh(FG.box, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
      a.scale.set(w, h, 0.3);
      b.scale.set(w + 0.12, h + 0.12, 0.26);
      g.add(b, a);
    });
    return g;
  },
  upd: (e, k, o) => {
    W3.air(e.x, e.y, o.position);
    o.rotation.y = NOW * 3;
    o.scale.setScalar((e.sz / W3.VH) * (k < 0.2 ? k / 0.2 : 1) * (1 + 0.08 * Math.sin(NOW * 12)));
    setOp(o, fadeOut(k));
  },
};
H.pillar = {
  make: e => {
    const m = new THREE.MeshBasicMaterial({
      map: TX.fade(),
      color: c3(e.c).c.clone().multiplyScalar(2.4),
      transparent: true,
      opacity: c3(e.c).a,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    m.userData.a = m.opacity;
    const g = new THREE.Group();
    g.add(mesh(FG.wall, m), mesh(FG.gDisc, gm(e.c, 0.5, true, 1.8)));
    return g;
  },
  upd: (e, k, o) => {
    W3.ground(e.x, e.y - 10, o.position);
    const r = (e.w / CELL) * 0.55;
    o.children[0].scale.set(r, 3.2, r);
    o.children[1].scale.set(r, 1, r);
    setOp(o, fadeOut(k) * (k < 0.15 ? k / 0.15 : 1));
  },
};
H.bubbles = {
  make: e => {
    const g = new THREE.Group(),
      n = e.n || 8,
      R = seeded(n * 7 + Math.floor(e.x));
    for (let i = 0; i < n; i++) {
      const b = mesh(FG.sph, gm(e.c, 0.5, true, 1.6));
      b.userData = { ox: (R() - 0.5) * 0.75, oz: (R() - 0.5) * 0.5, ph: R(), s: 0.04 + R() * 0.07 };
      g.add(b);
    }
    return g;
  },
  upd: (e, k, o) => {
    W3.air(e.x, e.y, o.position);
    o.children.forEach(b => {
      const u = b.userData,
        ph = (k * 1.2 + u.ph) % 1;
      b.position.set(u.ox, ph * 0.8, u.oz);
      b.scale.setScalar(u.s);
      b.material.opacity = (1 - ph) * fadeOut(k) * 0.5;
    });
  },
};
H.ecg = {
  make: e => {
    const path = new THREE.CurvePath(),
      pts = [];
    for (let i = 0; i <= 60; i++) {
      const ph = i % 15,
        dy = ph === 6 ? 28 : ph === 7 ? -22 : ph === 8 ? 10 : 0;
      pts.push(new THREE.Vector3(W3.x(e.x - e.w / 2 + (e.w * i) / 60), 1.1 + dy / W3.VH, W3.z(e.y + 12)));
    }
    for (let i = 0; i < 60; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    const geo = new THREE.TubeGeometry(path, 240, 0.035, 6, false);
    geo.userData.own = true;
    return mesh(geo, gm(e.c, 1, true, 2.6));
  },
  upd: (e, k, o) => {
    o.geometry.setDrawRange(0, Math.floor(240 * Math.min(1, k * 1.5)) * 36);
    setOp(o, fadeOut(k));
  },
};
H.surg = {
  make: () => {
    const g = new THREE.Group();
    [
      [-1, -1, 1, 1],
      [1, -1, -1, 1],
      [-1.3, 0, 1.3, 0],
    ].forEach(([a, b, c, d]) => {
      const bar = new THREE.Group(),
        r = mesh(FG.box, gm('#ff3b30', 1, true, 2.4)),
        w = mesh(FG.box, gm('#ffffff', 1, true, 2.4));
      w.position.z = 0.01;
      bar.add(r, w);
      bar.userData = { a, b, c, d };
      g.add(bar);
    });
    return g;
  },
  upd: (e, k, o) => {
    W3.air(e.x, e.y, o.position);
    bb(o);
    const g = Math.min(1, k * 4),
      U = 26 / W3.VH;
    o.children.forEach((bar, i) => {
      const { a, b, c, d } = bar.userData,
        q = Math.min(1, Math.max(0, g * 3 - i)),
        x0 = a * U,
        y0 = -b * U,
        x1 = x0 + (c - a) * U * q,
        y1 = y0 - (d - b) * U * q,
        len = Math.hypot(x1 - x0, y1 - y0);
      bar.visible = q > 0;
      bar.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0);
      bar.rotation.z = Math.atan2(y1 - y0, x1 - x0);
      bar.children[0].scale.set(Math.max(0.01, len), 9 / W3.VH, 0.01);
      bar.children[1].scale.set(Math.max(0.01, len), 2.5 / W3.VH, 0.01);
    });
    setOp(o, fadeOut(k));
  },
};
H.orbit = {
  make: e => {
    const g = new THREE.Group();
    for (let i = 0; i < e.n; i++) g.add(spriteOf(TX.emoji(e.glyph), (e.sz / W3.VH) * 1.15));
    return g;
  },
  upd: (e, k, o) => {
    if (!e.f.alive) return (o.visible = false);
    footOf(e.f, o.position).y = 0.6;
    const r = (e.r / CELL) * 1.2;
    o.children.forEach((s, i) => {
      const a = NOW * 5 + (i * Math.PI * 2) / e.n;
      s.position.set(Math.cos(a) * r, Math.sin(a * 2) * 0.08, Math.sin(a) * r);
      s.material.opacity = fadeOut(k);
    });
  },
};
H.swirl = {
  make: e => {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) g.add(mesh(FG.arc, gm(e.c, 0.8, true, 2.4)));
    return g;
  },
  upd: (e, k, o) => {
    if (!e.f.alive) return (o.visible = false);
    footOf(e.f, o.position).y = 0.28;
    o.children.forEach((m, i) => {
      m.scale.setScalar(0.5);
      m.position.y = i * 0.14;
      m.rotation.y = NOW * 9 + i * 2.1;
    });
    setOp(o, fadeOut(k));
  },
};
H.cone = {
  make: e => {
    const sp = e.wide ? 0.6 : 0.35,
      g = new THREE.Group(),
      st = -e.a - sp,
      mk = (a, b) => new THREE.RingGeometry(a, b, 24, 1, st, sp * 2).rotateX(-Math.PI / 2);
    const fill = mesh(mk(0.08, 1), gm(e.c, 0.35, true, 1.6));
    fill.geometry.userData.own = true;
    fill.visible = !!e.fill;
    g.add(fill);
    for (let i = 0; i < 4; i++) {
      const b = mesh(mk(0.9, 1), gm(e.c, 1, true, 2.4));
      b.geometry.userData.own = true;
      g.add(b);
    }
    return g;
  },
  upd: (e, k, o) => {
    W3.ground(e.x, e.y + 24, o.position);
    o.position.y = 0.05;
    const L = e.len / CELL;
    o.children[0].scale.set(L, 1, L);
    o.children[0].material.opacity = 0.35 * fadeOut(k);
    for (let i = 1; i < o.children.length; i++) {
      const q = (k * 2 + (i - 1) / 4) % 1,
        r = (12 + q * e.len) / CELL;
      o.children[i].scale.set(r, 1, r);
      o.children[i].material.opacity = fadeOut(k) * (1 - q);
    }
  },
};
H.chart = {
  make: e => {
    const g = new THREE.Group(),
      m = new THREE.MeshStandardMaterial({
        color: c3(e.c).c,
        emissive: c3(e.c).c,
        emissiveIntensity: 0.8,
        transparent: true,
      });
    [0.18, 0.3, 0.24, 0.5].forEach((h, i) => {
      const b = mesh(FG.box, m);
      b.userData.h = h;
      b.position.x = -0.24 + i * 0.16;
      g.add(b);
    });
    const ar = mesh(FG.cone, gm(e.c, 1, false, 2.2));
    g.add(ar);
    return g;
  },
  upd: (e, k, o) => {
    W3.air(e.x, e.y, o.position);
    o.position.y = Math.max(0.15, o.position.y - 0.3);
    o.rotation.y = 0;
    const g = Math.min(1, k * 2.5);
    for (let i = 0; i < 4; i++) {
      const b = o.children[i],
        h = b.userData.h * Math.min(1, Math.max(0.02, g * 4 - i));
      b.scale.set(0.11, h, 0.11);
      b.position.y = h / 2;
    }
    const ar = o.children[4];
    ar.visible = g >= 1;
    ar.position.set(0.24, 0.6, 0);
    ar.scale.set(0.09, 0.14, 0.09);
    o.children[0].material.opacity = fadeOut(k);
  },
};
H.matrix = {
  make: () => {
    const g = new THREE.Group(),
      disc = mesh(
        FG.gDisc,
        new THREE.MeshBasicMaterial({ color: 0x002a10, transparent: true, opacity: 0.55, depthWrite: false }),
      ),
      tex = TX.matrix.tex;
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    const wall = mesh(
      FG.wall,
      new THREE.MeshBasicMaterial({
        map: tex,
        color: c3('#46ff7a').c.clone().multiplyScalar(1.8),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    );
    disc.material.userData.a = 0.55;
    g.add(disc, wall);
    return g;
  },
  upd: (e, k, o) => {
    TX.matrix.update();
    W3.ground(e.x, e.y, o.position);
    const r = e.r / CELL;
    o.children[0].scale.set(r, 1, r * 0.85);
    o.children[1].scale.set(r, 1.5, r * 0.85);
    setOp(o, fadeOut(k));
  },
};
H.track = {
  make: () => {
    const g = new THREE.Group(),
      t = mesh(FG.torus, new THREE.MeshStandardMaterial({ color: '#c8553d', roughness: 0.6, transparent: true })),
      d = mesh(
        FG.gPlane,
        new THREE.MeshBasicMaterial({ map: TX.ring(true), transparent: true, depthWrite: false, toneMapped: false }),
      );
    t.scale.set(0.82, 3, 0.82);
    d.scale.setScalar(1.7);
    d.position.y = 0.06;
    g.add(t, d);
    return g;
  },
  upd: (e, k, o) => {
    if (!e.f.alive) return (o.visible = false);
    footOf(e.f, o.position).y = 0.03;
    o.children[1].rotation.y = -NOW * 2;
    setOp(o, fadeOut(k));
  },
};
H.ruler = {
  make: () => {
    const g = new THREE.Group(),
      r = mesh(FG.box, new THREE.MeshStandardMaterial({ map: TX.ruler(), roughness: 0.5, transparent: true }));
    r.scale.set(2.6, 0.26, 0.05);
    r.castShadow = true;
    g.add(r);
    return g;
  },
  upd: (e, k, o) => {
    W3.air(e.x, e.y - 10, o.position);
    bb(o);
    const a = k < 0.3 ? -1.3 + 1.3 * (k / 0.3) * (k / 0.3) : 0;
    o.rotateZ(-a);
    setOp(o, fadeOut(k));
  },
};
H.bolt = {
  make: e => {
    const g = new THREE.Group();
    for (let i = 0; i < 9; i++)
      g.add(mesh(FG.tube, gm(e.c, 0.8, true, 2.6)), mesh(FG.tube, gm('#ffffff', 1, true, 2.8)));
    g.userData.pts = [];
    return g;
  },
  upd: (e, k, o) => {
    boltEnds(e);
    const P = o.userData.pts,
      tick = Math.floor(NOW * 30);
    if (o.userData.tick !== tick) {
      o.userData.tick = tick;
      P.length = 0;
      for (let i = 0; i <= 9; i++) {
        const q = i / 9,
          j = i && i < 9 ? 0.18 : 0;
        P.push(
          new THREE.Vector3()
            .lerpVectors(_a, _b, q)
            .add(
              new THREE.Vector3(
                (Math.random() - 0.5) * j * 2,
                (Math.random() - 0.5) * j,
                (Math.random() - 0.5) * j * 2,
              ),
            ),
        );
      }
    }
    for (let i = 0; i < 9; i++) {
      orient(o.children[i * 2], P[i], P[i + 1], 0.07);
      orient(o.children[i * 2 + 1], P[i], P[i + 1], 0.022);
    }
    setOp(o, fadeOut(k));
    if (!e._fl) {
      e._fl = 1;
      R3D.flash(_b, e.c, 8, 0.4);
    }
  },
};
/* ---- vết tích sau chiêu (k:'scar', do residue() đẩy vào): đọng lại vài giây trên sàn ----
   vết cháy loang (tối) + vết nứt phát sáng màu chiêu (nguội dần) + vòng sóng lan + khói bốc + tàn lửa;
   chiêu có choáng thêm vòng xoáy vàng. Mờ dần ở 40% cuối thời gian. */
H.scar = {
  make: e => {
    const v = Math.floor(e.seed) % 3,
      R = seeded(Math.floor(e.seed) + 11),
      g = new THREE.Group(),
      rot = R() * Math.PI * 2,
      decal = (tex, c, op, add, y) => {
        const m = new THREE.MeshBasicMaterial({
          map: tex,
          color: add ? c3(c).c.clone().multiplyScalar(2.2) : c3(c).c.clone(),
          transparent: true,
          opacity: op,
          depthWrite: false,
          blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
          toneMapped: false,
          polygonOffset: true,
          polygonOffsetFactor: -3,
        });
        m.userData.a = op;
        const o = mesh(FG.gPlane, m);
        o.position.y = y;
        o.rotation.y = rot;
        return o;
      };
    g.add(decal(TX.scorch(v), '#140d08', 0.8, false, 0.012)); // 0 vết cháy
    g.add(decal(TX.cracks(v), e.c, 1, true, 0.016)); // 1 vết nứt sáng
    const wave = mesh(FG.gRing, gm(e.c, 0.9, true, 2.4)); // 2 sóng lan
    wave.position.y = 0.02;
    g.add(wave);
    const sw = decal(TX.swirl(), '#ffd84d', 0.55, true, 0.02); // 3 xoáy choáng
    sw.visible = !!e.stun;
    g.add(sw);
    const smokeN = reduceMotion3d ? 2 : 5,
      emberN = reduceMotion3d ? 3 : 7;
    for (let i = 0; i < smokeN; i++) {
      const s = spriteOf(TX.smoke(), 0.5, { color: c3('#8a8078').c.clone(), opacity: 0 });
      s.material.userData.a = 0;
      s.userData = { kind: 'smoke', ph: i / smokeN + R() * 0.15, dx: (R() - 0.5) * 0.7, dz: (R() - 0.5) * 0.5 };
      g.add(s);
    }
    for (let i = 0; i < emberN; i++) {
      const m = mesh(FG.sph, gm(i % 3 ? e.c : '#ffd27a', 1, true, 2.8));
      m.userData = { kind: 'ember', ph: R(), dx: (R() - 0.5) * 0.9, dz: (R() - 0.5) * 0.7, sp: 0.6 + R() * 0.6 };
      g.add(m);
    }
    return g;
  },
  upd: (e, k, o) => {
    W3.ground(e.x, e.y, o.position);
    const r = e.r / CELL,
      T = k * e.d, // giây đã trôi
      life = (k < 0.04 ? k / 0.04 : 1) * (k > 0.6 ? (1 - k) / 0.4 : 1),
      [scorch, crack, wave, sw] = o.children;
    scorch.scale.set(r * 2.6, 1, r * 2.6);
    scorch.material.opacity = 0.8 * life;
    // nứt: loé mạnh rồi nguội dần, có lập loè như than hồng
    const heat = Math.max(0, 1 - T / 1.6),
      flick = 0.82 + 0.18 * Math.sin(NOW * 23 + e.seed) * Math.sin(NOW * 7.3);
    crack.scale.set(r * 2.3, 1, r * 2.3);
    crack.material.opacity = Math.min(1, 0.18 + heat * 1.1) * flick * life;
    // sóng lan một lần lúc chạm
    const wk = Math.min(1, T / 0.45);
    wave.visible = wk < 1;
    wave.scale.setScalar(r * (0.6 + wk * 1.4));
    wave.material.opacity = (1 - wk) * 0.9;
    // xoáy choáng
    if (sw.visible) {
      sw.rotation.y = -NOW * 2.4;
      const s = r * 1.5 * (1 + 0.06 * Math.sin(NOW * 6));
      sw.scale.set(s, 1, s);
      sw.material.opacity = 0.55 * life * Math.min(1, T / 0.2);
    }
    // khói & tàn lửa: lặp vòng, thưa dần khi vết nguội
    for (let i = 4; i < o.children.length; i++) {
      const c = o.children[i],
        u = c.userData;
      if (u.kind === 'smoke') {
        const p = (T * 0.45 + u.ph) % 1,
          rise = p * (0.5 + r * 0.6);
        c.position.set(u.dx * r + Math.sin(p * 5 + u.ph * 9) * 0.06, 0.12 + rise, u.dz * r);
        const s = (0.28 + r * 0.35) * (0.6 + p * 1.1);
        c.scale.set(s, s, 1);
        c.material.opacity = Math.sin(p * Math.PI) * 0.42 * life * (0.45 + 0.55 * heat + 0.3);
        c.material.rotation = u.ph * 6 + p * 0.8;
      } else {
        const p = (T * u.sp + u.ph) % 1;
        c.position.set(u.dx * r * (1 + p * 0.3), 0.05 + p * (0.55 + r * 0.4), u.dz * r * (1 + p * 0.3));
        c.scale.setScalar(0.022 * (1 - p * 0.6));
        c.material.opacity = (1 - p) * life * Math.max(0.15, heat) * (Math.sin(NOW * 31 + u.ph * 40) > -0.3 ? 1 : 0.2);
      }
    }
  },
};
