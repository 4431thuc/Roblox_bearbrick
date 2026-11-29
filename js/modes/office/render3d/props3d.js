'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- Three.js: đồ vật 3D quanh sân theo chủ đề map ----------
   Mỗi đồ vật mô tả bằng danh sách khối: [hình, màu, vị trí, tỉ lệ, xoay?, tuỳ chọn?]
   hình: box | cyl | cone | sph | tor  (kích thước gốc 1; cyl/cone: bán kính 1, cao 1)
   tuỳ chọn: { glow: cường độ phát sáng, glass: kính trong, metal: kim loại, tag: tên để tạo chuyển động }
   Gốc toạ độ của đồ vật = mặt sàn nhà. Thêm map mới: thêm danh sách vào PROPS_BY_THEME. */
const PB = (() => {
  const G = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
    cone: new THREE.ConeGeometry(1, 1, 18),
    sph: new THREE.SphereGeometry(1, 16, 12),
    tor: new THREE.TorusGeometry(1, 0.18, 8, 24),
  };
  const M = {};
  const mat = (c, o) => {
    const k = c + '|' + (o.glow || 0) + (o.glass ? 'g' : '') + (o.metal ? 'm' : '');
    if (M[k]) return M[k];
    const p = { color: c, roughness: 0.72 };
    if (o.glow) Object.assign(p, { emissive: c, emissiveIntensity: o.glow });
    if (o.glass) Object.assign(p, { transparent: true, opacity: 0.45, roughness: 0.08, metalness: 0.3 });
    if (o.metal) Object.assign(p, { metalness: 0.65, roughness: 0.32 });
    return (M[k] = new THREE.MeshStandardMaterial(p));
  };
  /* Bearbrick (kiểu Roblox): quả cầu thành khối bo góc; mặt trên mỗi khối hộp nằm ngang có hạt stud
     (mỗi màu gộp thành 1 mesh để không tăng nhiều draw call) */
  G.rsph = new THREE.RoundedBoxGeometry(1.7, 1.7, 1.7, 3, 0.45);
  const STUD = new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10),
    SP = 0.22;
  const build = parts => {
    const g = new THREE.Group(),
      studs = {};
    for (const [t0, c, p, s, r, o = {}] of parts) {
      const t = t0 === 'sph' ? 'rsph' : t0,
        flat = !r || (Math.abs(r[0]) < 0.01 && Math.abs(r[2]) < 0.01);
      if (t === 'box' && flat && !o.glass && !o.glow && s[0] >= SP && s[2] >= SP) {
        const nx = Math.min(5, Math.floor(s[0] / SP)),
          nz = Math.min(5, Math.floor(s[2] / SP)),
          ry = r ? r[1] : 0,
          cs = Math.cos(ry),
          sn = Math.sin(ry);
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < nz; j++) {
            const lx = (i - (nx - 1) / 2) * (s[0] / nx),
              lz = (j - (nz - 1) / 2) * (s[2] / nz);
            (studs[c] = studs[c] || []).push(
              STUD.clone().translate(p[0] + lx * cs + lz * sn, p[1] + s[1] / 2 + 0.02, p[2] - lx * sn + lz * cs),
            );
          }
      }
      const m = new THREE.Mesh(G[t], mat(c, o));
      m.position.set(...p);
      m.scale.set(...s);
      if (r) m.rotation.set(...r);
      m.castShadow = !o.glass;
      m.receiveShadow = true;
      if (o.tag) m.userData.tag = o.tag;
      g.add(m);
    }
    for (const c in studs) {
      const m = new THREE.Mesh(mergeGeo(studs[c]), mat(c, {}));
      m.castShadow = true;
      g.add(m);
    }
    return g;
  };
  return { build };
})();
const B = PB.build,
  PI2 = Math.PI / 2;
const legs4 = (w, d, h, c) =>
  [
    [-w, -d],
    [w, -d],
    [-w, d],
    [w, d],
  ].map(([x, z]) => ['box', c, [x, h / 2, z], [0.05, h, 0.05]]);
