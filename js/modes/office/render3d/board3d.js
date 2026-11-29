'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- Three.js: sân chơi (bàn cờ, khung, sàn nhà, ghế chờ, đạo cụ theo theme, ô sáng khi kéo) ---------- */
const B3 = {
  root: null,
  themeRoot: null,
  boardTex: null,
};
/* texture mặt bàn = chính bản vẽ 2D của theme (ô, băng vàng-đen giữa sân), xoá ghế 2D vì đã có ghế 3D */
B3.paintTop = function () {
  const T = THEMES[P.equip.theme] || THEMES.go,
    c = B3.topCanvas || (B3.topCanvas = document.createElement('canvas'));
  paintBG(c, P.equip.theme, 2);
  const b = c.getContext('2d');
  b.setTransform(2, 0, 0, 2, 0, 0);
  b.fillStyle = T.bench[0];
  b.fillRect(0, BH, BW, CH - BH);
  b.fillStyle = T.bench[1];
  b.fillRect(0, BENCHY - 4, BW, SLOT + 10);
  b.fillStyle = 'rgba(0,0,0,.12)';
  for (let i = 0; i < 10; i++) {
    b.beginPath();
    b.ellipse(i * SLOT + SLOT / 2, BENCHY + SLOT / 2 + 4, SLOT * 0.34, SLOT * 0.16, 0, 0, 7);
    b.fill();
  }
  // Bearbrick: hàng hạt stud trước ghế chờ (stud trên ô cờ vẽ sẵn trong paintBG)
  paintStuds(b, 0, BENCHY + SLOT - 3, BW, 10, BW / 50, 3.2);
  if (!B3.boardTex) {
    B3.boardTex = new THREE.CanvasTexture(c);
    B3.boardTex.colorSpace = THREE.SRGBColorSpace;
    B3.boardTex.anisotropy = 8;
  }
  B3.boardTex.needsUpdate = true;
};
/* họa tiết sàn nhà quanh bàn (lặp lại) theo DECO của theme */
B3.floorTex = function (k) {
  const D = DECO[k] || DECO.go;
  return TX.make('floor:' + k, 256, 256, (b, w, h) => {
    b.fillStyle = D.gr[0];
    b.fillRect(0, 0, w, h);
    const R = seeded(5);
    if (D.pat === 'plank') {
      b.fillStyle = D.gr[1];
      for (let y = 0; y < h; y += 32) b.fillRect(0, y, w, 16);
      b.fillStyle = 'rgba(0,0,0,.14)';
      for (let y = 0; y < h; y += 32) for (let x = ((y / 32) % 2) * 64; x < w; x += 128) b.fillRect(x, y, 3, 32);
    } else if (D.pat === 'grass') {
      for (let x = 0; x < w; x += 64) {
        b.fillStyle = (x / 64) % 2 ? D.gr[1] : D.gr[0];
        b.fillRect(x, 0, 64, h);
      }
    } else if (D.pat === 'gravel' || D.pat === 'gold') {
      for (let i = 0; i < 500; i++) {
        b.fillStyle =
          D.pat === 'gold'
            ? `rgba(255,214,77,${0.15 + R() * 0.3})`
            : R() < 0.5
              ? 'rgba(0,0,0,.14)'
              : 'rgba(255,255,255,.12)';
        b.beginPath();
        b.arc(R() * w, R() * h, 1 + R() * 3, 0, 7);
        b.fill();
      }
    } else if (D.pat === 'cable') {
      b.strokeStyle = 'rgba(56,224,255,.35)';
      b.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        b.beginPath();
        b.moveTo(R() * w, 0);
        b.lineTo(R() * w, h);
        b.stroke();
      }
    } else {
      const z = 64;
      for (let y = 0; y < h; y += z)
        for (let x = 0; x < w; x += z) {
          if (((x + y) / z) % 2) {
            b.fillStyle = D.gr[1];
            b.fillRect(x, y, z, z);
          }
        }
    }
  });
};
/* ---- Bearbrick: map khối stud kiểu Roblox ----
   Bàn cờ đặt trên một hòn đảo khối lơ lửng giữa trời đêm (sao + mây khối), viền bàn là khối stud.
   Màu đảo/viền lấy theo theme (DECO.gr, THEMES.bench), đổi trong B3.themeChanged. */
