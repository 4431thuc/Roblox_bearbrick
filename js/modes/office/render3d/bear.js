'use strict';
/* ---------- Cờ công sở: tướng dựng theo khuôn Bearbrick (thay kiểu chibi/khối của bản gốc) ----------
   Cùng "hợp đồng" với CHIBI.build: 6 bộ phận (torso, head, armL, armR, legL, legR) với điểm xoay của
   CHIBI.instance (hông y=0.2, vai ±0.235/0.29, cổ +0.36), nên hoạt ảnh units3d.js, chân dung, sảnh dùng lại nguyên.
   Ba lớp nhận diện:
   - ngành: đồng phục (LOOK/UNI) + logo emoji ngành trên ngực (decal, xem CHIBI.instance);
   - vai trò: món đồ cố định (bk khiên tay trái, cc cuốc sau lưng, rm laptop tay trái, dl khăn cổ + dao găm,
     hc balo, sep cà vạt vàng + ve áo);
   - từng tướng: mũ, phụ kiện, tóc theo LOOK + đạo cụ emoji tay phải.
   Đầu gấu: khối bo góc rộng, 2 tai tròn (ẩn khi đội mũ trùm), mõm + mũi; mặt (mắt, lông mày) là texture canvas. */
const BEAR_FUR = ['#f3e3cc', '#d9b48a', '#b8865a', '#8a6244', '#e9e4dc'];
const BEAR_COVER_HATS = ['hard', 'helmet', 'beanie', 'hood', 'conical'];
/* mặt gấu: mắt viên thuốc + chấm sáng + lông mày (mõm, mũi là khối 3D) */
BLK.bearFace = function (K) {
  const key = `bearface:${K.boss ? 1 : 0}`;
  return TX.make(key, 256, 160, x => {
    const ink = '#1b1a17';
    [-1, 1].forEach(s => {
      const cx = 128 + s * 58;
      x.fillStyle = ink;
      x.beginPath();
      x.roundRect(cx - 14, 52, 28, 40, 14);
      x.fill();
      x.fillStyle = '#ffffff';
      x.beginPath();
      x.arc(cx + 5, 63, 6, 0, 7);
      x.fill();
      x.strokeStyle = ink;
      x.lineWidth = 7;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(cx - 17, K.boss ? 40 + s * 4 : 34);
      x.lineTo(cx + 17, K.boss ? 40 - s * 4 : 32);
      x.stroke();
    });
  });
};
CHIBI.buildBear = function (d, sk) {
  const K = this.colors(d, sk),
    has = a => K.acc.includes(a),
    B = (w, h, dd, r) => BLK.box(w, h, dd, r),
    torso = PartKit(),
    head = PartKit(),
    armL = PartKit(),
    armR = PartKit(),
    legL = PartKit(),
    legR = PartKit(),
    dark = '#1b1a17',
    fur = K.creep ? '#9ca3af' : BEAR_FUR[hash(d.id) % BEAR_FUR.length],
    furLight = '#fff7ec',
    pants = K.boss ? '#15161d' : '#2c2c36',
    role = d.r;
  /* ---- chân: ống quần dày kiểu Bearbrick + giày ---- */
  [legL, legR].forEach(k => {
    k.add(B(0.15, 0.17, 0.16, 0.045), pants, [0, -0.08, 0]);
    k.add(B(0.16, 0.06, 0.2, 0.025), dark, [0, -0.168, 0.02]);
  });
  /* ---- thân: khối bo tròn rộng, gấu áo, cổ áo ---- */
  if (K.dress) {
    const skirt = new THREE.CylinderGeometry(0.2, 0.28, 0.2, 4, 1).rotateY(Math.PI / 4);
    torso.add(skirt, K.body, [0, 0.07, 0], [0, 0, 0], [1, 1, 0.78]);
    torso.add(B(0.36, 0.2, 0.23, 0.06), K.body, [0, 0.23, 0]);
  } else torso.add(B(0.38, 0.32, 0.24, 0.07), K.body, [0, 0.17, 0]);
  torso.add(B(0.39, 0.05, 0.25, 0.02), K.trim, [0, 0.04, 0]);
  torso.add(B(0.22, 0.04, 0.21, 0.015), K.trim, [0, 0.335, 0]);
  if (K.boss || role === 'sep') {
    // Sếp: áo sơ mi trắng + cà vạt vàng + ve áo
    torso.add(B(0.11, 0.18, 0.02, 0.008), '#ffffff', [0, 0.24, 0.121]);
    torso.add(B(0.045, 0.16, 0.02, 0.008), '#facc15', [0, 0.22, 0.131]);
    [-1, 1].forEach(s => torso.add(B(0.05, 0.16, 0.015, 0.006), K.trim, [s * 0.075, 0.25, 0.124], [0, 0, s * 0.25]));
  }
  if (has('bow')) {
    [-1, 1].forEach(s => torso.add(B(0.07, 0.055, 0.025, 0.012), '#d7262e', [s * 0.04, 0.31, 0.128], [0, 0, s * 0.35]));
    torso.add(B(0.03, 0.035, 0.03, 0.01), '#a51c22', [0, 0.31, 0.134]);
  }
  if (has('whistle')) {
    [-1, 1].forEach(s => torso.add(B(0.018, 0.13, 0.012, 0.004), '#d7262e', [s * 0.035, 0.27, 0.124], [0, 0, s * 0.35]));
    torso.add(B(0.06, 0.035, 0.035, 0.012), '#cfd6de', [0, 0.2, 0.135]);
  }
  if (has('towel')) {
    torso.add(B(0.32, 0.06, 0.27, 0.025), '#ffffff', [0, 0.33, 0]);
    [-1, 1].forEach(s => torso.add(B(0.075, 0.15, 0.03, 0.012), '#ffffff', [s * 0.1, 0.25, 0.125]));
  }
  /* ---- món đồ theo vai trò ---- */
  if (role === 'cc') {
    // cuốc chéo sau lưng
    torso.add(B(0.03, 0.4, 0.03, 0.01), '#8a5a2b', [0, 0.2, -0.15], [0, 0, 0.7]);
    torso.add(B(0.2, 0.05, 0.05, 0.015), '#9aa4b2', [0.13, 0.34, -0.15], [0, 0, 0.7 - Math.PI / 2 + 0.3]);
  }
  if (role === 'hc') {
    // balo hậu cần
    torso.add(B(0.28, 0.25, 0.1, 0.035), '#f59e0b', [0, 0.18, -0.165]);
    torso.add(B(0.2, 0.1, 0.03, 0.015), '#d97706', [0, 0.12, -0.225]);
    [-1, 1].forEach(s => torso.add(B(0.03, 0.26, 0.02, 0.008), '#b45309', [s * 0.1, 0.2, 0.122]));
  }
  if (role === 'dl') {
    // khăn cổ tối + đuôi khăn bay sau lưng + dao găm bên hông
    torso.add(B(0.3, 0.06, 0.27, 0.025), '#1f2937', [0, 0.34, 0]);
    torso.add(B(0.07, 0.16, 0.025, 0.01), '#1f2937', [0.06, 0.26, -0.135], [0.3, 0, 0.2]);
    torso.add(B(0.025, 0.13, 0.02, 0.006), '#e5e7eb', [0.2, 0.07, 0.07], [0, 0, 0.35]);
    torso.add(B(0.05, 0.03, 0.035, 0.008), '#7c2d12', [0.18, 0.13, 0.07], [0, 0, 0.35]);
  }
  /* ---- skin (SKINT): màu thân/viền đã đổi trong CHIBI.colors; thêm món đồ nhận diện ---- */
  if (sk === 'tet') {
    // khăn quàng đỏ viền vàng (che cả khăn tối của Đâm Lén) + lồng đèn treo bên hông trái
    torso.add(B(0.33, 0.07, 0.29, 0.03), '#c8102e', [0, 0.345, 0]);
    torso.add(B(0.335, 0.015, 0.295, 0.006), '#ffd21f', [0, 0.36, 0]);
    torso.add(B(0.08, 0.17, 0.03, 0.012), '#c8102e', [0.08, 0.26, 0.135], [0, 0, 0.15]);
    torso.add(B(0.012, 0.06, 0.012, 0.004), '#ffd21f', [-0.21, 0.1, 0.04]);
    torso.add(B(0.09, 0.1, 0.09, 0.035), '#e11d2e', [-0.21, 0.02, 0.04]);
    [-0.03, 0.07].forEach(y => torso.add(B(0.07, 0.015, 0.07, 0.005), '#ffd21f', [-0.21, y, 0.04]));
    torso.add(B(0.015, 0.06, 0.015, 0.005), '#ffd21f', [-0.21, -0.065, 0.04]);
  }
  if (sk === 'he') {
    // phao bơi sọc hồng–trắng quanh eo (kính râm do SKINT.he.acc)
    const ring = new THREE.TorusGeometry(1, 0.32, 8, 20);
    torso.add(ring, '#ff7aa8', [0, 0.06, 0], [Math.PI / 2, 0, 0], [0.25, 0.2, 0.19]);
    [0, 1, 2, 3].forEach(i => {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      torso.add(B(0.07, 0.085, 0.07, 0.02), '#ffffff', [Math.cos(a) * 0.245, 0.06, Math.sin(a) * 0.2], [0, -a, 0]);
    });
  }
  /* ---- tay (gốc tại vai): ống tay áo + bàn tay lông ---- */
  const hand = has('gloves') ? '#e8b83a' : fur;
  [armL, armR].forEach(k => {
    k.add(B(0.12, 0.2, 0.13, 0.04), K.body, [0, -0.08, 0]);
    k.add(B(0.11, 0.08, 0.11, 0.035), hand, [0, -0.215, 0]);
  });
  if (role === 'bk') {
    // khiên tay trái
    armL.add(B(0.035, 0.24, 0.18, 0.02), '#64748b', [-0.075, -0.13, 0.03]);
    armL.add(B(0.012, 0.18, 0.12, 0.01), '#cbd5e1', [-0.095, -0.13, 0.03]);
    armL.add(B(0.014, 0.05, 0.05, 0.01), '#facc15', [-0.1, -0.12, 0.03]);
  }
  if (role === 'rm') {
    // laptop mở trên tay trái
    armL.add(B(0.17, 0.014, 0.12, 0.006), '#334155', [0, -0.255, 0.07]);
    armL.add(B(0.17, 0.11, 0.014, 0.006), '#334155', [0, -0.2, 0.012], [-0.25, 0, 0]);
    armL.add(B(0.14, 0.085, 0.004, 0.003), '#38e0ff', [0, -0.2, 0.021], [-0.25, 0, 0]);
  }
  /* ---- đầu gấu (gốc tại cổ) ---- */
  const hy = 0.22,
    HW = 0.5,
    HH = 0.38,
    HD = 0.42,
    top = hy + HH / 2,
    front = HD / 2,
    cover = BEAR_COVER_HATS.includes(K.hat);
  head.add(B(HW, HH, HD, 0.11), fur, [0, hy, 0]);
  if (!cover) {
    const ear = new THREE.CylinderGeometry(1, 1, 1, 18).rotateX(Math.PI / 2);
    [-1, 1].forEach(s => {
      head.add(ear, fur, [s * 0.19, top + 0.005, -0.02], [0, 0, 0], [0.085, 0.085, 0.07]);
      head.add(ear, K.creep ? '#6b7280' : '#e7b8a0', [s * 0.19, top + 0.005, 0.0], [0, 0, 0], [0.05, 0.05, 0.045]);
    });
  }
  // mõm + mũi (khẩu trang thay mõm)
  if (has('mask')) {
    head.add(B(0.26, 0.14, 0.08, 0.04), '#e6f4f2', [0, hy - 0.075, front + 0.02]);
    head.add(B(0.27, 0.012, 0.085, 0.004), '#9fb8b4', [0, hy - 0.06, front + 0.022]);
  } else {
    head.add(B(0.21, 0.12, 0.08, 0.045), furLight, [0, hy - 0.075, front + 0.02]);
    head.add(B(0.07, 0.045, 0.03, 0.015), dark, [0, hy - 0.05, front + 0.065]);
    head.add(B(0.05, 0.012, 0.012, 0.004), '#7a2e22', [0, hy - 0.1, front + 0.062]);
  }
  if (has('mustache')) head.add(B(0.14, 0.03, 0.02, 0.01), K.hair === '#cfcac0' ? '#9a958c' : '#2a1d17', [0, hy - 0.08, front + 0.066]);
  if (has('beard')) head.add(B(0.26, 0.09, 0.1, 0.04), K.hair, [0, hy - 0.16, front - 0.02]);
  /* tóc: chỏm giữa hai tai (Bearbrick không có tóc phủ cả đầu) */
  const hair = K.hair,
    hs = K.hs;
  if (hs !== 'bald' && !cover) head.add(B(0.2, 0.05, 0.22, 0.02), hair, [0, top + 0.005, 0.04]);
  if (hs === 'bun') head.add(B(0.14, 0.12, 0.12, 0.05), hair, [0, top + 0.04, -0.13]);
  if (hs === 'long') head.add(B(HW - 0.04, 0.22, 0.06, 0.03), hair, [0, hy - 0.08, -front - 0.01]);
  if (hs === 'spiky')
    for (let i = 0; i < 3; i++)
      head.add(G3.cone, hair, [-0.06 + i * 0.06, top + 0.06, 0.03], [0, 0, (i - 1) * 0.3], [0.04, 0.1, 0.04]);
  /* mũ (giữ thấp: đỉnh ≤ top + 0.25 để không che tướng phía sau) */
  const hc = K.hc;
  switch (K.hat) {
    case 'hard': {
      const c = hc || '#ffd21f';
      head.add(B(HW + 0.04, 0.15, HD + 0.04, 0.07), c, [0, top + 0.03, 0]);
      head.add(B(HW + 0.1, 0.03, HD + 0.12, 0.012), c, [0, top - 0.035, 0.02]);
      head.add(B(0.06, 0.04, HD + 0.06, 0.015), '#ffffff', [0, top + 0.11, 0]);
      break;
    }
    case 'nurse':
      head.add(B(0.2, 0.08, 0.05, 0.015), '#ffffff', [0, top + 0.03, front - 0.06]);
      head.add(B(0.03, 0.06, 0.01, 0.003), '#d7262e', [0, top + 0.03, front - 0.03]);
      head.add(B(0.06, 0.03, 0.01, 0.003), '#d7262e', [0, top + 0.03, front - 0.03]);
      break;
    case 'cap': {
      const c = d.g === 'yt' && !hc ? '#0e8a8a' : hc || '#d7262e';
      head.add(B(0.26, 0.1, HD - 0.04, 0.04), c, [0, top + 0.02, 0]);
      head.add(B(0.24, 0.022, 0.16, 0.01), c, [0, top - 0.02, front + 0.07], [0.1, 0, 0]);
      break;
    }
    case 'conical': {
      const c = '#e8d29a';
      [
        [0.7, 0.04, 0.0],
        [0.52, 0.05, 0.045],
        [0.36, 0.05, 0.095],
        [0.2, 0.05, 0.14],
        [0.08, 0.04, 0.18],
      ].forEach(([w, h, y], i) => head.add(B(w, h, w, 0.012), i % 2 ? '#d9c184' : c, [0, top + 0.01 + y, 0]));
      [-1, 1].forEach(s => head.add(B(0.012, 0.28, 0.012, 0.004), '#a0522d', [s * (HW / 2 + 0.008), hy - 0.06, 0.06]));
      break;
    }
    case 'beanie': {
      const c = hc || '#2e9e6a';
      head.add(B(HW + 0.04, 0.17, HD + 0.04, 0.08), c, [0, top, 0]);
      head.add(B(HW + 0.06, 0.06, HD + 0.06, 0.025), c, [0, top - 0.08, 0]);
      head.add(B(0.1, 0.1, 0.1, 0.045), '#ffffff', [0, top + 0.13, 0]);
      break;
    }
    case 'visor':
      head.add(B(HW + 0.02, 0.04, HD + 0.02, 0.015), '#1f6b4a', [0, top - 0.07, 0]);
      head.add(B(HW - 0.08, 0.02, 0.18, 0.008), '#2e9e6a', [0, top - 0.07, front + 0.08], [0.15, 0, 0]);
      break;
    case 'toque':
    case 'tall': {
      const tl = K.hat === 'tall' ? 0.05 : 0;
      head.add(B(0.26, 0.05, 0.26, 0.02), '#ececec', [0, top + 0.01, 0]);
      head.add(B(0.24, 0.11 + tl, 0.24, 0.04), '#ffffff', [0, top + 0.08 + tl / 2, 0]);
      head.add(B(0.3, 0.08, 0.3, 0.04), '#ffffff', [0, top + 0.17 + tl, 0]);
      break;
    }
    case 'band':
      head.add(B(HW + 0.03, 0.05, HD + 0.03, 0.015), K.trim, [0, top - 0.07, 0]);
      head.add(B(0.06, 0.06, 0.06, 0.02), K.trim, [HW / 2 + 0.02, top - 0.07, -0.12]);
      break;
    case 'helmet': {
      const c = hc || '#e8452c';
      head.add(B(HW + 0.06, 0.2, HD + 0.06, 0.09), c, [0, top - 0.02, 0]);
      head.add(B(HW + 0.06, 0.22, 0.06, 0.03), c, [0, hy + 0.03, -front - 0.01]);
      head.add(B(0.08, 0.04, HD + 0.08, 0.015), '#ffffff', [0, top + 0.08, 0]);
      head.add(B(HW + 0.04, 0.045, 0.03, 0.012), '#222222', [0, top - 0.1, front + 0.025]);
      break;
    }
    case 'grad':
      head.add(B(0.28, 0.08, 0.28, 0.02), dark, [0, top + 0.03, 0]);
      head.add(B(0.46, 0.025, 0.46, 0.006), dark, [0, top + 0.08, 0], [0, Math.PI / 4, 0]);
      head.add(B(0.04, 0.025, 0.04, 0.01), '#ffd21f', [0, top + 0.095, 0]);
      head.add(B(0.015, 0.16, 0.015, 0.005), '#ffd21f', [0.2, top + 0.01, 0.05]);
      break;
    case 'sport':
      head.add(B(HW + 0.03, 0.055, HD + 0.03, 0.015), '#d7262e', [0, top - 0.06, 0]);
      head.add(B(HW - 0.12, 0.02, 0.14, 0.008), '#d7262e', [0, top - 0.075, front + 0.07], [0.2, 0, 0]);
      break;
    case 'guard':
      head.add(B(0.3, 0.1, 0.32, 0.03), '#1d2a52', [0, top + 0.03, 0.02]);
      head.add(B(0.36, 0.035, 0.38, 0.015), '#1d2a52', [0, top + 0.1, 0.01], [0.12, 0, 0]);
      head.add(B(0.28, 0.022, 0.13, 0.008), '#111111', [0, top - 0.01, front + 0.05], [0.2, 0, 0]);
      head.add(B(0.06, 0.06, 0.015, 0.01), '#ffd21f', [0, top + 0.05, front - 0.13]);
      break;
    case 'hood': {
      const c = K.body,
        S = 0.05;
      head.add(B(HW + 2 * S, S + 0.03, HD + S, 0.03), c, [0, top + 0.01, -0.01]);
      head.add(B(HW + 2 * S, HH + 0.06, S, 0.02), c, [0, hy - 0.01, -front - S / 2]);
      [-1, 1].forEach(s => head.add(B(S, HH + 0.04, HD + 0.02, 0.02), c, [s * (HW / 2 + S / 2), hy - 0.01, 0]));
      // tai gấu nhỏ may trên mũ trùm
      [-1, 1].forEach(s => head.add(B(0.09, 0.07, 0.05, 0.025), c, [s * 0.19, top + 0.05, -0.02]));
      break;
    }
  }
  /* phụ kiện quanh mắt (mắt ở hy+0.045) */
  const eyeY = hy + 0.045,
    fz = front + 0.012;
  if (has('glasses'))
    [-1, 1].forEach(s => {
      const cx = s * 0.113;
      head.add(B(0.12, 0.016, 0.016, 0.004), dark, [cx, eyeY + 0.05, fz]);
      head.add(B(0.12, 0.016, 0.016, 0.004), dark, [cx, eyeY - 0.05, fz]);
      head.add(B(0.016, 0.1, 0.016, 0.004), dark, [cx - 0.06, eyeY, fz]);
      head.add(B(0.016, 0.1, 0.016, 0.004), dark, [cx + 0.06, eyeY, fz]);
      head.add(B(0.05, 0.014, 0.014, 0.004), dark, [0, eyeY + 0.02, fz]);
    });
  if (has('shades')) {
    head.add(B(0.42, 0.09, 0.025, 0.012), '#111111', [0, eyeY, fz + 0.004]);
    head.add(B(0.38, 0.02, 0.01, 0.004), '#5a6170', [0, eyeY + 0.025, fz + 0.018]);
  }
  if (has('goggles') && !has('vr')) {
    head.add(B(HW + 0.03, 0.045, HD + 0.03, 0.02), '#333333', [0, eyeY, 0]);
    [-1, 1].forEach(s => {
      head.add(B(0.15, 0.11, 0.045, 0.025), '#3a3a3a', [s * 0.11, eyeY, fz + 0.01]);
      head.add(B(0.11, 0.075, 0.01, 0.02), '#38e0ff', [s * 0.11, eyeY, fz + 0.034]);
    });
  }
  if (has('vr')) {
    head.add(B(HW + 0.03, 0.05, HD + 0.03, 0.02), '#2a2a30', [0, eyeY, 0]);
    head.add(B(0.42, 0.14, 0.1, 0.035), '#2a2a30', [0, eyeY, fz + 0.035]);
    head.add(B(0.35, 0.08, 0.01, 0.015), '#38e0ff', [0, eyeY, fz + 0.087]);
  }
  if (has('headset') || has('phones')) {
    const pc = has('phones') ? '#ff4fa0' : '#2a2a30',
      cup = has('phones') ? 0.12 : 0.09;
    [-1, 1].forEach(s => {
      head.add(B(0.03, 0.2, 0.05, 0.01), pc, [s * (HW / 2 + 0.03), top - 0.07, 0.06]);
      head.add(B(0.05, cup, cup, 0.02), pc, [s * (HW / 2 + 0.035), hy, 0.06]);
    });
    head.add(B(HW + 0.06, 0.03, 0.05, 0.012), pc, [0, top + 0.03, 0.06]);
    if (has('headset')) head.add(B(0.02, 0.02, 0.16, 0.006), pc, [HW / 2 + 0.03, hy - 0.08, front - 0.04], [0, -0.5, 0]);
  }
  if (has('earpiece')) head.add(B(0.03, 0.04, 0.03, 0.01), dark, [HW / 2 + 0.02, hy, 0.02]);
  if (has('mirror')) {
    head.add(B(HW + 0.03, 0.04, HD + 0.03, 0.015), dark, [0, top - 0.06, 0]);
    head.add(G3.cyl, '#dfe6ee', [0, top - 0.03, fz + 0.025], [Math.PI / 2 - 0.35, 0, 0], [0.085, 0.02, 0.085]);
  }
  const fw = HW - 0.06;
  return {
    torso: torso.build(),
    head: head.build(),
    armL: armL.build(),
    armR: armR.build(),
    legL: legL.build(),
    legR: legR.build(),
    boss: K.boss,
    face: { tex: BLK.bearFace(K), y: hy + 0.035, z: front + 0.004, w: fw, h: fw * (160 / 256) },
    // logo ngành trên ngực (quái PvE không có ngành)
    // Sếp: huy hiệu nhỏ trên ve áo trái để không che cà vạt
    badge:
      d.g && TR[d.g]
        ? K.boss || role === 'sep'
          ? { tex: TX.emoji(TR[d.g].e), x: -0.12, y: 0.26, z: 0.126, s: 0.075 }
          : { tex: TX.emoji(TR[d.g].e), x: 0, y: 0.2, z: 0.123, s: 0.13 }
        : null,
  };
};
/* luôn dựng kiểu Bearbrick (bỏ lựa chọn chibi/khối của bản gốc) */
CHIBI.style = 'bear';
CHIBI.setStyle = function () {};