const tree = (crown, flowers) =>
  B([
    ['cyl', '#6b4423', [0, 0.45, 0], [0.08, 0.9, 0.08]],
    ['sph', crown, [0, 1.05, 0], [0.42, 0.4, 0.42]],
    ['sph', crown, [0.25, 0.9, 0.1], [0.28, 0.26, 0.28]],
    ['sph', crown, [-0.22, 0.92, -0.08], [0.28, 0.26, 0.28]],
    ...(flowers || []).map(([x, y, z, c]) => ['sph', c, [x, y, z], [0.06, 0.06, 0.06], 0, { glow: 0.35 }]),
  ]);
const blossoms = (c, n, seed) => {
  const R = seeded(seed),
    out = [];
  for (let i = 0; i < n; i++) {
    const a = R() * 6.28,
      r = 0.3 + R() * 0.2;
    out.push([Math.cos(a) * r, 0.85 + R() * 0.45, Math.sin(a) * r, c]);
  }
  return out;
};
const PROPS = {
  /* ---- văn phòng ---- */
  desk: (screen = '#7fc8ff') =>
    B([
      ['box', '#8a5a2b', [0, 0.55, 0], [1.1, 0.06, 0.55]],
      ...legs4(0.5, 0.22, 0.54, '#6b4423'),
      ['box', '#2a2a30', [0, 0.63, -0.12], [0.08, 0.1, 0.08]],
      ['box', '#2a2a30', [0, 0.84, -0.12], [0.52, 0.34, 0.04]],
      ['box', screen, [0, 0.84, -0.098], [0.46, 0.28, 0.01], 0, { glow: 0.9 }],
      ['box', '#e9e2d0', [0.05, 0.6, 0.12], [0.36, 0.02, 0.12]],
      ['cyl', '#ffffff', [0.42, 0.64, 0.1], [0.05, 0.1, 0.05]],
    ]),
  sofa: () =>
    B([
      ['box', '#3f6fb5', [0, 0.22, 0], [1.2, 0.28, 0.55]],
      ['box', '#3f6fb5', [0, 0.52, -0.22], [1.2, 0.46, 0.14]],
      ['box', '#355f9c', [-0.6, 0.38, 0], [0.12, 0.36, 0.55]],
      ['box', '#355f9c', [0.6, 0.38, 0], [0.12, 0.36, 0.55]],
      ['box', '#5a86c9', [-0.28, 0.4, 0.03], [0.52, 0.1, 0.45]],
      ['box', '#5a86c9', [0.28, 0.4, 0.03], [0.52, 0.1, 0.45]],
      ['box', '#ffd84d', [0.35, 0.55, -0.1], [0.22, 0.2, 0.08], [0.2, 0, 0.2]],
    ]),
  cabinet: (c = '#6a5acd') =>
    B([
      ['box', c, [0, 0.55, 0], [0.5, 1.1, 0.45]],
      ...[0, 1, 2].map(i => ['box', '#ffffff', [0, 0.25 + i * 0.34, 0.226], [0.42, 0.28, 0.01], 0, { glass: 1 }]),
      ...[0, 1, 2].map(i => ['box', '#d9d4cc', [0, 0.33 + i * 0.34, 0.24], [0.12, 0.03, 0.02], 0, { metal: 1 }]),
    ]),
  plant: () =>
    B([
      ['cyl', '#c46a3a', [0, 0.18, 0], [0.2, 0.36, 0.2]],
      ['cyl', '#5a3a1e', [0, 0.37, 0], [0.18, 0.02, 0.18]],
      ['sph', '#3e9e4f', [0, 0.62, 0], [0.3, 0.32, 0.3]],
      ['sph', '#4fb85f', [0.15, 0.8, 0.05], [0.2, 0.22, 0.2]],
      ['sph', '#36874a', [-0.14, 0.76, -0.06], [0.2, 0.2, 0.2]],
    ]),
  cooler: () =>
    B([
      ['box', '#f2f2ee', [0, 0.42, 0], [0.36, 0.84, 0.36]],
      ['cyl', '#8fd3ff', [0, 1.02, 0], [0.15, 0.36, 0.15], 0, { glass: 1 }],
      ['box', '#38a0ff', [0.08, 0.62, 0.185], [0.05, 0.05, 0.02], 0, { glow: 0.8 }],
      ['box', '#ff5a5f', [-0.08, 0.62, 0.185], [0.05, 0.05, 0.02], 0, { glow: 0.8 }],
    ]),
  printer: () =>
    B([
      ['box', '#8a929c', [0, 0.18, 0], [0.6, 0.36, 0.42]],
      ['box', '#cfd6de', [0, 0.5, 0], [0.7, 0.3, 0.5]],
      ['box', '#ffffff', [0, 0.68, -0.05], [0.4, 0.04, 0.3]],
      ['box', '#46d17a', [0.24, 0.66, 0.2], [0.05, 0.03, 0.03], 0, { glow: 1 }],
    ]),
  shelf: () => {
    const cols = ['#d7262e', '#1f4fd1', '#ffd21f', '#2e9e6a', '#9b3fd1', '#ff7a1a'],
      books = [];
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 6; i++)
        books.push(['box', cols[(i + r * 2) % 6], [-0.38 + i * 0.15, 0.32 + r * 0.42, 0.05], [0.11, 0.3, 0.22]]);
    return B([
      ['box', '#7a4a26', [0, 0.7, -0.08], [1, 1.4, 0.06]],
      ...[0, 1, 2, 3].map(r => ['box', '#7a4a26', [0, 0.15 + r * 0.42, 0], [1, 0.05, 0.3]]),
      ...books,
    ]);
  },
  /* ---- công trường ---- */
  mixer: () =>
    B([
      ['box', '#6b6b6b', [0, 0.12, 0], [0.95, 0.08, 0.4]],
      ['cyl', '#222222', [-0.35, 0.1, 0.22], [0.1, 0.05, 0.1], [PI2, 0, 0]],
      ['cyl', '#222222', [0.35, 0.1, 0.22], [0.1, 0.05, 0.1], [PI2, 0, 0]],
      ['box', '#e8452c', [-0.36, 0.38, 0], [0.3, 0.32, 0.32]],
      ['cyl', '#f2f2ee', [0.15, 0.48, 0], [0.24, 0.55, 0.24], [0, 0, 1.1]],
      ['tor', '#ff7a1a', [0.15, 0.48, 0], [0.24, 0.24, 0.24], [0, PI2, 1.1 + PI2]],
    ]),
  bricks: () => {
    const p = [];
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 4 - r; i++)
        p.push([
          'box',
          (i + r) % 2 ? '#c8553d' : '#b5452f',
          [-0.42 + r * 0.14 + i * 0.29, 0.06 + r * 0.12, 0],
          [0.28, 0.12, 0.14],
        ]);
    return B([...p, ...p.map(q => ['box', q[1], [q[2][0], q[2][1], 0.16], q[3]])]);
  },
  rebar: () =>
    B([
      ...[0, 1, 2, 3, 4, 5].map(i => [
        'cyl',
        '#6d6f73',
        [0, 0.05 + (i % 3) * 0.07, -0.12 + i * 0.05],
        [0.035, 1.3, 0.035],
        [0, 0, PI2],
        { metal: 1 },
      ]),
      ['box', '#7a4a2a', [-0.4, 0.04, 0], [0.1, 0.08, 0.5]],
      ['box', '#7a4a2a', [0.4, 0.04, 0], [0.1, 0.08, 0.5]],
    ]),
  cone: () =>
    B([
      ['box', '#222222', [0, 0.02, 0], [0.4, 0.04, 0.4]],
      ['cone', '#ff7a1a', [0, 0.34, 0], [0.16, 0.62, 0.16], 0, { glow: 0.15 }],
      ['cyl', '#ffffff', [0, 0.32, 0], [0.105, 0.08, 0.105]],
      ['box', '#222222', [0.55, 0.02, 0.1], [0.4, 0.04, 0.4]],
      ['cone', '#ff7a1a', [0.55, 0.34, 0.1], [0.16, 0.62, 0.16], 0, { glow: 0.15 }],
      ['cyl', '#ffffff', [0.55, 0.32, 0.1], [0.105, 0.08, 0.105]],
    ]),
  barrier: () =>
    B([
      ['box', '#ffffff', [0, 0.5, 0], [1.3, 0.2, 0.06]],
      ...[-0.45, -0.15, 0.15, 0.45].map(x => ['box', '#d7262e', [x, 0.5, 0.035], [0.14, 0.2, 0.01], [0, 0, 0.5]]),
      ['box', '#555555', [-0.55, 0.25, 0], [0.06, 0.5, 0.35]],
      ['box', '#555555', [0.55, 0.25, 0], [0.06, 0.5, 0.35]],
      ['sph', '#ffb020', [-0.55, 0.65, 0], [0.06, 0.06, 0.06], 0, { glow: 1.5, tag: 'blink' }],
    ]),
  sand: () =>
    B([
      ['cone', '#d9b56b', [0, 0.28, 0], [0.7, 0.56, 0.7]],
      ['cyl', '#8a5a2b', [0.3, 0.55, 0.1], [0.025, 0.7, 0.025], [0, 0, -0.5]],
      ['box', '#9aa0ad', [0.12, 0.27, 0.1], [0.14, 0.03, 0.18], [0, 0, -0.5], { metal: 1 }],
    ]),
  excav: () =>
    B([
      ['box', '#333333', [0, 0.12, 0], [0.9, 0.22, 0.62]],
      ['box', '#ffc20e', [0, 0.45, 0], [0.66, 0.42, 0.55]],
      ['box', '#9fd3ff', [-0.15, 0.55, 0.28], [0.3, 0.26, 0.01], 0, { glass: 1 }],
      ['box', '#ffc20e', [0.55, 0.78, 0], [0.75, 0.1, 0.12], [0, 0, 0.6]],
      ['box', '#ffc20e', [0.95, 0.6, 0], [0.5, 0.09, 0.11], [0, 0, -0.9]],
      ['box', '#555555', [1.05, 0.25, 0], [0.24, 0.2, 0.32]],
    ]),
  /* ---- bệnh viện ---- */
  bed: () =>
    B([
      ...legs4(0.5, 0.22, 0.34, '#cfd6de'),
      ['box', '#cfd6de', [0, 0.36, 0], [1.1, 0.06, 0.55], 0, { metal: 1 }],
      ['box', '#ffffff', [0, 0.46, 0], [1.05, 0.14, 0.5]],
      ['box', '#12a5a5', [0.15, 0.54, 0], [0.72, 0.05, 0.52]],
      ['box', '#ffffff', [-0.4, 0.56, 0], [0.22, 0.09, 0.4]],
      ['box', '#cfd6de', [-0.56, 0.55, 0], [0.04, 0.45, 0.55], 0, { metal: 1 }],
    ]),
  iv: () =>
    B([
      ['cyl', '#cfd6de', [0, 0.65, 0], [0.02, 1.3, 0.02], 0, { metal: 1 }],
      ['cyl', '#cfd6de', [0, 0.02, 0], [0.22, 0.03, 0.22], 0, { metal: 1 }],
      ['box', '#cfd6de', [0.06, 1.28, 0], [0.18, 0.02, 0.02], 0, { metal: 1 }],
      ['box', '#bfe8ff', [0.13, 1.12, 0], [0.14, 0.22, 0.06], 0, { glass: 1 }],
      ['box', '#46d17a', [-0.12, 0.95, 0.03], [0.16, 0.12, 0.04], 0, { glow: 1 }],
    ]),
  medcab: () =>
    B([
      ['box', '#ffffff', [0, 0.6, 0], [0.62, 1.2, 0.36]],
      ['box', '#d7262e', [0, 0.92, 0.185], [0.08, 0.28, 0.01], 0, { glow: 0.8 }],
      ['box', '#d7262e', [0, 0.92, 0.185], [0.28, 0.08, 0.01], 0, { glow: 0.8 }],
      ['box', '#bfe8ff', [0, 0.38, 0.185], [0.5, 0.42, 0.01], 0, { glass: 1 }],
      ...[0, 1, 2].map(i => [
        'box',
        ['#ff9ec7', '#46d17a', '#ffd21f'][i],
        [-0.14 + i * 0.14, 0.3, 0.1],
        [0.08, 0.14, 0.08],
      ]),
    ]),
  wheelchair: () =>
    B([
      ['box', '#1f6fd1', [0, 0.42, 0], [0.45, 0.06, 0.45]],
      ['box', '#1f6fd1', [0, 0.68, -0.2], [0.45, 0.46, 0.05]],
      ['tor', '#333333', [-0.26, 0.3, 0], [0.28, 0.28, 0.28], [0, PI2, 0]],
      ['tor', '#333333', [0.26, 0.3, 0], [0.28, 0.28, 0.28], [0, PI2, 0]],
      ['sph', '#333333', [0, 0.06, 0.25], [0.06, 0.06, 0.06]],
    ]),
  /* ---- nhà hàng ---- */
  table: () =>
    B([
      ['cyl', '#8a5a2b', [0, 0.55, 0], [0.45, 0.05, 0.45]],
      ['cyl', '#5a3a1e', [0, 0.27, 0], [0.05, 0.54, 0.05]],
      ['cyl', '#5a3a1e', [0, 0.02, 0], [0.22, 0.03, 0.22]],
      ['cyl', '#ffffff', [0, 0.62, 0], [0.14, 0.08, 0.14]],
      ['cyl', '#e8452c', [0, 0.66, 0], [0.12, 0.01, 0.12], 0, { glow: 0.3 }],
      ['box', '#d9b56b', [0.1, 0.72, 0], [0.02, 0.02, 0.3], [0.5, 0, 0]],
      ...[-1, 1].map(s => ['cyl', '#e8452c', [s * 0.62, 0.22, 0], [0.16, 0.06, 0.16]]),
      ...[-1, 1].map(s => ['cyl', '#5a3a1e', [s * 0.62, 0.1, 0], [0.03, 0.2, 0.03]]),
    ]),
  stove: () =>
    B([
      ['box', '#555555', [0, 0.35, 0], [0.7, 0.7, 0.55], 0, { metal: 1 }],
      ['cyl', '#ff7a1a', [0, 0.72, 0], [0.24, 0.02, 0.24], 0, { glow: 2 }],
      ['cyl', '#3a2a22', [0, 0.88, 0], [0.3, 0.3, 0.3]],
      ['cyl', '#ffb347', [0, 1.03, 0], [0.27, 0.02, 0.27], 0, { glow: 0.8 }],
      ...[0, 1, 2].map(i => ['sph', '#ffffff', [0, 1.1, 0], [0.12, 0.12, 0.12], 0, { glass: 1, tag: 'steam' + i }]),
    ]),
  barrel: () =>
    B([
      ['cyl', '#8a5a2b', [0, 0.4, 0], [0.3, 0.8, 0.3]],
      ['tor', '#333333', [0, 0.15, 0], [0.3, 0.3, 0.3], [PI2, 0, 0]],
      ['tor', '#333333', [0, 0.65, 0], [0.3, 0.3, 0.3], [PI2, 0, 0]],
      ['cyl', '#8a5a2b', [0.5, 0.25, 0.1], [0.22, 0.5, 0.22]],
    ]),
  lantern: () =>
    B([
      ['cyl', '#5a3a1e', [0, 0.75, 0], [0.03, 1.5, 0.03]],
      ['box', '#5a3a1e', [0.18, 1.48, 0], [0.4, 0.03, 0.03]],
      ['sph', '#d7262e', [0.33, 1.2, 0], [0.16, 0.2, 0.16], 0, { glow: 1.2, tag: 'sway' }],
    ]),
  crate: () =>
    B([
      ['box', '#b08550', [0, 0.18, 0], [0.6, 0.36, 0.42]],
      ...[0, 1, 2, 3, 4].map(i => [
        'sph',
        i % 2 ? '#e8452c' : '#46d17a',
        [-0.2 + i * 0.1, 0.42, (i % 2) * 0.08 - 0.04],
        [0.09, 0.09, 0.09],
      ]),
    ]),
  /* ---- phòng server ---- */
  rack: () => {
    const leds = [];
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 3; j++)
        leds.push([
          'box',
          j === 2 ? '#38e0ff' : '#46ff7a',
          [-0.18 + j * 0.09, 0.2 + i * 0.18, 0.28],
          [0.04, 0.03, 0.01],
          0,
          { glow: 2.5, tag: 'led' },
        ]);
    return B([
      ['box', '#1a1f3a', [0, 0.82, 0], [0.62, 1.64, 0.55], 0, { metal: 1 }],
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ['box', '#0c1024', [0, 0.2 + i * 0.18, 0.276], [0.56, 0.12, 0.01]]),
      ...leds,
    ]);
  },
  aircon: () =>
    B([
      ['box', '#e8edf2', [0, 0.65, 0], [0.55, 1.3, 0.45]],
      ...[0, 1, 2, 3, 4].map(i => ['box', '#8a929c', [0, 0.3 + i * 0.12, 0.226], [0.45, 0.03, 0.01]]),
      ['box', '#38e0ff', [0, 1.05, 0.226], [0.2, 0.08, 0.01], 0, { glow: 1.5 }],
    ]),
  cables: () =>
    B([
      ['cyl', '#2b2350', [0, 0.25, 0], [0.3, 0.12, 0.3], [PI2, 0, 0]],
      ['tor', '#38e0ff', [0, 0.25, 0], [0.22, 0.22, 0.6], 0, { glow: 0.6 }],
      ['tor', '#7b5cf0', [0, 0.25, 0], [0.16, 0.16, 0.6], 0, { glow: 0.6 }],
    ]),
  /* ---- sân trường ---- */
  chalkboard: () =>
    B([
      ['box', '#7a4a26', [-0.55, 0.6, 0], [0.05, 1.2, 0.05], [0.12, 0, 0]],
      ['box', '#7a4a26', [0.55, 0.6, 0], [0.05, 1.2, 0.05], [0.12, 0, 0]],
      ['box', '#7a4a26', [0, 0.85, 0], [1.2, 0.72, 0.05], [-0.12, 0, 0]],
      ['box', '#2f5d3a', [0, 0.85, 0.03], [1.08, 0.6, 0.01], [-0.12, 0, 0]],
      ['box', '#ffffff', [-0.2, 0.95, 0.05], [0.4, 0.025, 0.01], [-0.12, 0, 0.1], { glow: 0.4 }],
      ['box', '#ffffff', [0.15, 0.8, 0.05], [0.5, 0.025, 0.01], [-0.12, 0, -0.05], { glow: 0.4 }],
    ]),
  sdesk: () =>
    B([
      ['box', '#c48a4a', [0, 0.45, 0], [0.6, 0.04, 0.4]],
      ...legs4(0.26, 0.16, 0.44, '#555555'),
      ['box', '#c48a4a', [0, 0.25, 0.4], [0.36, 0.04, 0.3]],
      ['box', '#c48a4a', [0, 0.45, 0.55], [0.36, 0.36, 0.04]],
      ['box', '#d7262e', [0.1, 0.5, 0], [0.2, 0.05, 0.14]],
    ]),
  tree: () => tree('#3e9e4f'),
  goal: () =>
    B([
      ['cyl', '#ffffff', [-0.6, 0.4, 0], [0.03, 0.8, 0.03]],
      ['cyl', '#ffffff', [0.6, 0.4, 0], [0.03, 0.8, 0.03]],
      ['cyl', '#ffffff', [0, 0.8, 0], [0.03, 1.23, 0.03], [0, 0, PI2]],
      ['box', '#ffffff', [0, 0.4, -0.3], [1.2, 0.8, 0.02], [0.35, 0, 0], { glass: 1 }],
      ['sph', '#ffffff', [0.3, 0.1, 0.4], [0.1, 0.1, 0.1]],
      ['sph', '#1b1a17', [0.3, 0.13, 0.48], [0.035, 0.035, 0.035]],
    ]),
  bench: () =>
    B([
      ...[0, 1, 2].map(i => ['box', '#a0703f', [0, 0.32, -0.12 + i * 0.12], [1.1, 0.04, 0.1]]),
      ['box', '#a0703f', [0, 0.55, -0.2], [1.1, 0.1, 0.04]],
      ...legs4(0.48, 0.12, 0.3, '#333333'),
    ]),
  /* ---- tòa nhà kính ---- */
  tower: (h = 2.2) => {
    const win = [];
    for (let i = 0; i < Math.floor(h / 0.3); i++)
      win.push([
        'box',
        '#ffe9a0',
        [0, 0.25 + i * 0.3, 0.26],
        [0.42, 0.06, 0.01],
        0,
        { glow: 1, tag: i % 3 ? '' : 'win' },
      ]);
    return B([
      ['box', '#5d7a92', [0, h / 2, 0], [0.44, h, 0.44]],
      ['box', '#9fd3ff', [0, h / 2, 0], [0.52, h + 0.02, 0.52], 0, { glass: 1 }],
      ['box', '#3a4a6a', [0, h + 0.04, 0], [0.4, 0.08, 0.4]],
      ...win,
    ]);
  },
  lamp: () =>
    B([
      ['cyl', '#3a3a44', [0, 0.75, 0], [0.03, 1.5, 0.03], 0, { metal: 1 }],
      ['box', '#3a3a44', [0.12, 1.5, 0], [0.3, 0.04, 0.06]],
      ['sph', '#fff2b0', [0.25, 1.44, 0], [0.08, 0.06, 0.08], 0, { glow: 3 }],
    ]),
  planter: () =>
    B([
      ['box', '#8399ab', [0, 0.2, 0], [0.9, 0.4, 0.4]],
      ...[-0.3, 0, 0.3].map((x, i) => ['sph', i % 2 ? '#4fb85f' : '#3e9e4f', [x, 0.48, 0], [0.2, 0.18, 0.18]]),
    ]),
  /* ---- hội chợ Tết ---- */
  lanterns: () =>
    B([
      ['cyl', '#7a1020', [0, 0.85, 0], [0.04, 1.7, 0.04]],
      ['box', '#7a1020', [0, 1.65, 0], [0.9, 0.04, 0.04]],
      ...[-0.35, 0.35].flatMap(x => [
        ['sph', '#e8202e', [x, 1.3, 0], [0.17, 0.21, 0.17], 0, { glow: 1.3, tag: 'sway' }],
        ['cyl', '#ffd21f', [x, 1.52, 0], [0.08, 0.04, 0.08], 0, { glow: 0.8 }],
        ['cyl', '#ffd21f', [x, 1.08, 0], [0.08, 0.04, 0.08], 0, { glow: 0.8 }],
      ]),
    ]),
  mai: () => tree('#5a8a3a', blossoms('#ffd21f', 22, 3)),
  dao: () => tree('#6a5040', blossoms('#ff8fb8', 22, 9)),
  banhchung: () =>
    B([
      ...[0, 1, 2].map(i => ['box', '#3f8a3a', [0, 0.1 + i * 0.2, 0], [0.36, 0.18, 0.36], [0, i * 0.4, 0]]),
      ...[0, 1, 2].map(i => ['box', '#f2e3c6', [0, 0.1 + i * 0.2, 0], [0.37, 0.19, 0.04], [0, i * 0.4, 0]]),
    ]),
  firecracker: () =>
    B([
      ['cyl', '#7a1020', [0, 0.9, 0], [0.03, 1.8, 0.03]],
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [
        'cyl',
        '#e8202e',
        [0.12 + (i % 2) * 0.08, 1.55 - i * 0.13, 0],
        [0.04, 0.12, 0.04],
        [0, 0, (i % 2 ? 1 : -1) * 0.8],
        { glow: 0.5 },
      ]),
    ]),
  gift: () =>
    B([
      ['box', '#d7262e', [0, 0.2, 0], [0.4, 0.4, 0.4]],
      ['box', '#ffd21f', [0, 0.2, 0], [0.42, 0.42, 0.08], 0, { glow: 0.3 }],
      ['box', '#ffd21f', [0, 0.2, 0], [0.08, 0.42, 0.42], 0, { glow: 0.3 }],
      ['box', '#c8102e', [0.45, 0.13, 0.1], [0.26, 0.26, 0.26], [0, 0.5, 0]],
    ]),
};
const PROPS_BY_THEME = {
  go: ['desk', 'sofa', 'cabinet', 'plant', 'cooler', 'printer', 'shelf'],
  ct: ['mixer', 'bricks', 'cone', 'barrier', 'sand', 'excav', 'rebar'],
  bv: ['bed', 'iv', 'medcab', 'wheelchair', 'plant', ['cabinet', '#e3f1f0']],
  nh: ['table', 'stove', 'barrel', 'lantern', 'crate', 'table'],
  sv: ['rack', 'rack', 'aircon', ['desk', '#46ff7a'], 'cables', 'rack'],
  tr: ['chalkboard', 'tree', 'sdesk', 'goal', 'bench', 'tree', 'sdesk'],
  kinh: [['tower', 2.4], 'lamp', ['tower', 1.7], 'planter', 'bench', 'tree', ['tower', 2.9]],
  tet: ['lanterns', 'mai', 'banhchung', 'dao', 'firecracker', 'gift', 'mai'],
};
/* đặt đồ vật vào các khoảng trống quanh sân: hàng sau lưng đối thủ + hai bên mép.
   Bản Bearbrick, canvas 3D toàn màn (R3D.full): đồ vật to gấp đôi, xếp thành vòng rộng lấp đất nền hai bên và phía dưới */
