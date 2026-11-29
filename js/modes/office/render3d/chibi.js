'use strict';
// Cờ công sở (chép từ Game_2_office_chess, xem js/modes/office/main.js).
/* ---------- Three.js: model chibi dựng thủ tục từ LOOK (giống paint() 2D) ----------
   Mỗi tướng = 6 bộ phận có thể cử động (thân, đầu, 2 tay, 2 chân). Mỗi bộ phận là MỘT mesh gộp sẵn
   với màu đỉnh (vertex color), dùng chung hình học cho mọi bản sao cùng id+skin.
   Chiều cao tướng thường ≈ 1,05 đơn vị; chân ở y=0, mặt hướng +Z. */
const CHIBI = {
  cache: {},
  grad: null,
  /* bóng đổ kiểu hoạt hình 3 bậc */
  toonGrad() {
    if (this.grad) return this.grad;
    const t = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return (this.grad = t);
  },
};
/* màu theo logic paint() 2D */
CHIBI.colors = function (d, sk) {
  const h = hash(d.id),
    boss = d.r === 'sep',
    creep = d.creep,
    L0 = LOOK[d.id] || {},
    SKN = sk ? SKINT[sk] : null,
    acc = [...(L0.acc || [])];
  if (SKN && SKN.acc && !acc.some(a => ['glasses', 'shades', 'vr', 'mask'].includes(a))) acc.push(SKN.acc);
  const body = SKN ? SKN.body : L0.body || (creep ? '#5f6470' : boss ? '#1f2230' : UNI[d.g][0]),
    trim = SKN ? SKN.trim : creep ? '#c0392b' : boss ? UNI[d.g][0] : UNI[d.g][1];
  return {
    skin: OC_SKIN_TONES[h % 4],
    hair: L0.hair || (boss ? '#cfcac0' : HAIRS[(h >> 3) % 4]),
    body,
    trim,
    hc: SKN && L0.hc ? SKN.hc : L0.hc,
    hat: L0.hat || '',
    hs: L0.hs || '',
    dress: !!L0.dress,
    acc,
    boss,
    creep,
  };
};
/* bộ gom hình học: add(geo, màu, vị trí, xoay, tỉ lệ) */
function PartKit() {
  const geos = [],
    cols = [],
    m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler();
  return {
    add(g, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
      const gg = g.clone();
      e.set(r[0], r[1], r[2]);
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(...p), q, new THREE.Vector3(...s));
      gg.applyMatrix4(m);
      geos.push(gg);
      cols.push(c3(color).c);
      return this;
    },
    /* gộp các khối của kit khác vào, biến đổi thêm bởi ma trận mm */
    absorb(kit, mm) {
      kit.geos.forEach((g, i) => {
        geos.push(g.clone().applyMatrix4(mm));
        cols.push(kit.cols[i]);
      });
      return this;
    },
    geos,
    cols,
    build() {
      return geos.length ? mergeGeo(geos, cols) : null;
    },
  };
}
const G3 = (() => {
  const S = (r, w = 18, h = 14, ts = 0, tl = Math.PI) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, ts, tl);
  return {
    sph: S(1),
    hemi: S(1, 20, 10, 0, Math.PI / 2),
    cap: S(1, 20, 10, 0, Math.PI * 0.56),
    capsule: new THREE.CapsuleGeometry(1, 1, 6, 14),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
    cone: new THREE.ConeGeometry(1, 1, 22),
    box: new THREE.BoxGeometry(1, 1, 1),
    torus: new THREE.TorusGeometry(1, 0.13, 8, 26),
    halfTorus: new THREE.TorusGeometry(1, 0.08, 8, 20, Math.PI),
  };
})();
CHIBI.build = function (d, sk) {
  const key = d.id + '|' + (sk || '') + '|' + this.style;
  if (this.cache[key]) return this.cache[key];
  if (this.style === 'bear') return (this.cache[key] = this.buildBear(d, sk)); // bear.js (bản Bearbrick)
  if (this.style === 'block') return (this.cache[key] = this.buildBlock(d, sk)); // chibi-block.js
  const K = this.colors(d, sk),
    has = a => K.acc.includes(a),
    torso = PartKit(),
    head = PartKit(),
    armL = PartKit(),
    armR = PartKit(),
    legL = PartKit(),
    legR = PartKit(),
    dark = '#1b1a17',
    pants = K.boss ? '#15161d' : '#2c2c36';
  /* ---- chân ---- */
  [legL, legR].forEach((k, i) => {
    k.add(G3.capsule, pants, [0, -0.07, 0], [0, 0, 0], [0.075, 0.07, 0.075]);
    k.add(G3.box, dark, [0, -0.16, 0.035], [0, 0, 0], [0.11, 0.06, 0.17]);
  });
  /* ---- thân (gốc tại hông y=0.2) ---- */
  if (K.dress) torso.add(new THREE.CylinderGeometry(0.17, 0.27, 0.36, 18), K.body, [0, 0.12, 0]);
  else torso.add(G3.capsule, K.body, [0, 0.16, 0], [0, 0, 0], [0.2, 0.14, 0.16]);
  torso.add(G3.cyl, K.trim, [0, 0.05, 0], [0, 0, 0], [0.205, 0.05, 0.165]); // thắt lưng / gấu áo
  torso.add(G3.torus, K.trim, [0, 0.33, 0], [Math.PI / 2, 0, 0], [0.12, 0.12, 0.25]); // cổ áo
  if (K.boss) {
    torso.add(G3.box, '#ffffff', [0, 0.24, 0.155], [0, 0, 0], [0.09, 0.16, 0.02]);
    torso.add(G3.box, K.trim, [0, 0.22, 0.17], [0, 0, 0], [0.045, 0.15, 0.02]);
  } else torso.add(G3.box, K.trim, [0, 0.2, 0.158], [0, 0, 0], [0.035, 0.2, 0.012]); // nẹp áo
  if (has('bow')) {
    torso.add(G3.cone, '#d7262e', [-0.05, 0.32, 0.15], [0, 0, Math.PI / 2], [0.045, 0.08, 0.03]);
    torso.add(G3.cone, '#d7262e', [0.05, 0.32, 0.15], [0, 0, -Math.PI / 2], [0.045, 0.08, 0.03]);
    torso.add(G3.sph, '#a3121a', [0, 0.32, 0.16], [0, 0, 0], [0.025, 0.025, 0.025]);
  }
  if (has('whistle')) {
    torso.add(G3.cyl, '#cfd6de', [0.05, 0.2, 0.17], [Math.PI / 2, 0, 0], [0.025, 0.07, 0.025]);
    torso.add(G3.halfTorus, '#d7262e', [0, 0.32, 0.05], [0, 0, Math.PI], [0.1, 0.14, 0.1]);
  }
  if (has('towel')) torso.add(G3.torus, '#ffffff', [0, 0.34, 0], [Math.PI / 2, 0, 0], [0.16, 0.16, 0.38]);
  /* ---- tay (gốc tại vai) ---- */
  const hand = has('gloves') ? '#e8b83a' : K.skin;
  [armL, armR].forEach(k => {
    k.add(G3.capsule, K.body, [0, -0.1, 0], [0, 0, 0], [0.06, 0.1, 0.06]);
    k.add(G3.sph, hand, [0, -0.21, 0], [0, 0, 0], [0.065, 0.065, 0.065]);
  });
  /* ---- đầu (gốc tại cổ) ---- */
  const hy = 0.25; // tâm đầu
  head.add(G3.sph, K.skin, [0, hy, 0], [0, 0, 0], [0.27, 0.255, 0.25]);
  head.add(G3.sph, K.skin, [-0.27, hy, 0], [0, 0, 0], [0.04, 0.055, 0.04]); // tai
  head.add(G3.sph, K.skin, [0.27, hy, 0], [0, 0, 0], [0.04, 0.055, 0.04]);
  const eyeY = hy + 0.01;
  if (!has('vr') && !has('shades'))
    [-1, 1].forEach(s => {
      head.add(G3.sph, dark, [s * 0.09, eyeY, 0.228], [0, 0, 0], [0.034, 0.048, 0.02]);
      head.add(G3.sph, '#ffffff', [s * 0.09 + 0.012, eyeY + 0.018, 0.243], [0, 0, 0], [0.011, 0.011, 0.006]);
    });
  if (!has('mask')) head.add(G3.halfTorus, '#7a2e22', [0, hy - 0.085, 0.235], [0, 0, Math.PI], [0.035, 0.022, 0.03]);
  /* tóc */
  const hair = K.hair,
    hs = K.hs;
  const hatCovers = ['hard', 'helmet', 'beanie', 'hood', 'conical'].includes(K.hat);
  if (hs !== 'bald' && !hatCovers) head.add(G3.cap, hair, [0, hy + 0.02, -0.01], [-0.35, 0, 0], [0.285, 0.27, 0.28]);
  if (hs === 'bald') {
    head.add(G3.sph, hair, [-0.23, hy + 0.02, -0.07], [0, 0, 0], [0.07, 0.09, 0.1]);
    head.add(G3.sph, hair, [0.23, hy + 0.02, -0.07], [0, 0, 0], [0.07, 0.09, 0.1]);
  }
  if (hs === 'bun') head.add(G3.sph, hair, [0, hy + 0.2, -0.16], [0, 0, 0], [0.1, 0.1, 0.1]);
  if (hs === 'long') head.add(G3.capsule, hair, [0, hy - 0.12, -0.13], [0.2, 0, 0], [0.24, 0.13, 0.12]);
  if (hs === 'spiky')
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      head.add(
        G3.cone,
        hair,
        [Math.cos(a) * 0.13, hy + 0.27, Math.sin(a) * 0.1 - 0.03],
        [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5],
        [0.06, 0.14, 0.06],
      );
    }
  /* mũ — dựng riêng rồi thu nhỏ quanh đỉnh đầu để không che tướng phía sau */
  const hc = K.hc,
    hat = PartKit();
  switch (K.hat) {
    case 'hard':
      hat.add(G3.hemi, hc || '#ffd21f', [0, hy + 0.06, 0], [0, 0, 0], [0.3, 0.27, 0.3]);
      hat.add(G3.cyl, hc || '#ffd21f', [0, hy + 0.06, 0.02], [0, 0, 0], [0.34, 0.025, 0.34]);
      hat.add(G3.box, '#ffffff', [0, hy + 0.24, 0.05], [0.4, 0, 0], [0.04, 0.03, 0.2]);
      break;
    case 'conical':
      hat.add(G3.cone, '#e8d29a', [0, hy + 0.27, 0], [0, 0, 0], [0.52, 0.3, 0.52]);
      break;
    case 'nurse':
      hat.add(G3.box, '#ffffff', [0, hy + 0.25, 0.09], [-0.3, 0, 0], [0.24, 0.09, 0.05]);
      hat.add(G3.box, '#d7262e', [0, hy + 0.26, 0.12], [-0.3, 0, 0], [0.03, 0.065, 0.01]);
      hat.add(G3.box, '#d7262e', [0, hy + 0.26, 0.12], [-0.3, 0, 0], [0.065, 0.03, 0.01]);
      break;
    case 'cap': {
      const c = d.g === 'yt' && !hc ? '#0e8a8a' : hc || '#d7262e';
      hat.add(G3.hemi, c, [0, hy + 0.07, 0], [0, 0, 0], [0.285, 0.21, 0.285]);
      hat.add(G3.box, c, [0, hy + 0.075, 0.27], [0.12, 0, 0], [0.24, 0.02, 0.18]);
      break;
    }
    case 'beanie':
      hat.add(G3.hemi, hc || '#2e9e6a', [0, hy + 0.04, 0], [0, 0, 0], [0.3, 0.3, 0.3]);
      hat.add(G3.cyl, hc || '#2e9e6a', [0, hy + 0.05, 0], [0, 0, 0], [0.305, 0.06, 0.305]);
      hat.add(G3.sph, hc || '#2e9e6a', [0, hy + 0.36, 0], [0, 0, 0], [0.06, 0.06, 0.06]);
      break;
    case 'visor':
      hat.add(G3.box, '#2e9e6a', [0, hy + 0.1, 0.25], [0.15, 0, 0], [0.4, 0.018, 0.2]);
      hat.add(G3.torus, dark, [0, hy + 0.1, 0], [Math.PI / 2, 0, 0], [0.27, 0.27, 0.2]);
      break;
    case 'toque':
    case 'tall': {
      const tl = K.hat === 'tall' ? 0.07 : 0;
      hat.add(G3.cyl, '#ffffff', [0, hy + 0.28 + tl / 2, 0], [0, 0, 0], [0.15, 0.14 + tl, 0.15]);
      [-0.08, 0, 0.08].forEach((x, i) =>
        hat.add(G3.sph, '#ffffff', [x, hy + 0.37 + tl + (i === 1 ? 0.03 : 0), 0], [0, 0, 0], [0.1, 0.08, 0.1]),
      );
      hat.add(G3.cyl, '#ececec', [0, hy + 0.2, 0], [0, 0, 0], [0.2, 0.06, 0.2]);
      break;
    }
    case 'band':
      hat.add(G3.torus, K.trim, [0, hy + 0.12, 0], [Math.PI / 2 - 0.15, 0, 0], [0.275, 0.275, 0.35]);
      hat.add(G3.sph, K.trim, [0.26, hy + 0.1, -0.05], [0, 0, 0], [0.05, 0.05, 0.05]);
      break;
    case 'helmet':
      hat.add(G3.cap, hc || '#e8452c', [0, hy + 0.02, 0], [-0.1, 0, 0], [0.33, 0.31, 0.33]);
      hat.add(G3.box, '#222222', [0, hy + 0.03, 0.28], [0, 0, 0], [0.36, 0.05, 0.04]);
      break;
    case 'grad':
      hat.add(G3.cyl, dark, [0, hy + 0.24, 0], [0, 0, 0], [0.2, 0.1, 0.2]);
      hat.add(G3.box, dark, [0, hy + 0.3, 0], [0, Math.PI / 4, 0], [0.48, 0.025, 0.48]);
      hat.add(G3.cyl, '#ffd21f', [0.2, hy + 0.2, 0.05], [0, 0, 0], [0.012, 0.2, 0.012]);
      break;
    case 'sport':
      hat.add(G3.torus, '#d7262e', [0, hy + 0.1, 0], [Math.PI / 2, 0, 0], [0.275, 0.275, 0.3]);
      hat.add(G3.box, '#d7262e', [0, hy + 0.1, 0.27], [0.2, 0, 0], [0.22, 0.02, 0.12]);
      break;
    case 'guard':
      hat.add(G3.cyl, '#1d2a52', [0, hy + 0.22, 0], [0, 0, 0], [0.24, 0.1, 0.24]);
      hat.add(G3.cyl, '#1d2a52', [0, hy + 0.28, -0.01], [0.15, 0, 0], [0.3, 0.04, 0.3]);
      hat.add(G3.box, '#111111', [0, hy + 0.18, 0.25], [0.2, 0, 0], [0.28, 0.02, 0.12]);
      hat.add(G3.sph, '#ffd21f', [0, hy + 0.25, 0.24], [0, 0, 0], [0.035, 0.035, 0.02]);
      break;
    case 'hood':
      hat.add(G3.cap, K.body, [0, hy + 0.01, -0.03], [-0.75, 0, 0], [0.33, 0.33, 0.32]);
      break;
  }
  {
    // mũ ôm đầu: chỉ hạ chiều cao (co nhỏ sẽ lọt vào đầu); mũ đội trên đỉnh: thu nhỏ đều
    const cover = ['hard', 'helmet', 'beanie', 'hood', 'cap', 'band', 'sport', 'visor', 'guard'].includes(K.hat),
      pv = new THREE.Vector3(0, cover ? hy : hy + 0.18, 0),
      sc = cover ? new THREE.Vector3(0.98, 0.8, 0.95) : new THREE.Vector3(0.74, 0.74, 0.74),
      mm = new THREE.Matrix4()
        .makeTranslation(pv.x, pv.y, pv.z)
        .multiply(new THREE.Matrix4().makeScale(sc.x, sc.y, sc.z))
        .multiply(new THREE.Matrix4().makeTranslation(-pv.x, -pv.y, -pv.z));
    head.absorb(hat, mm);
  }
  /* phụ kiện mặt */
  if (has('mustache'))
    head.add(
      G3.capsule,
      hair === '#cfcac0' ? '#9a958c' : '#2a1d17',
      [0, hy - 0.06, 0.24],
      [0, 0, Math.PI / 2],
      [0.025, 0.08, 0.02],
    );
  if (has('beard')) head.add(G3.sph, hair, [0, hy - 0.12, 0.1], [0, 0, 0], [0.2, 0.13, 0.15]);
  if (has('glasses'))
    [-1, 1].forEach(s => {
      head.add(G3.torus, dark, [s * 0.09, eyeY, 0.245], [0, 0, 0], [0.055, 0.055, 0.1]);
      head.add(G3.box, dark, [0, eyeY + 0.01, 0.25], [0, 0, 0], [0.05, 0.012, 0.012]);
    });
  if (has('shades'))
    [-1, 1].forEach(s => {
      head.add(G3.box, '#111111', [s * 0.09, eyeY, 0.245], [0, s * 0.15, 0], [0.12, 0.065, 0.02]);
      head.add(G3.box, '#111111', [0, eyeY + 0.015, 0.25], [0, 0, 0], [0.08, 0.015, 0.015]);
    });
  if (has('goggles')) {
    head.add(G3.torus, '#333333', [0, eyeY, 0], [Math.PI / 2, 0, 0], [0.27, 0.27, 0.25]);
    [-1, 1].forEach(s => head.add(G3.cyl, '#38e0ff', [s * 0.09, eyeY, 0.24], [Math.PI / 2, 0, 0], [0.06, 0.04, 0.06]));
  }
  if (has('vr')) {
    head.add(G3.box, '#2a2a30', [0, eyeY, 0.23], [0, 0, 0], [0.34, 0.13, 0.1]);
    head.add(G3.box, '#38e0ff', [0, eyeY, 0.282], [0, 0, 0], [0.28, 0.08, 0.01]);
  }
  if (has('mask')) head.add(G3.sph, '#e6f4f2', [0, hy - 0.08, 0.17], [0, 0, 0], [0.16, 0.09, 0.09]);
  if (has('mirror')) {
    head.add(G3.cyl, '#dfe6ee', [0, hy + 0.17, 0.25], [Math.PI / 2 - 0.3, 0, 0], [0.07, 0.015, 0.07]);
    head.add(G3.torus, dark, [0, hy + 0.12, 0], [Math.PI / 2 - 0.2, 0, 0], [0.275, 0.275, 0.12]);
  }
  if (has('headset') || has('phones')) {
    const pc = has('phones') ? '#ff4fa0' : '#2a2a30';
    head.add(G3.halfTorus, pc, [0, hy + 0.02, 0], [0, 0, 0], [0.3, 0.3, 0.6]);
    [-1, 1].forEach(s =>
      head.add(
        G3.cyl,
        pc,
        [s * 0.28, hy, 0],
        [0, 0, Math.PI / 2],
        has('phones') ? [0.09, 0.06, 0.09] : [0.06, 0.04, 0.06],
      ),
    );
    if (has('headset')) head.add(G3.capsule, pc, [0.2, hy - 0.08, 0.17], [0, 0.8, 1.2], [0.015, 0.14, 0.015]);
  }
  if (has('earpiece')) head.add(G3.sph, dark, [0.28, hy, 0.02], [0, 0, 0], [0.03, 0.035, 0.03]);
  const out = {
    torso: torso.build(),
    head: head.build(),
    armL: armL.build(),
    armR: armR.build(),
    legL: legL.build(),
    legR: legR.build(),
    boss: K.boss,
  };
  return (this.cache[key] = out);
};
/* viền đen (inverted hull): đẩy đỉnh theo pháp tuyến, chỉ vẽ mặt sau */
CHIBI.outlineMat = function () {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0.016 }, uC: { value: new THREE.Color('#1b1a17') }, uO: { value: 1 } },
    vertexShader:
      'uniform float uT; void main(){ vec3 p = position + normal * uT; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 uC; uniform float uO; void main(){ gl_FragColor = vec4(uC, uO); }',
    side: THREE.BackSide,
    transparent: true,
  });
};
/* tạo một bản sao có thể cử động. Trả về { root, parts, mat, outline, prop } */
CHIBI.instance = function (d, sk) {
  const g = this.build(d, sk),
    mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: this.toonGrad(), transparent: true }),
    om = this.outlineMat(),
    root = new THREE.Group(),
    body = new THREE.Group(); // nhún/nghiêng cả người
  root.add(body);
  const mk = (geo, parent, pos) => {
    const grp = new THREE.Group();
    grp.position.set(...pos);
    parent.add(grp);
    if (!geo) return grp; // Bearbrick: người rắn (bear.js) không có chân, vẫn giữ nhóm để hoạt ảnh không lỗi
    const m = new THREE.Mesh(geo, mat),
      o = new THREE.Mesh(geo, om);
    m.castShadow = true;
    grp.add(m, o);
    return grp;
  };
  const legL = mk(g.legL, body, [-0.085, 0.2, 0]),
    legR = mk(g.legR, body, [0.085, 0.2, 0]),
    torso = mk(g.torso, body, [0, 0.2, 0]),
    armL = mk(g.armL, torso, [-0.235, 0.29, 0]),
    armR = mk(g.armR, torso, [0.235, 0.29, 0]),
    head = mk(g.head, torso, [0, 0.36, 0]);
  armL.rotation.z = -0.18;
  armR.rotation.z = 0.18;
  // kiểu block: mặt là texture dán phẳng lên mặt trước đầu; độ trong suốt / phát sáng chép theo mat mỗi frame
  let faceMat = null;
  if (g.face) {
    faceMat = new THREE.MeshToonMaterial({
      map: g.face.tex,
      gradientMap: this.toonGrad(),
      transparent: true,
      alphaTest: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(g.face.w, g.face.h), faceMat);
    face.position.set(0, g.face.y, g.face.z);
    face.onBeforeRender = () => {
      faceMat.opacity = mat.opacity;
      faceMat.emissive.copy(mat.emissive);
    };
    head.add(face);
  }
  // Bearbrick: logo emoji ngành dán trên ngực (bear.js trả g.badge)
  let badgeMat = null;
  if (g.badge) {
    badgeMat = new THREE.MeshBasicMaterial({ map: g.badge.tex, transparent: true, alphaTest: 0.05, polygonOffset: true, polygonOffsetFactor: -2 });
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(g.badge.s, g.badge.s), badgeMat);
    badge.position.set(g.badge.x, g.badge.y, g.badge.z);
    badge.onBeforeRender = () => {
      badgeMat.opacity = mat.opacity;
    };
    torso.add(badge);
  }
  // đạo cụ (emoji) cầm tay phải
  const prop = spriteOf(TX.emoji(d.prop || '❔'), 0.3);
  prop.position.set(0.06, -0.24, 0.1);
  armR.add(prop);
  // Bearbrick, skin Hoàng Kim: thân ánh vàng (emissive nền, units3d.js giữ lại mỗi frame) + quầng sáng phía sau
  let aura = null,
    emBase = null;
  if (sk === 'vang') {
    emBase = new THREE.Color('#4a3300');
    mat.emissive.copy(emBase);
    aura = spriteOf(TX.glow(), 1.5, { color: new THREE.Color('#ffd21f').multiplyScalar(0.9), blending: THREE.AdditiveBlending });
    aura.material.opacity = 0.55;
    aura.position.set(0, 0.55, -0.25);
    aura.renderOrder = -1;
    body.add(aura);
  }
  const s = g.boss ? 1.1 : 1;
  root.scale.setScalar(s);
  return { root, body, torso, head, armL, armR, legL, legR, mat, om, prop, base: s, faceMat, badgeMat, aura, emBase };
};
CHIBI.dispose = function (inst) {
  if (inst.aura) inst.aura.material.dispose();
  if (inst.badgeMat) {
    inst.badgeMat.dispose();
    inst.torso.children.forEach(c => c.material === inst.badgeMat && c.geometry.dispose());
  }
  if (inst.faceMat) {
    inst.faceMat.dispose();
    inst.head.children.forEach(c => c.material === inst.faceMat && c.geometry.dispose());
  }
  inst.mat.dispose();
  inst.om.dispose();
  inst.prop.material.dispose();
};