B3.studTex = function (base) {
  return TX.make('stud:' + base, 128, 128, (b, w, h) => {
    b.fillStyle = base;
    b.fillRect(0, 0, w, h);
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        const cx = 32 + x * 64,
          cy = 32 + y * 64;
        b.fillStyle = 'rgba(0,0,0,.24)';
        b.beginPath();
        b.arc(cx + 3, cy + 4, 18, 0, 7);
        b.fill();
        b.fillStyle = base;
        b.beginPath();
        b.arc(cx, cy, 18, 0, 7);
        b.fill();
        b.fillStyle = 'rgba(255,255,255,.2)';
        b.beginPath();
        b.arc(cx - 3, cy - 3, 13, Math.PI * 0.9, Math.PI * 1.75);
        b.lineTo(cx - 3, cy - 3);
        b.fill();
      }
    b.strokeStyle = 'rgba(0,0,0,.16)';
    b.lineWidth = 2;
    b.strokeRect(1, 1, w - 2, h - 2);
  });
};
/* vật liệu stud lặp lại: rep = số ô 2×2 hạt theo (u, v) */
B3.studMat = function (base, ru, rv) {
  const t = B3.studTex(base).clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(ru, rv);
  t.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.02 });
};
/* nền trời: gradient dọc theo theme + dải sáng chân trời (giống backdrop vũ trụ của game chính) */
B3.skyTex = function (k) {
  const D = DECO[k] || DECO.go;
  return TX.make('sky:' + k, 16, 256, (b, w, h) => {
    const g = b.createLinearGradient(0, 0, 0, h),
      hz = new THREE.Color(D.gr[0]).lerp(new THREE.Color('#3b5bdb'), 0.55);
    g.addColorStop(0, '#05070f');
    g.addColorStop(0.45, '#0b1230');
    g.addColorStop(0.8, '#' + hz.getHexString());
    g.addColorStop(1, '#' + hz.clone().lerp(new THREE.Color('#ffffff'), 0.25).getHexString());
    b.fillStyle = g;
    b.fillRect(0, 0, w, h);
  });
};
B3.buildIsland = function () {
  const g = new THREE.Group(),
    R = seeded(21);
  // mặt đảo (vật liệu đổi theo theme) + lớp đất + chóp đá thu nhỏ dần phía dưới.
  // Bản Bearbrick: đảo rộng 34×23 để khi canvas 3D phủ toàn màn (core.js R3D.full) hai bên và phía dưới vẫn là đất
  const IW = 34,
    ID = 23,
    IZ = 1.5;
  B3.islandSize = [IW, ID];
  B3.islandTop = new THREE.Mesh(new THREE.BoxGeometry(IW, 0.5, ID), new THREE.MeshStandardMaterial());
  B3.islandTop.position.set(0, -0.55, IZ);
  B3.islandTop.receiveShadow = true;
  g.add(B3.islandTop);
  const dirt = new THREE.MeshStandardMaterial({ color: '#7a4a2a', roughness: 0.9 }),
    rock = new THREE.MeshStandardMaterial({ color: '#5b6475', roughness: 0.95 });
  [
    [0.97, 0.7, -1.15, dirt],
    [0.84, 0.9, -1.95, rock],
    [0.66, 1, -2.9, rock],
    [0.46, 1.1, -3.95, rock],
    [0.22, 1.2, -5.05, rock],
  ].forEach(([k, h, y, m]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(IW * k, h, ID * k), m);
    b.position.set((R() - 0.5) * 0.6, y, IZ + (R() - 0.5) * 0.6);
    g.add(b);
  });
  // khối stud lổn nhổn ở mép đảo
  B3.rimMats = [];
  for (let i = 0; i < 64; i++) {
    const side = i % 4,
      t = R() * 2 - 1,
      x = side < 2 ? t * (IW / 2 - 0.4) : (side === 2 ? -1 : 1) * (IW / 2 - 0.2 + R() * 0.2),
      z = side < 2 ? (side ? 1 : -1) * (ID / 2 - 0.2 + R() * 0.2) + IZ : t * (ID / 2 - 0.4) + IZ,
      s = 0.35 + R() * 0.55;
    const m = new THREE.Mesh(new THREE.BoxGeometry(s * 1.4, s, s * 1.4), null);
    m.position.set(x, -0.3 + s / 2 - 0.12, z);
    m.castShadow = true;
    B3.rimMats.push(m);
    g.add(m);
  }
  // mây khối trôi quanh đảo
  const cloudM = new THREE.MeshStandardMaterial({ color: '#e8eefc', roughness: 1, transparent: true, opacity: 0.92, fog: false });
  B3.clouds = [];
  for (let i = 0; i < 12; i++) {
    const c = new THREE.Group(),
      n = 2 + Math.floor(R() * 3);
    for (let j = 0; j < n; j++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1 + R() * 1.4, 0.4 + R() * 0.4, 0.8 + R() * 0.8), cloudM);
      b.position.set(j * 0.9 - n * 0.4, R() * 0.3, (R() - 0.5) * 0.6);
      c.add(b);
    }
    const a = (i / 12) * Math.PI * 2 + R() * 0.4,
      rr = 20 + R() * 8; // ngoài mép đảo rộng
    c.position.set(Math.cos(a) * rr, -3.4 - R() * 2.8, Math.sin(a) * rr - 2); // dưới mặt đảo: nhìn như đảo lơ lửng trên mây
    c.userData = { a, rr, sp: 0.01 + R() * 0.015 };
    B3.clouds.push(c);
    g.add(c);
  }
  // sao: điểm sáng trên vòm trời
  const sp = [];
  for (let i = 0; i < 500; i++) {
    const u = R() * Math.PI * 2,
      v = 0.15 + R() * 1.2,
      r = 45;
    sp.push(Math.cos(u) * Math.cos(v) * r, Math.sin(v) * r - 6, Math.sin(u) * Math.cos(v) * r);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  g.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#e0f2fe', size: 0.16, fog: false })));
  return g;
};
B3.build = function () {
  const R = R3D;
  B3.root = R.boardRoot;
  const D = CH / CELL; // chiều sâu bàn (sàn 8 ô + ghế chờ)
  B3.depth = D;
  B3.paintTop();
  B3.slabSide = new THREE.MeshStandardMaterial({ color: '#6b4b29', roughness: 0.6 });
  const top = new THREE.MeshStandardMaterial({ map: B3.boardTex, roughness: 0.7 }),
    side = B3.slabSide;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(7, 0.3, D), [side, side, top, side, side, side]);
  slab.position.set(0, -0.15, D / 2 - 4);
  slab.receiveShadow = true;
  B3.root.add(slab);
  // viền bàn: khối stud nổi (vật liệu đổi theo theme)
  B3.frames = [];
  const fr = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), null);
    m.position.set(x, -0.02, z);
    m.castShadow = m.receiveShadow = true;
    m.userData.rep = [w / 0.5, d / 0.5];
    B3.frames.push(m);
    B3.root.add(m);
  };
  fr(7.5, 0.25, 0, -4.12);
  fr(7.5, 0.25, 0, D - 4 + 0.12);
  fr(0.25, D + 0.5, -3.62, D / 2 - 4);
  fr(0.25, D + 0.5, 3.62, D / 2 - 4);
  // ghế chờ văn phòng
  const seatM = new THREE.MeshStandardMaterial({ color: '#3b3b44', roughness: 0.6 }),
    metal = new THREE.MeshStandardMaterial({ color: '#9aa0ad', metalness: 0.7, roughness: 0.35 }),
    seatG = new THREE.BoxGeometry(0.42, 0.07, 0.36),
    backG = new THREE.BoxGeometry(0.42, 0.34, 0.06),
    poleG = new THREE.CylinderGeometry(0.03, 0.03, 0.18, 8),
    baseG = new THREE.CylinderGeometry(0.17, 0.2, 0.03, 10);
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group(),
      x = W3.x(i * SLOT + SLOT / 2),
      z = W3.z(BENCHY + SLOT / 2) - 0.22;
    const seat = new THREE.Mesh(seatG, seatM),
      back = new THREE.Mesh(backG, seatM),
      pole = new THREE.Mesh(poleG, metal),
      base = new THREE.Mesh(baseG, metal);
    seat.position.y = 0.2;
    back.position.set(0, 0.4, -0.16);
    pole.position.y = 0.1;
    base.position.y = 0.015;
    [seat, back].forEach(m => (m.castShadow = true));
    g.add(seat, back, pole, base);
    g.position.set(x, 0, z);
    g.scale.setScalar(0.62);
    B3.root.add(g);
  }
  // đảo khối lơ lửng thay cho sàn nhà phẳng của bản gốc
  B3.root.add(B3.buildIsland());
  // ô sáng khi kéo thả: nửa sân người chơi + ô đang trỏ
  const cells = [];
  for (let i = 28; i < 56; i++) {
    const g = new THREE.PlaneGeometry(0.92, 0.92);
    g.rotateX(-Math.PI / 2);
    g.translate((i % 7) - 3, 0.012, Math.floor(i / 7) - 3.5);
    cells.push(g);
  }
  B3.half = new THREE.Mesh(mergeGeo(cells), gmat('#1f4fd1', 0.22, false, 1));
  B3.hover = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 0.94),
    new THREE.MeshBasicMaterial({ map: TX.ring(false), transparent: true, depthWrite: false, toneMapped: false }),
  );
  B3.hover.rotation.x = -Math.PI / 2;
  const sq = TX.make('sq', 128, 128, x => {
    x.strokeStyle = '#fff';
    x.lineWidth = 12;
    x.strokeRect(8, 8, 112, 112);
  });
  B3.hover.material.map = sq;
  B3.half.visible = B3.hover.visible = false;
  B3.root.add(B3.half, B3.hover);
  B3.themeChanged();
};
B3.themeChanged = function () {
  B3.paintTop();
  const k = P.equip.theme,
    D = DECO[k] || DECO.go,
    T = THEMES[k] || THEMES.go;
  // mặt đảo stud theo màu sàn của theme; viền bàn + khối mép đảo theo màu ghế chờ
  const plain = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }),
    topSide = plain(new THREE.Color(D.gr[0]).multiplyScalar(0.8)),
    topStud = B3.studMat(D.gr[1], B3.islandSize[0] * 2, B3.islandSize[1] * 2); // 2 hạt stud mỗi ô
  B3.islandTop.material = [topSide, topSide, topStud, topSide, topSide, topSide];
  B3.slabSide.color.set(T.bench[0]);
  const rimSide = plain(T.bench[0]);
  B3.frames.forEach(m => {
    const [ru, rv] = m.userData.rep;
    m.material = [rimSide, rimSide, B3.studMat(T.bench[1], ru / 2, rv / 2), rimSide, rimSide, rimSide];
  });
  const rimStud = B3.studMat(D.gr[1], 1, 1),
    rimSide2 = plain(new THREE.Color(D.gr[1]).multiplyScalar(0.75));
  B3.rimMats.forEach(m => (m.material = [rimSide2, rimSide2, rimStud, rimSide2, rimSide2, rimSide2]));
  const sky = B3.skyTex(k);
  R3D.scene.background = sky;
  const fogC = new THREE.Color(D.gr[0]).lerp(new THREE.Color('#3b5bdb'), 0.55).multiplyScalar(0.7);
  R3D.scene.fog = new THREE.Fog(fogC, 22, 48);
  if (R3D.ready) R3D.fitCamera(); // đặt lại khoảng sương theo camera (toàn màn thì xa hơn)
  const dark = ['sv', 'nh', 'tet'].includes(k);
  R3D.hemi.color.set(dark ? '#c9d4ff' : '#fff1dc');
  // đồ vật 3D theo chủ đề map quanh sân (render3d/props3d.js)
  if (B3.themeRoot) B3.root.remove(B3.themeRoot);
  const tr = (B3.themeRoot = new THREE.Group());
  B3.placeProps(tr, k);
  // cột chắn hai đầu vạch băng giữa sân
  const postM = new THREE.MeshStandardMaterial({ color: T.tape[0], roughness: 0.5 }),
    capM = new THREE.MeshStandardMaterial({ color: T.tape[1], emissive: T.tape[1], emissiveIntensity: 0.3 });
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 10), postM),
      cap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), capM);
    post.position.set(sx * 3.82, 0.1, 0);
    cap.position.set(sx * 3.82, 0.38, 0);
    post.castShadow = true;
    tr.add(post, cap);
  }
  B3.root.add(tr);
};
B3.update = function (dt) {
  B3.tickProps();
  OP.update(dt || 0.016);
  (B3.clouds || []).forEach(c => {
    const u = c.userData;
    u.a += u.sp * 0.016;
    c.position.x = Math.cos(u.a) * u.rr;
    c.position.z = Math.sin(u.a) * u.rr - 2;
  });
  const dragging = drag && drag.moved;
  B3.half.visible = !!(dragging && !C);
  let h = null,
    col = '#1f4fd1';
  if (dragging) {
    h = hit(drag.lx, drag.ly);
    if (h && !(h.a === 'bench' || (!C && h.i >= 28))) h = null;
  } else if (itemHover && idrag && idrag.moved) {
    h = itemHover;
    col = '#ffd21f';
  }
  B3.hover.visible = !!h;
  if (h) {
    B3.hover.material.color.copy(c3(col).c).multiplyScalar(2);
    if (h.a === 'bench') {
      B3.hover.position.set(W3.x(h.i * SLOT + SLOT / 2), 0.02, W3.z(BENCHY + SLOT / 2));
      B3.hover.scale.setScalar(SLOT / CELL);
    } else {
      B3.hover.position.set((h.i % 7) - 3, 0.02, Math.floor(h.i / 7) - 3.5);
      B3.hover.scale.setScalar(1);
    }
  }
};
/* gộp nhiều BufferGeometry (cùng thuộc tính) thành một — dùng cho ô sáng và model tướng */
function mergeGeo(list, colors) {
  let n = 0;
  const gs = list.map(g => {
    const q = g.index ? g.toNonIndexed() : g;
    n += q.attributes.position.count;
    return q;
  });
  const pos = new Float32Array(n * 3),
    nor = new Float32Array(n * 3),
    col = colors ? new Float32Array(n * 3) : null;
  let o = 0;
  gs.forEach((g, i) => {
    const p = g.attributes.position,
      nn = g.attributes.normal;
    pos.set(p.array, o * 3);
    if (nn) nor.set(nn.array, o * 3);
    if (col) {
      const c = colors[i];
      for (let j = 0; j < p.count; j++) {
        col[(o + j) * 3] = c.r;
        col[(o + j) * 3 + 1] = c.g;
        col[(o + j) * 3 + 2] = c.b;
      }
    }
    o += p.count;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}