const PROP_SLOTS_FULL = [
  ...[-7.6, -3.8, 0, 3.8, 7.6].map(x => [x, -6.4, 0, 1.9]), // sau lưng đối thủ
  ...[-3.6, -0.4, 2.8, 5.8].flatMap(z => [
    [-6.4, z, PI2, 1.8],
    [6.4, z, -PI2, 1.8],
  ]), // sát hai bên sân
  ...[-6.2, -2, 2.2, 6.4].flatMap(z => [
    [-10.4, z, PI2, 2],
    [10.4, z, -PI2, 2],
  ]), // vòng ngoài
  ...[-14, 14].flatMap(x => [
    [x, -3, x < 0 ? PI2 : -PI2, 2],
    [x, 4.5, x < 0 ? PI2 : -PI2, 2],
  ]), // mép đảo (màn rất rộng)
  ...[-5.4, -1.8, 1.8, 5.4].map(x => [x, 7.9, 0, 1.7]), // phía dưới ghế chờ (đủ xa để không che ghế)
  [-9.6, 9.6, 0, 2],
  [9.6, 9.6, 0, 2],
];
B3.placeProps = function (root, k) {
  const list = PROPS_BY_THEME[k] || PROPS_BY_THEME.go,
    R = seeded(11),
    slots = R3D.full
      ? PROP_SLOTS_FULL
      : [
          ...[-3.3, -1.65, 0, 1.65, 3.3].map(x => [x, -5.15, 0, 1]),
          ...[-3.3, -1.1, 1.1, 3.3].flatMap(z => [
            [-4.75, z, PI2, 0.9],
            [4.75, z, -PI2, 0.9],
          ]),
        ];
  B3.ticks = [];
  slots.forEach(([x, z, ry, s], i) => {
    if (x > 4 && x < 5.5 && z > 0) return; // Bearbrick: mép phải nửa sân nhà dành cho nhân vật người chơi (player3d.js)
    const spec = list[i % list.length],
      [name, ...args] = Array.isArray(spec) ? spec : [spec],
      o = PROPS[name](...args);
    o.position.set(x + (R() - 0.5) * 0.25, -0.3, z + (R() - 0.5) * 0.25);
    o.rotation.y = ry + (R() - 0.5) * 0.35;
    o.scale.setScalar(s * (0.9 + R() * 0.2));
    root.add(o);
    const tagged = [];
    o.traverse(m => m.userData.tag && tagged.push(m));
    if (tagged.length) B3.ticks.push({ o, tagged, ph: R() * 6 });
  });
};
/* chuyển động nhỏ: đèn LED nhấp nháy, lồng đèn đung đưa, hơi nồi lẩu bốc lên, cửa sổ sáng tắt */
B3.tickProps = function () {
  (B3.ticks || []).forEach(({ tagged, ph }) =>
    tagged.forEach((m, i) => {
      const tg = m.userData.tag;
      if (tg === 'led') m.visible = Math.sin(NOW * (3 + (i % 5)) + i * 1.7 + ph) > -0.3;
      else if (tg === 'blink' || tg === 'win') m.visible = Math.sin(NOW * 2 + ph + i) > -0.6;
      else if (tg === 'sway') m.rotation.z = Math.sin(NOW * 1.6 + ph + i) * 0.15;
      else if (tg.startsWith('steam')) {
        const q = (NOW * 0.5 + +tg.slice(5) / 3 + ph) % 1;
        m.position.y = 1.1 + q * 0.7;
        m.scale.setScalar(0.08 + q * 0.12);
      }
    }),
  );
};
